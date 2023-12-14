#!/usr/bin/env python3
"""
Actuarial caching vs. the standard TTL fallback stack.

Discrete-time (1 s tick) simulation of one cache in front of one origin.

Policies
  ttl_30m  : soft TTL per class + hard TTL (grace) 30 min, SWR, SIE, single-flight,
             XFetch early refresh, circuit breaker.          (the standard stack)
  ttl_3h   : same, grace 3 h (no cliff inside the outage, bigger recovery herd).
  actuarial: no timers. A neural discrete-time survival model learns, from the
             cache's own refresh outcomes, P(value changed | age, key history, class).
             Refresh is bought at a shared origin price that rises with origin
             overload and decays slowly on recovery. Serving is gated on
             confidence, not age. Exploration refreshes double as origin probes.

Workload
  Zipf-popular keys in three change classes (volatile / normal / static) with
  Weibull inter-change times; Poisson requests; an origin with a hard capacity
  that collapses superlinearly when overloaded; a 40-minute total outage.

Output: summary table on stdout, per-second CSV time series, SVG charts.
Run:   python3 sim.py [--quick | --sweep]   (needs numpy and scikit-learn)
"""
import math
import sys
import time
import numpy as np
from sklearn.neural_network import MLPClassifier

QUICK = "--quick" in sys.argv
SEED = 7
N_KEYS = 3000
T_END = (3 if QUICK else 6) * 3600
REQ_RATE = 100.0           # requests / s hitting the cache
ORIGIN_CAP = 25            # origin requests / s it can sustain
OUTAGE = (2 * 3600, 2 * 3600 + 40 * 60)
CLASS_MEAN_CHANGE = [120.0, 1200.0, 6 * 3600.0]   # volatile / normal / static
CLASS_SHARE = [0.2, 0.5, 0.3]
WEIBULL_SHAPE = 1.6
KEY_SPREAD = 1.0            # log-normal sigma of per-key change rate inside a class

# Standard-stack parameters
SOFT_TTL = [30.0, 300.0, 3600.0]
BREAKER_WINDOW, BREAKER_OPEN_S, BREAKER_PROBES = 20, 30, 5
XFETCH_BETA, RECOMPUTE_S = 1.0, 1.0

# Actuarial parameters
P_BLOCK = 0.90                       # above this, fetch synchronously if origin is up
DEGRADED_CEIL = [0.80, 0.95, 0.995]  # serve a value only while P(changed) is below this
PRICE_MIN, PRICE_MAX = 1e-3, 1e4         # price unit: wrong responses avoided per origin request
JITTER_SIGMA = 0.3                   # log-normal jitter on the buy threshold (fleet desynchronisation)
PRICE_UP, PRICE_GAIN, PRICE_DECAY = 0.6, 0.5, 0.05   # per-second multiplicative controller
U_TARGET = 0.3                       # origin utilisation the fleet is allowed to consume
EXPLORE = 0.01                       # fraction of serves that also validate (and probe)
LANE_WIDTH = 15                      # max bought refreshes per second per node, highest value first
TRAIN_EVERY = 30
WARMUP_FIT_SAMPLES = 400


class World:
    """Ground truth: each key has a version that changes at random times."""

    def __init__(self, rng):
        self.rng = rng
        self.cls = rng.choice(3, size=N_KEYS, p=CLASS_SHARE)
        mean = np.array(CLASS_MEAN_CHANGE)[self.cls] * rng.lognormal(0, KEY_SPREAD, N_KEYS)
        self.scale = mean / math.gamma(1 + 1 / WEIBULL_SHAPE)
        self.version = np.zeros(N_KEYS, dtype=np.int64)
        self.last_change = np.zeros(N_KEYS)
        self.next_change = self.scale * rng.weibull(WEIBULL_SHAPE, N_KEYS)
        ranks = rng.permutation(N_KEYS) + 1
        pop = 1.0 / ranks
        self.pop = pop / pop.sum()

    def tick(self, t):
        due = np.nonzero(self.next_change <= t)[0]
        for k in due:
            self.version[k] += 1
            self.last_change[k] = t
            self.next_change[k] = t + self.scale[k] * self.rng.weibull(WEIBULL_SHAPE)

    def requests(self, t):
        n = self.rng.poisson(REQ_RATE)
        return self.rng.choice(N_KEYS, size=n, p=self.pop)


class Origin:
    def __init__(self, rng):
        self.rng = rng
        self.util = 0.0
        self.stress = 0.0   # overload backlog that lingers: metastable collapse

    def cap(self, t):
        return 0 if OUTAGE[0] <= t < OUTAGE[1] else ORIGIN_CAP

    def serve(self, t, keys):
        """keys: list of unique keys requested this second. Returns set of successes."""
        m = len(keys)
        c = self.cap(t)
        self.util = min(m / c, 4.0) if c else 4.0   # congestion signal the origin publishes
        if m == 0 or c == 0:
            return set()
        self.stress = 0.9 * self.stress + max(m - c, 0)
        if m <= c and self.stress < 1:
            return set(keys)
        ok = min(m, int(c * c / (m + self.stress)))   # throughput falls as load (and backlog) rise
        return set(self.rng.choice(keys, size=ok, replace=False).tolist())


class Metrics:
    PHASES = [("steady", 0, OUTAGE[0]), ("outage", OUTAGE[0], OUTAGE[1]),
              ("recovery", OUTAGE[1], OUTAGE[1] + 3600), ("late", OUTAGE[1] + 3600, T_END)]

    def __init__(self):
        self.rows = []  # per second: served, wrong, error, origin_calls, origin_ok, wasted, price

    def add(self, t, served, wrong, err, calls, ok, wasted, price):
        self.rows.append((t, served, wrong, err, calls, ok, wasted, price))

    def summary(self):
        a = np.array(self.rows, dtype=float)
        out = {}
        for name, t0, t1 in self.PHASES:
            s = a[(a[:, 0] >= t0) & (a[:, 0] < t1)]
            if len(s) == 0:
                continue
            served, wrong, err = s[:, 1].sum(), s[:, 2].sum(), s[:, 3].sum()
            total = served + err
            out[name] = dict(
                correct_pct=100 * (served - wrong) / max(total, 1),
                wrong_pct=100 * wrong / max(total, 1),
                error_pct=100 * err / max(total, 1),
                origin_rps=s[:, 4].mean(),
                origin_peak=s[:, 4].max(),
                wasted_pct=100 * s[:, 6].sum() / max(s[:, 5].sum(), 1),
            )
        return out


# ---------------------------------------------------------------- standard stack
class TTLCache:
    name = "ttl"

    def __init__(self, rng, hard_ttl):
        self.rng = rng
        self.hard = hard_ttl
        self.val = -np.ones(N_KEYS, dtype=np.int64)
        self.written = np.full(N_KEYS, -1e18)
        self.outcomes = []
        self.breaker_open_until = -1
        self.half_open_left = 0
        self.name = f"ttl_{int(hard_ttl // 60)}m"

    def warm(self, world, rng):
        self.val[:] = world.version
        # a warm cache holds each entry somewhere inside its fresh window
        self.written[:] = -rng.random(N_KEYS) * np.array(SOFT_TTL)[world.cls]

    def breaker_allows(self, t):
        if t < self.breaker_open_until:
            return False
        if self.half_open_left > 0:
            self.half_open_left -= 1
            return True
        return True

    def record(self, t, ok):
        self.outcomes.append(ok)
        if len(self.outcomes) > BREAKER_WINDOW:
            self.outcomes.pop(0)
        if self.half_open_left == 0 and len(self.outcomes) >= BREAKER_WINDOW \
                and sum(self.outcomes) <= BREAKER_WINDOW // 2 and t >= self.breaker_open_until:
            self.breaker_open_until = t + BREAKER_OPEN_S
            self.outcomes.clear()
            self.half_open_left = BREAKER_PROBES

    def step(self, t, keys, world, origin, m):
        age = t - self.written[keys]
        soft = np.array(SOFT_TTL)[world.cls[keys]]
        has = self.val[keys] >= 0
        # XFetch: treat as expired a little early with an Exp(1) gap
        early = age - XFETCH_BETA * RECOMPUTE_S * (-np.log(self.rng.random(len(keys)))) >= soft
        stale_ok = has & (age < self.hard)
        fresh = has & ~early
        blocking = ~fresh & ~stale_ok          # miss or past grace: must go to origin
        bg = ~fresh & stale_ok                 # SWR: serve stale, refresh in background
        want = set(keys[blocking].tolist()) | set(keys[bg].tolist())
        allowed = self.breaker_allows(t)
        ok = origin.serve(t, list(want)) if allowed else set()
        for k in want:
            self.record(t, k in ok)
        wasted = 0
        for k in ok:
            if self.val[k] == world.version[k]:
                wasted += 1
            self.val[k] = world.version[k]
            self.written[k] = t
        served = wrong = err = 0
        for i, k in enumerate(keys):
            if fresh[i] or bg[i] or (blocking[i] and k in ok):
                served += 1
                wrong += int(self.val[k] != world.version[k])
            else:
                err += 1   # miss failed, or past grace with origin down: SIE has nothing
        m.add(t, served, wrong, err, len(want) if allowed else 0, len(ok), wasted, 0.0)


# ---------------------------------------------------------------- actuarial cache
class ActuarialCache:
    name = "actuarial"
    N_FEAT = 3 + 7

    def __init__(self, rng):
        self.rng = rng
        self.val = -np.ones(N_KEYS, dtype=np.int64)
        self.validated = np.full(N_KEYS, -1e18)     # last time value confirmed/fetched
        self.change_seen = np.full(N_KEYS, -1e18)   # last time a refresh found a change
        self.gaps = np.zeros((N_KEYS, 3))           # last 3 observed change gaps (0 = none)
        self.ngaps = np.zeros(N_KEYS, dtype=np.int64)
        self.unchanged_streak = np.zeros(N_KEYS)
        self.rate = np.zeros(N_KEYS)                # request-rate EWMA
        self.tau = np.array(CLASS_MEAN_CHANGE)[WORLD_CLS] * 0.25   # EWMA of this key's refresh interval
        self.price = 20.0    # start expensive; the controller lowers it as headroom appears
        self.ok_ewma = 1.0
        self.model = MLPClassifier(hidden_layer_sizes=(32, 32), learning_rate_init=1e-3,
                                   random_state=SEED)
        self.fitted = False
        self.bufX, self.bufY = [], []
        self.mu = None

    def warm(self, world, rng):
        self.val[:] = world.version
        # same warm state as the TTL stack: entries validated at scattered recent times
        self.validated[:] = -rng.random(N_KEYS) * np.array(CLASS_MEAN_CHANGE)[world.cls] * 0.25
        self.change_seen[:] = world.last_change     # attested modification times come with the values

    # ---- survival model
    def features(self, t, keys):
        c = np.zeros((len(keys), 3))
        c[np.arange(len(keys)), WORLD_CLS[keys]] = 1
        age = np.maximum(t - self.validated[keys], 0)
        since_change = np.minimum(np.maximum(t - self.change_seen[keys], 0), 1e6)
        g = self.gaps[keys]
        n = self.ngaps[keys]
        mean_gap = np.where(n > 0, g.sum(1) / np.maximum(np.minimum(n, 3), 1),
                            np.array(CLASS_MEAN_CHANGE)[WORLD_CLS[keys]])
        hod = (t % 86400) / 86400 * 2 * math.pi
        x = np.column_stack([
            c, np.log1p(age), np.log1p(since_change), np.log1p(mean_gap),
            np.minimum(n, 3) / 3, np.log1p(self.unchanged_streak[keys]),
            np.log1p(self.rate[keys] * 1000), np.full(len(keys), math.sin(hod)),
        ])
        return x

    def p_changed(self, t, keys):
        if not self.fitted:
            age = np.maximum(t - self.validated[keys], 0)
            return 1 - np.exp(-age / np.array(CLASS_MEAN_CHANGE)[WORLD_CLS[keys]])
        return self.model.predict_proba(self.features(t, keys))[:, 1]

    def learn(self, t, k, x, changed):
        self.bufX.append(x)
        self.bufY.append(int(changed))

    def maybe_train(self, t):
        if t % TRAIN_EVERY or len(self.bufY) < (WARMUP_FIT_SAMPLES if not self.fitted else 50):
            return
        X, y = np.array(self.bufX), np.array(self.bufY)
        if len(set(y.tolist())) < 2 and not self.fitted:
            return
        for _ in range(3):
            self.model.partial_fit(X, y, classes=[0, 1])
        self.fitted = True
        self.bufX, self.bufY = [], []

    # ---- origin price: one number the whole fleet shares
    def update_price(self, calls, ok, util):
        if calls > 0:
            r = ok / calls
            self.ok_ewma = 0.8 * self.ok_ewma + 0.2 * r
            self.price *= math.exp(PRICE_UP * (1 - r))            # failures push the price up fast
            self.price *= math.exp(PRICE_GAIN * (util - U_TARGET))  # congestion pricing toward target
        else:
            self.price *= math.exp(-PRICE_DECAY)                   # silence: decay slowly
        self.price = min(max(self.price, PRICE_MIN), PRICE_MAX)

    def step(self, t, keys, world, origin, m):
        self.rate *= 0.999
        np.add.at(self.rate, keys, 0.001)
        has = self.val[keys] >= 0
        p = np.zeros(len(keys))
        if has.any():
            p[has] = self.p_changed(t, keys[has])
        ceil = np.array(DEGRADED_CEIL)[world.cls[keys]]
        origin_up = self.ok_ewma > 0.5
        # Decisions: a cold miss must fetch; everything else is bought at the shared price
        xi = np.exp(JITTER_SIGMA * self.rng.standard_normal(len(keys)))   # jitter: fleet desynchronisation
        # value of a refresh = P(wrong now) x responses it will fix before the next refresh
        value = p * (1 + self.rate[keys] * self.tau[keys])
        buy = has & (value > self.price * xi)                # expected wrong responses avoided beats the price
        if buy.sum() > LANE_WIDTH:                           # refresh lane: value-density ordering
            order = np.argsort(-(value / xi) * buy)
            keep = np.zeros(len(keys), dtype=bool); keep[order[:LANE_WIDTH]] = True
            buy &= keep
        wait = buy & (p >= P_BLOCK) & origin_up             # so likely wrong that the caller waits for the fetch
        explore = has & ~buy & (self.rng.random(len(keys)) < EXPLORE)
        want = set(keys[~has | buy | explore].tolist())
        feats = {k: self.features(t, np.array([k]))[0] for k in want if self.val[k] >= 0}
        ok = origin.serve(t, list(want))
        wasted = 0
        for k in ok:
            changed = self.val[k] >= 0 and self.val[k] != world.version[k]
            if k in feats:
                self.learn(t, k, feats[k], changed)
            if changed:
                gap = world.last_change[k] - self.change_seen[k] if self.change_seen[k] > -1e17 else t - self.validated[k]
                self.gaps[k] = np.roll(self.gaps[k], 1); self.gaps[k, 0] = max(gap, 1.0)
                self.ngaps[k] += 1
                self.change_seen[k] = world.last_change[k]   # origin-attested modification time
                self.unchanged_streak[k] = 0
            elif self.val[k] >= 0:
                wasted += 1
                self.unchanged_streak[k] += 1
            if self.val[k] < 0:
                self.change_seen[k] = world.last_change[k]
            else:
                self.tau[k] = 0.8 * self.tau[k] + 0.2 * (t - self.validated[k])
            self.val[k] = world.version[k]
            self.validated[k] = t
        served = wrong = err = 0
        for i, k in enumerate(keys):
            if k in ok and (not has[i] or wait[i]):
                served += 1; wrong += int(self.val[k] != world.version[k])
            elif has[i] and (p[i] < ceil[i] or k in ok):
                served += 1; wrong += int(self.val[k] != world.version[k])   # confidence-gated stale
            else:
                err += 1
        self.update_price(len(want), len(ok), origin.util)
        self.maybe_train(t)
        m.add(t, served, wrong, err, len(want), len(ok), wasted, self.price)


class OracleCache(ActuarialCache):
    """Same policy, but P(changed) comes from the true per-key Weibull hazard."""
    name = "oracle"

    def attach(self, world):
        self.world = world

    def p_changed(self, t, keys):
        w = self.world
        L = self.change_seen[keys]          # last modification time the cache has actually seen
        sc = w.scale[keys]
        S = lambda a: np.exp(-np.power(np.maximum(a, 0) / sc, WEIBULL_SHAPE))
        # P(change in (validated, t] | no change in (L, validated])
        return 1 - S(t - L) / np.maximum(S(self.validated[keys] - L), 1e-12)

    def maybe_train(self, t):
        pass


# ---------------------------------------------------------------- driver
WORLD_CLS = None


def run(policy_factory):
    global WORLD_CLS
    rng = np.random.default_rng(SEED)
    world = World(rng)
    WORLD_CLS = world.cls
    origin = Origin(np.random.default_rng(SEED + 1))
    cache = policy_factory(np.random.default_rng(SEED + 2))
    if hasattr(cache, "attach"):
        cache.attach(world)
    cache.warm(world, np.random.default_rng(SEED + 3))
    m = Metrics()
    t0 = time.time()
    for t in range(T_END):
        world.tick(t)
        keys = world.requests(t)
        cache.step(t, keys, world, origin, m)
        if t % 1800 == 0 and t:
            print(f"  {cache.name}: t={t // 60:4d} min  ({time.time() - t0:.0f}s)", file=sys.stderr)
    return cache.name, m


def svg_chart(series, path, title, ylabel, ymax=None, bands=True):
    W, H, L, B = 900, 260, 60, 30
    colors = {"ttl_30m": "#c0392b", "ttl_180m": "#e67e22", "actuarial": "#1f77b4", "oracle": "#7f7f7f"}
    xs = np.arange(T_END)
    ymax = ymax or max(float(np.nanmax(v)) for v in series.values()) * 1.05 or 1
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" font-family="sans-serif" font-size="11">',
           f'<rect width="{W}" height="{H}" fill="white"/>',
           f'<text x="{L}" y="16" font-size="13" font-weight="bold">{title}</text>']
    if bands:
        x0 = L + (W - L - 10) * OUTAGE[0] / T_END
        x1 = L + (W - L - 10) * OUTAGE[1] / T_END
        out.append(f'<rect x="{x0:.0f}" y="24" width="{x1 - x0:.0f}" height="{H - B - 24}" fill="#f4d6d6"/>')
        out.append(f'<text x="{x0 + 3:.0f}" y="36" fill="#a33">origin down</text>')
    for name, v in series.items():
        pts = []
        for i in range(0, T_END, 10):
            y = float(np.mean(v[i:i + 10]))
            px = L + (W - L - 10) * i / T_END
            py = (H - B) - (H - B - 24) * min(y, ymax) / ymax
            pts.append(f"{px:.1f},{py:.1f}")
        out.append(f'<polyline fill="none" stroke="{colors.get(name, "#333")}" stroke-width="1.3" points="{" ".join(pts)}"/>')
    for i, name in enumerate(series):
        out.append(f'<rect x="{L + 150 * i}" y="{H - 14}" width="12" height="10" fill="{colors.get(name, "#333")}"/>'
                   f'<text x="{L + 150 * i + 16}" y="{H - 5}">{name}</text>')
    for frac in (0, 0.5, 1):
        y = (H - B) - (H - B - 24) * frac
        out.append(f'<text x="4" y="{y + 4:.0f}">{ymax * frac:.2g}</text>')
    out.append(f'<text x="{W - 150}" y="{H - 5}" fill="#666">y: {ylabel}; x: {T_END // 3600} h</text></svg>')
    open(path, "w").write("\n".join(out))


def sweep():
    """Steady-state Pareto sweep: stale share vs origin load, no outage."""
    global T_END, SOFT_TTL, U_TARGET
    T_END = 2 * 3600
    rows = []
    for mult in (0.25, 0.5, 1.0, 2.0):
        SOFT_TTL = [30.0 * mult, 300.0 * mult, 3600.0 * mult]
        name, m = run(lambda r: TTLCache(r, 1800.0))
        s = m.summary()["steady"]
        rows.append((f"ttl soft x{mult}", s))
    SOFT_TTL = [30.0, 300.0, 3600.0]
    for ut in (0.1, 0.2, 0.3, 0.5):
        U_TARGET = ut
        for fac in (ActuarialCache, OracleCache):
            name, m = run(fac)
            s = m.summary()["steady"]
            rows.append((f"{name} u={ut}", s))
    print(f"\nsteady state, {T_END // 3600} h, no outage")
    hdr = f"{'policy':18} {'wrong%':>7} {'error%':>7} {'origin/s':>9} {'wasted%':>8}"
    print(hdr); print("-" * len(hdr))
    for name, s in rows:
        print(f"{name:18} {s['wrong_pct']:7.2f} {s['error_pct']:7.2f} {s['origin_rps']:9.2f} {s['wasted_pct']:8.1f}")


def main():
    if "--sweep" in sys.argv:
        return sweep()
    results = {}
    for factory in (lambda r: TTLCache(r, 1800.0), lambda r: TTLCache(r, 3 * 3600.0), ActuarialCache, OracleCache):
        name, m = run(factory)
        results[name] = m
    print(f"\nkeys={N_KEYS} req/s={REQ_RATE} origin cap={ORIGIN_CAP} req/s  outage {OUTAGE[0] // 60}-{OUTAGE[1] // 60} min  horizon {T_END // 3600} h\n")
    hdr = f"{'phase':9} {'policy':11} {'correct%':>8} {'wrong%':>7} {'error%':>7} {'origin/s':>9} {'peak/s':>7} {'wasted%':>8}"
    print(hdr); print("-" * len(hdr))
    for phase, _, _ in Metrics.PHASES:
        for name, m in results.items():
            s = m.summary().get(phase)
            if s:
                print(f"{phase:9} {name:11} {s['correct_pct']:8.2f} {s['wrong_pct']:7.2f} {s['error_pct']:7.2f} {s['origin_rps']:9.2f} {s['origin_peak']:7.0f} {s['wasted_pct']:8.1f}")
        print()
    # time series
    with open("timeseries.csv", "w") as f:
        f.write("policy,t,served,wrong,error,origin_calls,origin_ok,wasted,price\n")
        for name, m in results.items():
            for row in m.rows:
                f.write(name + "," + ",".join(f"{x:g}" for x in row) + "\n")
    arr = {n: np.array(m.rows, dtype=float) for n, m in results.items()}
    svg_chart({n: a[:, 4] for n, a in arr.items()}, "origin_load.svg",
              "Origin requests per second (10 s mean)", "req/s", ymax=ORIGIN_CAP * 4)
    svg_chart({n: 100 * a[:, 2] / np.maximum(a[:, 1] + a[:, 3], 1) for n, a in arr.items()}, "wrong_served.svg",
              "Share of responses carrying a stale (changed) value, %", "%")
    svg_chart({n: 100 * a[:, 3] / np.maximum(a[:, 1] + a[:, 3], 1) for n, a in arr.items()}, "errors.svg",
              "Share of requests answered with an error, %", "%")
    svg_chart({"actuarial": arr["actuarial"][:, 7]}, "price.svg",
              "Actuarial: shared origin price (refresh bought when P(changed) exceeds price x Exp(1))", "price", ymax=PRICE_MAX)


if __name__ == "__main__":
    main()
