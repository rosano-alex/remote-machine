# Novel, Emerging and Less-Known Techniques Beyond the Standard TTL Fallback Cache

Scope: improvements beyond "soft TTL + hard TTL + stale-while-revalidate + single-flight + jitter + circuit breaker", 2015–2026 with foundational earlier work. Each catalogue entry gives: problem solved, mechanism/parameters, where used/published (with date), one-line evidence, and known downsides. Items marked **[weak source]** rest on vendor or secondary material only.

Research method note: ~50 search/fetch calls across arXiv, USENIX, RFCs, vendor docs and engineering blogs. Two primary PDFs (Zanzibar ATC'19, Scaling Memcache NSDI'13) were downloaded and text-extracted; quotes from them are paraphrased from the extracted text.

---

## Key Question 1: Adaptive / learned TTLs (per-key TTLs from change rate or access pattern; grace adapted to origin health)

### Takeaway
Adaptive-TTL work splits into two families that are rarely combined: (a) hit-rate/size-targeted TTL control for CDNs (Basu et al. d-TTL/f-TTL; LRB-style learned eviction) and (b) change-rate-driven per-key refresh intervals (Readyset ADAPTIVE, RLCache, Bilkent query-cache TTLs, DNS DTTL). Only Readyset ties the adaptation to an explicit upstream-load cap, and no system found adapts the *grace window* from origin health automatically — the closest is Varnish/Fastly VCL that switches grace length on backend health-check state.

### Cited Findings

**Hit-rate-targeted adaptive TTL (CDN)**
- *Problem:* CDN traffic is bursty/non-stationary; fixed TTLs can't hold a target hit rate. *Mechanism:* d-TTL adjusts one TTL by stochastic approximation (TTL up on miss, down on hit) to converge on a hit-rate target; f-TTL uses a two-level cache with two TTLs where level 1 filters non-stationary traffic and level 2 keeps stationary content, controlling both hit rate and expected cache size. *Where:* Basu, Sundarrajan, Ghaderi, Shakkottai, Sitaraman, "Adaptive TTL-Based Caching for Content Delivery," arXiv 1704.04448 (2017, Akamai/UMass/Texas A&M authors). *Evidence:* on a 9-day production-CDN trace of 500M requests both algorithms converged to the hit-rate target within ~1.3% error, and f-TTL needed a "significantly smaller cache size" than d-TTL for the same hit rate. *Downside:* TTL can diverge when the target is infeasible (e.g., one-hit wonders dominate). — [arXiv 1704.04448](https://arxiv.org/abs/1704.04448)
- *Learned eviction (not TTL):* LRB ("Learning Relaxed Belady", NSDI 2020) approximates Belady's oracle for CDN caches by learning whether an object's next access is beyond a boundary and sampling ~64 candidates; memory overhead 1–3% of cache size in the prototype. LRB does not model TTLs. — [LRB NSDI'20 talk slides](https://www.cs.princeton.edu/~wlloyd/papers/lrb-nsdi20-talk-public.pdf)
- *Learned TTL interference finding:* RLCache (arXiv 1909.13839, 2019) uses RL to estimate per-object TTLs and reports that a dynamically adjusted TTL "struggles to learn correct values when cache capacity is limited, because the eviction policy interferes with the TTL policy." — [RLCache](https://arxiv.org/pdf/1909.13839)

**Change-rate-driven per-key refresh intervals**
- *Readyset ADAPTIVE (2026, database query-result cache):* each cached result set's refresh interval is adjusted independently: if the result changed at its last refresh (detected via order-insensitive hash of the result set) the interval shortens; if unchanged it lengthens. Interval clamped to 10%–100% of the configured interval; total extra upstream load capped (default 100% of original refresh load; CLI flag `--shallow-adaptive-max-extra-load-percent`). Syntax: `CREATE SHALLOW CACHE WITH (POLICY TTL 60 SECONDS REFRESH EVERY 15 SECONDS, ADAPTIVE)`. *Evidence (vendor, unverified):* p95 staleness fell 86% vs scheduled refresh and 97% vs straight TTL (9040 ms → 1597 ms → 215 ms in their demo); matching that with a shorter fixed interval would need ~5.9x upstream load vs ~1.6x for adaptive. *Downsides:* step-size formula not published; operators must watch "wasted refresh" and "coalescing timeout" metrics. **[weak source: vendor blog]** — [Readyset adaptive cache blog](https://readyset.io/blog/adaptive-cache); [Readyset command reference](https://readyset.io/docs/command-reference)
- *Bilkent web-search result cache:* TTLs set "in an adaptive manner, on a per-query basis" instead of a global TTL ("Adaptive time-to-live strategies for query result caching in web search engines"). — [Bilkent repository](https://repository.bilkent.edu.tr/items/33e59bbc-2595-4cba-9197-d37967375de2)
- *DNS "DTTL" adaptive refresh:* changes a DNS cache item's TTL as the resolving (query) rate varies, trading consistency against hit rate. — [World Scientific chapter](https://worldscientific.com/doi/10.1142/9789813146426_0014)
- *Patent prior art:* "Generation of user-specific time-to-live values using machine learning" (US 12,640,945) exists, indicating industrial interest in per-user learned TTLs. — [USPTO](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/12640945)

**TTL-aware eviction / proactive expiration (storage-side)**
- *Twitter OSDI 2020 fleet study* (Yang, Yue, Rashmi; 153 Twemcache clusters): TTL "often defines the working set" because TTL limits the effective unexpired working set — i.e., expiring promptly matters more than eviction policy for many workloads. — [USENIX OSDI'20](https://www.usenix.org/conference/osdi20/presentation/yang)
- *Segcache (NSDI 2021, Twitter/CMU):* TTL-indexed, segment-structured cache; a background thread scans TTL buckets holding only metadata so expired objects leave within ~1 s; 22–60% lower memory than state-of-the-art on production traces; NSDI Community Award. — [Segcache paper](https://www.usenix.net/system/files/nsdi21-yang.pdf); [author blog](https://blog.junchengyang.com/system/cache/2021/04/01/segcache)
- *Psyche (U. Toronto MASc thesis, 2025):* compares lazy/proactive/periodic expiry; matches Proactive-TTL miss ratio on Twitter traces while cutting eviction/expiry queue metadata by 50%. — [Chu MASc 2025](https://www.eecg.utoronto.ca/~stumm/Theses/Chu-MASc25.pdf)
- *MAT (learned eviction in CacheLib):* a learned eviction framework implemented in Meta's CacheLib achieved request rates similar to the LRU-based system end to end (eviction, not TTL). — [ar5iv 2301.11886](https://ar5iv.labs.arxiv.org/html/2301.11886)

**Grace adapted to origin health (closest found)**
- *Varnish grace + health:* `vcl_backend_response` sets `beresp.grace = 24h`; `vcl_recv` does `if (std.healthy(req.backend_hint)) { set req.grace = 10s; }` so a healthy backend caps effective grace at 10 s and a sick backend unlocks the full 24 h. Grace and `keep` are additive (10 s grace + 1 min keep = object survives 70 s past TTL). — [Varnish users guide: grace](https://raw.githubusercontent.com/varnishcache/varnish-cache/master/doc/sphinx/users-guide/vcl-grace.rst)
- *Fastly stale-if-error default:* stale is served automatically only when the origin is marked *sick* by health checks; for a reachable-but-5xx origin or an unreachable origin the VCL must explicitly `return(deliver_stale)` in `vcl_fetch`/`vcl_error`. — [Fastly staleness concepts](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale)
- *DNS adaptive TTL effects (measurement):* Moura et al., "Cache Me If You Can: Effects of DNS Time-to-Live," IMC 2019 — longer TTLs cut median latency from 183 ms to 28.7 ms for one ccTLD (.uy), which lengthened its TTLs after the study. — [ISI publication page](https://www.isi.edu/results/publications/20068/cache-me-if-you-can-effects-of-dns-time-to-live); [extended tech report](https://ant.isi.edu/bib/Moura19a.html)

### Inferences
- The two adaptive families optimise different objectives (hit rate/size vs. staleness) and could be combined: per-key change-rate estimation to set the *soft* TTL, and a fleet-wide hit-rate controller to set the *hard* TTL/eviction budget. RLCache's interference finding warns that TTL and eviction controllers need to be coordinated or decoupled.
- Readyset's "clamp + global load cap" is directly transferable to an app-level TTL fallback cache: shrink per-key soft TTL for volatile keys, but bound total refresh RPS to a fixed multiple of the baseline.
- Varnish's health-gated grace is the only concrete "health → grace window" mechanism found; it is binary (healthy/sick), not graded by error rate or latency.

### Gaps
- No paper or system found that sets the *grace/hard-TTL window* continuously from origin health signals (error rate, latency, concurrency limit state). Only binary health-check gating (Varnish, Fastly) exists.
- Readyset's adaptive step function and the exact f-TTL cache-size reduction figure were not retrievable.
- No source found that attaches a "confidence" to a learned TTL or exposes per-key change-rate estimates to clients.

---

## Key Question 2: Validators instead of TTLs (ETag / 304 revalidation, versions / vector clocks, bandwidth-saving stale refresh)

### Takeaway
Validator-based revalidation is well standardised (RFC 9111) and widely implemented at CDNs (Fastly, Varnish `keep`, Cloudflare Cache Reserve) to make stale refreshes cheap (304 → extend lifetime, reset Age, no body transfer). Version-token revalidation at the application layer appears mainly as consistency tokens (Zanzibar zookies, Cosmos session tokens — see Q3/Q7) rather than as explicit "cheap refresh" mechanisms.

### Cited Findings
- *RFC 9111 (June 2022) semantics:* `Age` is the sender's estimate of time since the response was generated or successfully *validated* at the origin; "the presence of an Age header field implies that the response was not generated or validated by the origin server for this request"; caches MUST set Age on responses served from cache. A cache "MUST NOT generate a stale response unless it is disconnected or doing so is explicitly permitted" (by `max-stale`, RFC 5861 extensions, or an out-of-band contract). `no-cache`, `must-revalidate`, `proxy-revalidate`/`s-maxage` forbid stale serving. — [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html)
- *Validator revalidation of expired objects (Fastly):* objects with ETag/Last-Modified are revalidated with `If-None-Match`/`If-Modified-Since`; a 304 "extends the existing object's lifetime and resets its Age", original cached headers kept; expired objects with a validator can still be revalidated avoiding body transfer; a 304 with no freshness headers gets a default 2-minute TTL when the original TTL came from `Expires`. — [Fastly staleness concepts](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale)
- *Varnish `keep`:* retains the object beyond TTL+grace purely as a 304 candidate so the backend request can be conditional. — [Varnish grace/keep doc](https://raw.githubusercontent.com/varnishcache/varnish-cache/master/doc/sphinx/users-guide/vcl-grace.rst)
- *Cloudflare Cache Reserve:* invalidation (as opposed to purge-by-URL) keeps the stored object and can reuse it on a 304 from origin, billed as a Class A operation. — [Cache Reserve docs](https://developers.cloudflare.com/cache/advanced-configuration/cache-reserve/)
- *Browser-side validator refresh:* `fetch(..., {cache: "default"})` makes a conditional request when the entry is stale; `"no-cache"` always makes a conditional request; `"force-cache"` returns a stale match with no revalidation. — [MDN Request.cache](https://developer.mozilla.org/en-US/docs/Web/API/Request/cache)
- *Lease tokens as write validators (Facebook memcache, NSDI 2013):* a 64-bit lease token bound to a key is returned on miss; the set is accepted only if the token is still valid (invalidated by an intervening delete) — "similar to how load-link/store-conditional operates"; prevents stale sets. — [Scaling Memcache at Facebook](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf)
- *Content-hash keys for semantic/LLM caches:* include a hash of the source document in the cache key so a changed document misses without an explicit purge. **[weak source: blog]** — [tianpan.co](https://tianpan.co/blog/2026/04/20/cache-invalidation-ai-semantic-rag)

### Inferences
- An app-level TTL fallback cache can treat the refresh path as a validator exchange: send the stored ETag/version on every background refresh; a 304/unchanged response should *extend soft TTL and reset age* (Fastly semantics) rather than being treated as a no-op, which makes the "hot keys that rarely change" case nearly free.
- Memcache leases suggest a generalisation: a refresh token issued at stale-read time that the single-flight refresher must present, so a concurrent explicit invalidation wins over a late refresh result (prevents "stale set" after invalidation).

### Gaps
- No source found quantifying how often application APIs (as opposed to CDNs) support conditional requests, nor measurements of bandwidth saved specifically on stale-while-revalidate refreshes.
- No system found that uses vector clocks specifically to revalidate app-cache entries without body re-fetch (version tokens appear instead, see Q3).

---

## Key Question 3: Push / invalidate-based freshness replacing polling TTL (Hollow, Zanzibar zookies, Spanner snapshots, cache tags, LaunchDarkly, Envoy xDS)

### Takeaway
Push/invalidate designs trade TTL polling for (i) versioned snapshot+delta streams (Hollow), (ii) invalidation pipelines keyed off the database commit log (Facebook mcsqueal), (iii) streaming with polling fallback (LaunchDarkly), and (iv) consistency tokens that let a cache serve from a quantized stale snapshot while guaranteeing "at least as fresh as the token" (Zanzibar zookies). Zookies are the clearest model for bounded staleness with a cache: the token sets a lower bound on the evaluation timestamp, the server picks any timestamp ≥ it, and rounding timestamps up to coarse quanta makes most requests share cache entries.

### Cited Findings

**Consistency tokens / zookies (Google Zanzibar, USENIX ATC 2019)**
- *Problem:* the "new enemy" problem — applying an old ACL to new content or ignoring ordering between ACL changes. Zanzibar needs external consistency and "snapshot reads with bounded staleness." — [Zanzibar paper PDF](https://www.usenix.org/system/files/atc19-pang.pdf)
- *Mechanism:* a zookie is "an opaque byte sequence encoding" a timestamp (client content version or read snapshot). A content-change check (no zookie) returns a zookie that the client stores atomically with the content version; later checks carry it and are "always evaluated at a consistent snapshot no earlier than the given zookie." The protocol's at-least-as-fresh semantics let Zanzibar "choose any timestamp fresher than the one encoded in a zookie," which allows serving "most checks at a default staleness with already replicated data" and "quantize evaluation timestamps to avoid hot spots." — [Zanzibar paper PDF](https://www.usenix.org/system/files/atc19-pang.pdf)
- *Default staleness is adaptive to replication health:* when no zookie is given the server uses a default staleness; on each Spanner read Zanzibar gets a hint whether the data at that timestamp required an out-of-zone read; each server tracks the frequency of such out-of-zone reads at default and fresher staleness values and "updates the default staleness bound to the lowest 'safe' value"; this is "purely a performance optimization" and never violates zookie constraints. — [Zanzibar paper PDF](https://www.usenix.org/system/files/atc19-pang.pdf)
- *Timestamp quantization for cache sharing:* evaluation timestamps are "rounded up to a coarse granularity, such as one or ten seconds, while respecting staleness constraints from request zookies," so "the vast majority of recent checks and reads" share cache results despite microsecond timestamps in cache keys; rounding *up* is safe because a Spanner snapshot read at T observes all writes ≤ T even if T is in the future (it waits for TrueTime). — [Zanzibar paper PDF](https://www.usenix.org/system/files/atc19-pang.pdf)
- *Evidence:* Safe requests (zookie >10 s old, served in-region) are "about two orders of magnitude" more frequent than Recent requests (<10 s, often need inter-region round trips); p95 latency <10 ms, availability >99.999% over 3 years; delegate-side check cache hit 10% + 12% from lock table prevents 500K internal RPCs/s of hot spots; Spanner reads 0.5 ms median / 2 ms p95; 1% of Spanner reads (200K/s) benefit from hedging. — [Zanzibar paper PDF](https://www.usenix.org/system/files/atc19-pang.pdf); [Google Research page](https://research.google/pubs/zanzibar-googles-consistent-global-authorization-system/)
- *Downsides (as reported by re-implementers):* SpiceDB's `fully_consistent` mode "bypass[es] the cache … at all times, which can put significant load onto the service"; the staleness window is set by `--datastore-revision-quantization-interval`; a forum commenter calls Zanzibar "a very clever cache" that "asks for cooperation" from clients to achieve consistency. Warrant implements the same "bounded staleness protocol." **[secondary sources]** — [AuthZed consistency blog](https://authzed.com/blog/consistency-is-the-key-to-performance-and-safety); [SpiceDB API consistency docs](https://docs.authzed.com/reference/api-consistency); [Warrant data consistency](https://docs.warrant.dev/data-consistency); [AuthZed forum thread](https://linen.authzed.com/t/10005836/question-about-zookies-and-consistency)

**Spanner timestamp bounds (per-request staleness)**
- Reads can be strong, exact-staleness (absolute or relative timestamp; can be in the future and waits), or bounded-staleness, where Spanner "picks the newest timestamp within that limit that lets the read run on the closest available replica without blocking"; bounded staleness works only in single-use read-only transactions and is a little slower than exact staleness because of a negotiation phase; recommendation: "Use a minimum staleness of 10 seconds to get a benefit." — [Spanner timestamp bounds](https://docs.cloud.google.com/spanner/docs/timestamp-bounds)

**Versioned snapshot + delta distribution (Netflix Hollow, 2016–)**
- Single producer → many read-only consumers; each data state is a full snapshot; consumers bootstrap from a recent snapshot then apply deltas; producer "encapsulates the details of compacting, publishing, announcing, validating, and (if necessary) rollback"; in-memory copy is not persisted so a restarting consumer re-fetches a snapshot from the blob store. Example artifact sizes in a 2026 demo: 620 KB delta vs 10.4 MB snapshot, published to S3 with versions announced via DynamoDB. Target: KB–GB datasets, not TB. Netflix had used it >2 years for datasets serving live customer requests at time of writing. — [hollow.how](https://hollow.how/); [InfoQ 2016 announcement](https://www.infoq.com/news/2016/12/announcing-netflix-hollow); [InfoQ 2017](https://infoq.com/news/2017/01/netflix-introduces-hollow); [2026 conference slides](https://hosted-files.sched.co/osselcna2026/88/slides-export.pdf); [GR8Conf 2018 slides](https://es.slideshare.net/rperezalcolea/gr8confus-2018-high-performant-inmemory-datasets-with-netflix-h0110w)

**Commit-log-driven invalidation (Facebook memcache, NSDI 2013)**
- SQL statements that modify authoritative state "are amended to include memcache keys that need to be invalidated once the transaction commits"; `mcsqueal` daemons on every database extract deletes from the commit log and broadcast them to every frontend cluster in the region; databases and mcrouters buffer deletes when downstream is unresponsive and replay later ("a failure or delay … results in an increased probability of reading stale data"). — [Scaling Memcache at Facebook](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf)
- *Remote markers (cross-region):* on a write affecting key k, set marker r_k in the region, write to master embedding k and r_k to be invalidated, delete k locally; a later miss checks r_k to decide whether to read from master or local replica — "we explicitly trade additional latency when there is a cache miss, for a decreased probability of reading stale data." Known flaw: concurrent modifications can delete a marker that should remain. — [same](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf)

**Streaming flags with polling fallback (LaunchDarkly)**
- Started with polling in 2014, moved to SSE streaming because "as you change your polling to go from once an hour to once a minute, your external network traffic goes up sixty-fold"; SDKs can fall back to polling (discouraged); Relay Proxy holds one upstream stream, fans out locally and caches flag values (optionally in Redis) so new SDKs load from the local cache. — [LaunchDarkly polling→streaming blog](https://launchdarkly.com/blog/launchdarklys-evolution-from-polling-to-streaming/); [LD architecture docs](https://launchdarkly.com/docs/home/getting-started/architecture); [designing for failure blog](https://launchdarkly.com/blog/designing-for-failure-to-avoid-disaster/)

### Inferences
- A zookie-like design is portable to any app cache fronting a versioned store: return a monotonic version token with writes; cache entries keyed by (key, quantized_version_floor); a read with token v is served from any cached entry whose snapshot ≥ v, else refreshed. Quantizing the "as-of" timestamp (1–10 s) is what makes the cache hit rate high while still honoring per-request freshness.
- Zanzibar's *adaptive default staleness* is an existence proof of a system that tunes its default staleness bound from a backend health/latency signal (out-of-zone read frequency) — the closest match found to "adapt grace to origin health," though it adapts freshness downward for latency rather than upward for resilience.
- Hollow's "last loaded state keeps serving" plus blob-store snapshots is an architecture-level last-known-good fallback (see Q7).

### Gaps
- Cloudflare cache tags / Workers KV internal design and Envoy xDS delta/SotW mechanics were not researched due to budget; no primary sources collected.
- Zanzibar's exact default staleness values and per-staleness-level safety thresholds are not published in the extracted text.

---

## Key Question 4: Health-aware / origin-aware refresh (refresh-ahead, prioritised refresh queues, refresh budgets, adaptive concurrency, criticality-based shedding)

### Takeaway
Industry has mature adaptive-concurrency controllers (Netflix concurrency-limits, Envoy gradient controller) and criticality-propagating load shedding with client-side adaptive throttling and retry budgets (Google SRE). Refresh-ahead exists as a library primitive (Caffeine `refreshAfterWrite`) but is access-triggered, not scheduled. No source was found that explicitly ties background-refresh *admission* to an origin error budget; the pieces (criticality labels, partitioned concurrency limits, retry budgets) exist separately and would need to be composed.

### Cited Findings

**Refresh-ahead primitives**
- *Caffeine `refreshAfterWrite`:* after the duration an entry becomes eligible; the refresh "will only be actually initiated when the entry is queried"; old value returned while async reload runs; if reload throws, old value kept and exception logged; runs on `ForkJoinPool.commonPool()` by default; combined with `expireAfterWrite`, an eligible-but-unqueried entry simply expires; `CacheLoader.reload(K,V)` can compute from the old value and the `coalescing-bulkloader-reactor` example batches reloads; `LoadingCache.refresh(K)` deduplicates in-flight refreshes and its future supports "reload, on failure return cached value." — [Caffeine Refresh wiki](https://github.com/ben-manes/caffeine/wiki/Refresh)
- *Elixir `Cache.RefreshAhead`:* refreshes at a set interval before expiry and "only keys that are actively read get refreshed, since unread keys naturally expire." — [hexdocs](https://elixir-cache.hexdocs.pm/Cache.RefreshAhead.md)
- *Fastly SWR + request collapsing:* during SWR the leader and all followers get the stale object immediately and the leader runs the background refresh; in a blocking stale-if-error fetch followers wait, and if the fetch fails and falls back to stale, the leader sees the real error while followers get a distinct `RequestCollapse` error code. — [Fastly staleness concepts](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale)

**Adaptive concurrency limits (origin-aware admission)**
- *Netflix concurrency-limits (Java, 2018–):* applies TCP congestion control to service concurrency; RPS limits "go stale as systems auto-scale," so limit concurrency via Little's Law (Limit = RPS × latency). Vegas: estimates queue = L × (1 − minRTT/sampleRTT), +1 if queue < alpha, −1 if > beta per window. Gradient2: divergence between long-term and short-term exponential latency averages; sustained divergence cuts the limit aggressively. Enforcement: simple gauge, or *percentage partitions* (e.g., 90% live / 10% batch, or a guaranteed share for writes). gRPC server limiter rejects with `UNAVAILABLE`; servlet filter returns 429; `BlockingAdaptiveExecutor` sizes a pool to the limit. — [Netflix/concurrency-limits README](https://github.com/Netflix/concurrency-limits); ports: [.NET](https://github.com/CosX/ConcurrencyLimits.NET), [Rust tower-acc](https://docs.rs/tower-acc)
- *Envoy adaptive concurrency filter (gradient controller):* gradient = (minRTT + B)/sampleRTT with B = minRTT × buffer%; new limit = gradient × old limit + headroom, headroom pinned to sqrt(limit); minRTT re-measured on an interval (example 60 s, 50 samples, 10% jitter) with concurrency pinned to `min_concurrency` (3 by default) during measurement, and re-triggered if the limit sits at minimum for 5 consecutive windows; sample percentile configurable (example p90); example update interval 0.1 s. — [Envoy adaptive concurrency filter docs](https://www.envoyproxy.io/docs/envoy/latest/configuration/http/http_filters/adaptive_concurrency_filter)

**Criticality and client-side throttling (Google SRE book, 2016)**
- Four criticality levels: CRITICAL_PLUS (most important; failure = serious user-visible impact), CRITICAL (default for production jobs; provision for all CRITICAL + CRITICAL_PLUS), SHEDDABLE_PLUS (partial unavailability expected; default for batch), SHEDDABLE (frequent partial, occasional full unavailability expected). "Criticality is inherited by default": if a backend handling request A issues B and C, they carry A's criticality. — [SRE book: Handling Overload](https://sre.google/sre-book/handling-overload/)
- *Adaptive throttling:* each client tracks `requests` and `accepts` over 2 minutes; once requests ≥ K × accepts it rejects new requests locally with a probability (formula in the chapter); recommended K = 2. *Retry budgets:* at most 3 attempts per request; a client retries only while retries are <10% of its requests. — [same](https://sre.google/sre-book/handling-overload/)
- *Criticality over time:* Google Cloud CRE notes a request may move between criticality buckets over time; a handbook warns "if every team labels their feature CRITICAL_PLUS, the signal is destroyed." — [Google Cloud CRE load shedding](https://cloud.google.com/blog/products/gcp/using-load-shedding-to-survive-a-success-disaster-cre-life-lessons/); [graceful degradation handbook](https://handbook-hld.pages.dev/curriculum/reliability-and-operations/graceful-degradation/)
- *Open-source mirror of criticality levels:* Kratos `criticality` Go package (higher value = more critical; CRITICAL is default for production). — [pkg.go.dev kratos criticality](https://pkg.go.dev/github.com/gdchenli/kratos/pkg/net/criticality)

**Health-gated stale serving at the edge (see also Q1)**
- Fastly: stale-if-error automatic only when origin is *sick* per health checks; Varnish: grace capped at 10 s when `std.healthy()` else full grace. — [Fastly](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale); [Varnish](https://raw.githubusercontent.com/varnishcache/varnish-cache/master/doc/sphinx/users-guide/vcl-grace.rst)
- *Facebook memcache client sliding window:* clients use a TCP-like sliding window on outstanding memcache requests that "grows slowly upon a successful request and shrinks when a request goes unanswered." — [Scaling Memcache](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf)
- *DNS serve-stale timers (RFC 8767, March 2020):* client response timer 1.8 s (answer with stale before a 2 s client timeout), query resolution timer ~10–30 s, failure recheck timer ≥30 s between retries to a failing authority, max stale timer 1–3 days; stale answers carry TTL 30 s (never 0) to avoid client retry floods; stale used only after a good-faith refresh attempt fails, and refresh attempts continue after serving stale. — [RFC 8767](https://www.rfc-editor.org/rfc/rfc8767.html)

### Inferences
- A "refresh budget tied to origin error budget" can be built from existing parts: label background refreshes SHEDDABLE (Google criticality), run them through a *partitioned* adaptive concurrency limiter (Netflix percentage partitions, e.g., refreshes may use ≤10% of the learned limit), and apply the SRE retry budget (refresh retries ≤10% of refresh attempts). When the gradient controller cuts the limit, refreshes are the first traffic shed and soft TTLs effectively lengthen.
- RFC 8767's "failure recheck timer" (≥30 s) and "respond with stale at 1.8 s" are directly reusable as app-cache parameters: cap probe frequency to a sick origin per key/host, and set a *latency* budget after which a stale value is returned even if the refresh has not failed yet (a time-based rather than error-based stale trigger).
- Fastly's distinct `RequestCollapse` error for followers suggests surfacing "stale because a collapsed leader failed" separately from "stale because my own refresh failed" in metrics.

### Gaps
- No published system found that explicitly links refresh admission to an SLO error budget or that prioritises a refresh queue by (hotness × time-to-expiry); only generic blog descriptions of refresh-ahead exist.
- Netflix Gradient/Gradient2 exact formula not confirmed from the README; Envoy defaults for several parameters are not stated in docs.

---

## Key Question 5: Serving stale "with confidence" (freshness metadata on responses, UI staleness patterns, degraded-UX contracts)

### Takeaway
HTTP standardised freshness metadata down to `Age` (RFC 9111 obsoleted `Warning` 110 entirely), while client data libraries expose staleness as state (TanStack `staleTime`/`gcTime`, Apollo fetch policies without age tracking). Explicit "you are viewing stale data" UX exists at the edge (Cloudflare Always Online banner with Refresh button) and in local-first apps (Linear's sequence-ID catch-up), but no standard app-level contract for "confidence in stale data" was found.

### Cited Findings
- *RFC 9111:* `Warning` header is obsoleted — "not widely generated or surfaced," its information "can be gleaned from other fields such as Age." `Age` is set on every cache-served response. — [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html)
- *Fastly:* a 304 revalidation "resets its Age" — so Age reflects time since last *validation*, not since generation. — [Fastly staleness](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale)
- *Cloudflare Always Online UX:* when origin is unreachable (520–527 only; not for reachable-but-erroring origins), Cloudflare serves a stale cached copy or an Internet Archive snapshot; visitors "see a banner at the top of the page stating they're viewing an archived version" with a Refresh button to re-check the origin. — [Always Online docs](https://developers.cloudflare.com/cache/how-to/always-online/)
- *TanStack Query v5:* `staleTime` governs fresh vs stale; `'static'` and `Infinity` both prevent staleness-based refetches, with `'static'` stricter (blocks `refetchOnReconnect: 'always'`); `refetchOnReconnect: true` refetches on reconnect only if stale; inactive queries are garbage-collected after 5 min by default (`gcTime`); `gcTime` should be ≥ `staleTime`; `PersistQueryClientProvider` persists the cache for offline use. — [TanStack important defaults](https://tanstack.com/query/v5/docs/framework/react/guides/important-defaults); [QueryObserverOptions](https://tanstack.com/query/v5/docs/framework/react/reference/interfaces/QueryObserverOptions); [caching guide mirror](https://www.mintlify.com/TanStack/query/concepts/caching)
- *Apollo Client:* fetch policies `cache-first` (default), `cache-only` (`dataState: "empty"` if missing), `cache-and-network`, `network-only`, `no-cache`, `standby`; `nextFetchPolicy` for subsequent executions; `pollInterval` default 0; the docs describe no age/staleness tracking — `cache-first` decides on presence, not age. — [Apollo queries docs](https://www.apollographql.com/docs/react/data/queries)
- *Browser fetch cache modes:* `force-cache` returns a stale match without revalidation; `only-if-cached` returns a stale match or a 504 (same-origin only; Chrome throws `TypeError` on miss instead). No way to pass `max-stale`/`min-fresh` through the `cache` option. — [MDN Request.cache](https://developer.mozilla.org/en-US/docs/Web/API/Request/cache)
- *Linear (local-first):* full workspace copy in IndexedDB with a MobX object graph; client compares its last sync ID with the server's to measure how far behind it is, then requests all actions with higher IDs in order; a HN commenter claims plain last-write-wins without conflict detection (unverified). **[secondary sources]** — [performance.dev on Linear](https://performance.dev/what-makes-linear-feel-instant); [HN thread](https://hn.svelte.dev/item/44123131)
- *Facebook memcache "stale values":* on delete, the value is kept briefly in a structure so clients that can tolerate stale data get it (marked stale) instead of waiting for the lease holder. — [Scaling Memcache](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf)
- *DNS stale answers carry an explicit short TTL (30 s)* so downstream caches know the answer is short-lived. — [RFC 8767](https://www.rfc-editor.org/rfc/rfc8767.html)

### Inferences
- With `Warning: 110` gone, a response-level stale signal needs custom fields; combining `Age` (time since last validation) with a reason code (`stale-while-revalidate`, `stale-if-error`, `collapsed-leader-failed`) mirrors what Fastly already distinguishes internally.
- Client libraries treat staleness as binary (fresh/stale) with no "age of data" surfaced to UI; an app cache that returns `{value, age, freshness_state, last_validated_at}` would let UIs implement the Cloudflare-style banner.
- Linear's sequence-ID model is a client-side analogue of zookies: the client knows exactly how many updates it is behind.

### Gaps
- No academic or industry source found defining a formal "degraded UX contract" or a confidence score attached to stale data in app caches.
- Figma / Google Docs offline staleness UX not researched (budget).

---

## Key Question 6: Probabilistic / statistical approaches (XFetch, hedging, Bloom-filter invalidation, delta consistency, entropy-based scheduling)

### Takeaway
XFetch (VLDB 2015) is the established coordination-free probabilistic early-recompute scheme; hedged requests with a dynamic percentile delay are production-proven in Zanzibar; Bloom-filter invalidation appears mostly in patents and one mobile-broadcast paper, with the "Bloom paradox" as a cautionary result. No source was found for "delta consistency" or entropy-based refresh scheduling in app caches.

### Cited Findings
- *XFetch — "Optimal Probabilistic Cache Stampede Prevention"* (Vattani, Chierichetti, Lowenstein; PVLDB 8(8):886–897, VLDB 2015): requests randomly decide to recompute before expiry; algorithms claimed theoretically optimal and "much better" than real-world solutions. Rust reference implementation: recompute when `now - delta*beta*ln(rand()) >= expiry`, where delta is the measured recompute time; `beta > 1` favours earlier recompute, 1.0 recommended. — [VLDB volume page](https://mail.vldb.org/pvldb/volumes/8/paper/Optimal%20Probabilistic%20Cache%20Stampede%20Prevention); [IRIS record](https://iris.uniroma1.it/handle/11573/877847); [xfetch crate](https://docs.rs/crate/xfetch/latest)
- *Hedged requests (Zanzibar, ATC 2019):* send the same request to multiple replicas, use the first response, cancel others; to avoid multiplying load, "first send one request and defer sending hedged requests until the initial request is known to be slow"; each server keeps a delay estimator computing an Nth-percentile latency dynamically, limiting hedge traffic to "a small fraction"; they do *not* hedge between Zanzibar servers because checks have heterogeneous cost and hedging "would result in duplicating the most expensive workloads." 1% of Spanner reads (200K/s) benefit. — [Zanzibar PDF](https://www.usenix.org/system/files/atc19-pang.pdf) (hedging originally from Dean & Barroso, "The Tail at Scale," CACM 2013 — [Google Research](https://research.google/pubs/pub40801/))
- *Lease rate-limiting as probabilistic herd control (Facebook):* memcached returns a lease token "only once every 10 seconds per key"; other requesters are told to wait briefly; measured peak DB query rate for herd-prone keys fell from 17K/s to 1.3K/s over a week. — [Scaling Memcache](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf)
- *Zanzibar lock table:* per-server lock table tracks outstanding reads/checks so "among requests sharing the same cache key only one request will begin processing; the rest block" — single-flight keyed by (key, quantized timestamp); contributes 12% (checks) and 9% (reads) savings beyond the cache hit rate. — [Zanzibar PDF](https://www.usenix.org/system/files/atc19-pang.pdf)
- *Bloom-filter invalidation (patents and one paper):* US 10,715,619 — server keeps a Bloom filter of what each client cache likely holds and sends an invalidation only if the filter says the client may have the old version; US 10,572,381 family — two Bloom filters (active/inactive) to skip unnecessary invalidation scans; US 9,305,056 — Bloom filters over records in a query result to decide when cached results must be invalidated; Tagashira et al. (IEICE 2011) — Bloom filter as a broadcast invalidation report for mobile caches. — [US 10,715,619](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10715619); [US 10,572,381](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10572381); [US 9,305,056](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9305056); [IEICE 2011](https://global.ieice.org/en_transactions/information/10.1587/transinf.E94.D.1590/_p)
- *Bloom paradox (Rottenstreich & Keslassy, IEEE/ACM ToN 2015):* "sometimes, the Bloom filter is harmful and should not be queried" — when prior membership probability is low, positives are mostly false. — [ToN 2015 paper](https://webee.technion.ac.il/~isaac/p/ton15_paradox.pdf)
- *Probabilistically Bounded Staleness (Bailis et al., VLDB 2012; VLDBJ 2014; CACM 2014):* predicts t-visibility (probability a write is visible t seconds after it returns), k-staleness, and ⟨k,t⟩-staleness for Dynamo-style partial quorums using the WARS latency model and Monte Carlo; long-tailed write latency dominates; PBS "does not propose new mechanisms to enforce deterministic staleness bounds" but is a lens for prediction. — [PBS VLDB 2012](https://vldb.org/pvldb/vol5/p776_peterbailis_vldb2012.pdf); [arXiv 1204.6082](https://arxiv.org/abs/1204.6082v1); [VLDBJ 2014](https://dcmpx.remotevs.com/org/bailis/www/PL/papers/pbs-vldbj2014.pdf)
- *PBS as a production metric:* Azure Cosmos DB exposes a "Probabilistically Bounded Staleness (PBS)" metric in the portal showing "the probability (measured in milliseconds) of getting consistent reads" for a given read/write region pair. — [Cosmos DB consistency levels](https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels)

### Inferences
- XFetch's `delta` (recompute time) term suggests an extension for TTL fallback caches: scale early-refresh probability by *current origin latency* so a slow origin triggers earlier refreshes (while the circuit is closed) — effectively latency-aware soft TTL.
- Zanzibar's refusal to hedge heterogeneous-cost requests is a design rule for "hedged refresh": only hedge refreshes whose cost is predictable (e.g., single-key GETs), never fan-out recomputations.
- A PBS-style *measured* staleness distribution per key class (p50/p95 age at serve time) is a cheap observability addition that Cosmos DB shows is productisable.

### Gaps
- No source found for "delta consistency" as a named cache technique, nor for entropy-based refresh scheduling; these appear to be unexplored or named differently.
- No Akamai-specific Bloom-filter invalidation publication located; only patents of unspecified assignees were found.

---

## Key Question 7: Durability of the fallback tier (last-known-good snapshots, Cache Reserve, persisted L1, CRDT-replicated and multi-region caches, warm standby; incident evidence)

### Takeaway
Durable fallback tiers exist at every layer — object-storage snapshots (Hollow, Cloudflare Cache Reserve on R2), archive-backed stale pages (Always Online), warm standby pools (Facebook Gutter, ~1% of servers), Kafka-replicated cross-region caches (Netflix EVCache), and CRDT Active-Active Redis. Incident evidence is thin but real: Cloudflare's Feb/Mar 2025 R2 incidents show Cache Reserve degraded to origin fetches (impact <0.049% of cacheable requests), and HashiCorp survived the 2017 S3 outage on Fastly stale-if-error.

### Cited Findings
- *Cloudflare Cache Reserve (GA 2023):* R2-backed "upper-tier cache"; 30-day retention reset on each request; eligibility requires cacheable response, freshness TTL ≥10 h, and `Content-Length`; priced at $0.015/GB-month, $4.50/M Class A (writes), $0.36/M Class B (reads); purge-by-URL deletes from reserve, other purges don't (storage still billed until replaced/expired). Docs do not describe behaviour when origin *and* R2 are down. — [Cache Reserve docs](https://developers.cloudflare.com/cache/advanced-configuration/cache-reserve/)
- *Incident evidence:* Feb 6, 2025 R2 outage (~1 h, credential-rotation error): Cache Reserve R2 operations failed and "cache misses failed over to the origin"; impact <0.049% of cacheable requests, no user-facing failures. Mar 21, 2025: increased R2 read failures again pushed Cache Reserve misses to origin without user-visible failures. — [Cloudflare Feb 6 2025 post-mortem](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/); [Cloudflare Mar 21 2025 incident (zh-cn)](https://blog.cloudflare.com/zh-cn/cloudflare-incident-march-21-2025/)
- *Cloudflare Always Online:* on origin-unreachable (520–527) serves stale cache or Internet Archive Wayback snapshot of the most-visited 200-status URLs from the prior 5 hours; crawl every 30/15/5 days by plan (Free/Pro/Business+); dynamic content not served; banner shown. — [Always Online docs](https://developers.cloudflare.com/cache/how-to/always-online/)
- *Fastly + HashiCorp (2017 S3 outage):* Fastly could not reach HashiCorp's origin but still held cached data; HashiCorp credited `stale-if-error` and `stale-while-revalidate` as the "super important" headers; Fastly warns purge-all overrides stale-if-error and can cause additional 503s. — [Fastly blog: HashiCorp on recovering from failures](https://www.fastly.com/blog/hashicorp-on-recovering-from-failures); [Fastly serve-stale docs](https://www.fastly.com/documentation/guides/full-site-delivery/performance/serving-stale-content/)
- *Facebook Gutter pool (NSDI 2013):* ~1% of memcached servers in a cluster are a dedicated Gutter pool; on no-response from a server the client retries against Gutter, and on a Gutter miss populates it after querying the DB; Gutter entries expire quickly so invalidations are unnecessary — "Gutter limits the load on backend services at the cost of slightly stale data"; failures are converted into Gutter hits, protecting the backing store from surge. — [Scaling Memcache](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf)
- *Netflix EVCache cross-region replication:* writes to the local region emit a message via Kafka; a relay in the target region writes into its local cache; a single Kafka cluster supports >200 EVCache clusters; a third-party summary says only SET is replicated, not DELETE/TOUCH (unverified); Netflix also runs a cache warmer as a deployment step and a Spark-based backup/restore path. **[mixed sources]** — [InfoQ Netflix global cache](https://infoq.com/articles/netflix-global-cache); [EVCache features](https://netflix.github.io/EVCache/features); [EVCache builderscon slides](https://www.slideshare.net/slideshow/evcache-builderscon/113326392); [ByteByteGo on Netflix cache warming](https://blog.bytebytego.com/p/how-netflix-warms-petabytes-of-cache)
- *Redis Enterprise Active-Active (2017–):* CRDT-based geo-distribution, each cluster has its own primary; "strong eventual consistency" — local values may differ briefly but converge; string SETs resolve by last-write-wins while counters/sets merge conflict-free. — [Redis Active-Active docs](https://redis.io/docs/latest/operate/rs/databases/active-active/); [2017 press release](https://redis.io/press/redis-labs-announces-active-active-geo-distribution/)
- *Hollow:* snapshots/deltas live in a blob store (S3 in the example) with versions announced via DynamoDB; a consumer continues to serve its in-memory state and only needs the blob store on restart; Netflix used it for >2 years on live-request-serving servers at time of writing. — [hollow.how](https://hollow.how/); [2026 slides](https://hosted-files.sched.co/osselcna2026/88/slides-export.pdf)
- *DNS serve-stale durability:* RFC 8767 suggests keeping expired records 1–3 days ("maximum stale timer"), separate from max cache TTL, and treats TTLs with the high bit set as positive with a 7-day cap. — [RFC 8767](https://www.rfc-editor.org/rfc/rfc8767.html)
- *Cosmos DB RPO as a durability analogue:* bounded staleness gives RPO = K & T; minimum K/T is 10 ops/5 s single-region and 100,000 ops/300 s multi-region. — [Cosmos DB consistency levels](https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels)

### Inferences
- The Cloudflare incidents show the key durability design rule: a durable fallback tier must itself *fail open to the next tier* (R2 miss → origin), never fail closed; the cost of that is origin load spikes, which is exactly where a refresh/admission budget (Q4) matters.
- Gutter is a "warm standby with fast-expiring entries" pattern applicable in-process: a small secondary LRU that only receives writes during primary failure and whose entries carry short TTLs so no invalidation path is needed.
- Fastly's warning that purge-all defeats stale-if-error implies app caches should implement "soft purge" (mark stale, keep body) as the default and reserve hard delete for security cases.

### Gaps
- No quantified incident report found for EVCache cross-region failover, Redis Active-Active partition recovery, or per-pod persisted L1 (SQLite/RocksDB) benefit during an outage.
- Cache Reserve behaviour when both origin and R2 are unavailable is undocumented.

---

## Key Question 8: Formal / structured approaches (bounded staleness, consistency-based SLAs, PBS, per-request freshness requirements)

### Takeaway
Pileus (SOSP 2013) is the canonical "consistency SLA" design — a ranked list of (consistency, latency) alternatives with utilities — and its ideas ship in Cosmos DB (five levels, per-request override, PBS metric, TLA+ specs) and Spanner (per-read staleness bounds). HTTP already defines per-request freshness directives (`max-stale`, `min-fresh`, `only-if-cached`) but browsers expose only coarse `fetch()` cache modes, and no evidence was found of application API servers honouring them.

### Cited Findings
- *Pileus — "Consistency-Based Service Level Agreements for Cloud Storage"* (Terry, Prabhakaran, Kotla, Balakrishnan, Aguilera, Abu-Libdeh; SOSP 2013): applications declare consistency and latency priorities as an SLA of "alternative choices with decreasing value to the application"; guarantees include monotonic reads, read-my-writes and bounded staleness; the system picks servers based on current conditions and "matches or exceeds the best static consistency choice and server selection scheme." — [Pileus SOSP'13 PDF](https://www.cs.yale.edu/homes/mahesh/papers/pileus-sosp2013.pdf); [MSR page](https://www.microsoft.com/en-us/research/publication/consistency-based-service-level-agreements-for-cloud-storage/); [Murat Demirbas summary](https://muratbuffalo.blogspot.com/2014/02/consistency-based-service-level.html)
- *Azure Cosmos DB (docs updated 2025-09):* five levels Strong / Bounded Staleness / Session / Consistent Prefix / Eventual with TLA+ specs; bounded staleness bounds lag by K versions or T time, whichever first; if a partition's lag exceeds the bound "writes for that partition are throttled until staleness is back within the configured upper bound" (backpressure on writers to preserve the read bound); staleness checks are cross-region only; bounded-staleness and strong reads cost 2x RUs (two-replica reads); the default level can be overridden per request (weaker only); session tokens act as a "minimum version barrier"; PBS metric exposed. — [Cosmos DB consistency levels](https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels)
- *Spanner:* per-read `strong` / exact-staleness / bounded-staleness; bounded staleness picks the freshest timestamp servable by the nearest replica without blocking; ≥10 s staleness recommended for benefit. — [Spanner timestamp bounds](https://docs.cloud.google.com/spanner/docs/timestamp-bounds)
- *Zanzibar zookies* = per-request lower bound on snapshot timestamp (see Q3). — [Zanzibar PDF](https://www.usenix.org/system/files/atc19-pang.pdf)
- *HTTP per-request freshness (RFC 9111 §5.2.1):* `max-stale[=s]` — client accepts a stale response (any age if no value); `min-fresh=s` — client wants a response still fresh for at least s seconds; `only-if-cached` — return a stored response or 504. — [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html)
- *How rarely exposed:* the `fetch()` `cache` option is "the only cache control it exposes, and it has no way to pass `max-stale` or `min-fresh` values"; `only-if-cached` requires `mode: "same-origin"` and Chrome throws on a miss rather than returning 504. — [MDN Request.cache](https://developer.mozilla.org/en-US/docs/Web/API/Request/cache)
- *stale-while-revalidate browser support:* Chrome 75 and Firefox 68; unsupporting browsers silently ignore it and use `max-age`. — [web.dev SWR](https://web.dev/articles/stale-while-revalidate)
- *PBS* (see Q6) quantifies t-visibility/k-staleness and is now a Cosmos DB portal metric. — [PBS VLDB 2012](https://vldb.org/pvldb/vol5/p776_peterbailis_vldb2012.pdf); [Cosmos DB](https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels)
- *Semantic/LLM caching risk budgets (FreshCache, 2026):* per-tier error budgets ε (answers 0.10, URL lists 0.20, page content 0.35) as the admission rule — a per-class staleness SLA (see Q9). — [arXiv 2607.04281](https://arxiv.org/abs/2607.04281)

### Inferences
- An app-level TTL fallback cache can adopt the Pileus/Cosmos model directly: callers pass `{max_age, min_fresh, only_if_cached, criticality}`; the cache returns the best entry meeting the bound or refreshes; a Pileus-style ranked SLA (`fresh ≤50 ms` > `≤30 s stale ≤10 ms` > `any stale`) resolves what to do under origin degradation without per-call-site logic.
- Cosmos DB's write-throttling to preserve a read-staleness bound is an inversion worth borrowing: when a cache cannot keep key-class staleness under bound (refresh budget exhausted), *shed or delay lower-criticality reads of that class* rather than silently serving older data.
- K-versions bounds (not just time) are expressible when the origin emits version numbers; "no more than K writes behind" is a stronger contract for counters/feeds than seconds.

### Gaps
- No measurement found of how many public APIs or reverse proxies honour `max-stale`/`min-fresh`; the claim that they are "rarely honored" is supported only indirectly (browser APIs don't expose them).
- No source found applying Pileus-style ranked SLAs to in-process application caches.

---

## Key Question 9: LLM / agent-era techniques (semantic caching with staleness) worth borrowing

### Takeaway
Semantic caches (GPTCache-style similarity match) initially ignored freshness; 2026 work (FreshCache) reframes cache reuse as *staleness-risk estimation under a per-tier error budget* with an exponential-decay-plus-MLP staleness model — a genuinely new framing (probabilistic age-based admission with graded tiers) that is transferable to ordinary TTL fallback caches.

### Cited Findings
- *FreshCache — "Risk-Constrained Freshness-Aware Semantic Caching for Open-Web Retrieval-Augmented LLMs"* (Mansoor, Ahmad, Yoon; arXiv 2607.04281, July 2026): three-tier cache (answers, URL lists, page content); before approving a hit it estimates P(stale) via a fitted exponential-decay model enhanced by a learned MLP and reuses only if P(stale) < per-tier ε (0.10 / 0.20 / 0.35); benchmark of 8,072 base queries (31,201 with paraphrases) across five freshness classes with ground truth from web snapshots at 1 h/12 h/24 h/7 d. Results at 24 h: FreshCache_MLP 97% search savings at 0.1% stale error vs SemanticTTL 72%/14.9%, vCache 47%/7.2%, SCALM 96%/5.2%; temporal risk gate alone cuts stale error 11.6 points vs similarity-only. Caveats: stale-error metrics differ across rows; LLM-judge found only 34.3% of 396 content changes affected answer correctness; MLP overhead not discussed. — [arXiv 2607.04281](https://arxiv.org/abs/2607.04281)
- *Practitioner guidance:* TTL and tag invalidation "assume a clean line between valid and stale" that AI caches lack; recommend bounded staleness windows and content-hash keys; pair semantic caching with event-driven invalidation on document updates. **[weak sources: blogs]** — [tianpan.co](https://tianpan.co/blog/2026/04/20/cache-invalidation-ai-semantic-rag); [xslyl.com](https://xslyl.com/en/posts/agent-knowledge-freshness.html)
- *temporal-cache-llm (PyPI):* classifies queries into staleness classes and assigns per-class TTLs, with optional LLM-based drift check. **[small OSS project]** — [PyPI](https://pypi.org/project/temporal-cache-llm/)

### Inferences
- The FreshCache pattern — model P(changed | age, key class) and admit a stale read only if it is under a class-specific error budget — generalises to classic caches as a *probabilistic soft TTL*: instead of a fixed soft TTL per key, serve-without-refresh while P(stale) < ε and refresh (or hedge) once it crosses, with ε set per criticality (Q4) or per Pileus-style SLA (Q8).
- Its tiering (answers stricter than raw pages) mirrors "derived vs. source data" in app caches: derived aggregates should carry tighter ε than the inputs they summarise.

### Gaps
- Only one peer-track preprint found; no production deployment reports of staleness-risk-gated semantic caches.
- GPTCache's own staleness features were not documented in retrieved sources.

---

## Cross-cutting catalogue of candidate "new" improvements (synthesised from the above, with the sources that motivate each)

1. **Health-graded grace window** — extend Varnish's binary healthy/sick grace switch to a continuous function of the adaptive-concurrency gradient (Envoy/Netflix): grace = base × f(gradient). Motivation: [Varnish](https://raw.githubusercontent.com/varnishcache/varnish-cache/master/doc/sphinx/users-guide/vcl-grace.rst), [Envoy](https://www.envoyproxy.io/docs/envoy/latest/configuration/http/http_filters/adaptive_concurrency_filter). *Gap: no existing system does this.*
2. **Refresh-as-SHEDDABLE traffic with a partitioned concurrency budget and 10% retry budget** — [SRE book](https://sre.google/sre-book/handling-overload/), [Netflix concurrency-limits](https://github.com/Netflix/concurrency-limits).
3. **Change-rate-adaptive soft TTL with global load clamp** (Readyset ADAPTIVE semantics: 10–100% interval clamp, capped extra load) — [Readyset](https://readyset.io/blog/adaptive-cache).
4. **Validator-driven refresh that extends TTL and resets Age on 304** — [Fastly](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale), [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html).
5. **Zookie-style per-request freshness tokens with quantized snapshot keys and an adaptively tuned default staleness** — [Zanzibar](https://www.usenix.org/system/files/atc19-pang.pdf).
6. **Lease-token refresh writes** so an invalidation between stale-read and refresh-complete wins — [Scaling Memcache](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf).
7. **Probabilistic staleness-risk admission (P(stale) < ε per class)** replacing fixed soft TTL — [FreshCache](https://arxiv.org/abs/2607.04281); combine with XFetch's recompute-time term — [VLDB 2015](https://mail.vldb.org/pvldb/volumes/8/paper/Optimal%20Probabilistic%20Cache%20Stampede%20Prevention).
8. **Time-triggered stale (answer with stale at a latency deadline, keep refreshing) and per-origin failure-recheck floor** — [RFC 8767](https://www.rfc-editor.org/rfc/rfc8767.html).
9. **Gutter-style warm standby with fast-expiring entries, no invalidation path** — [Scaling Memcache](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf).
10. **Soft-purge default; hard purge reserved** (purge-all defeats stale-if-error) — [Fastly](https://www.fastly.com/documentation/guides/full-site-delivery/performance/serving-stale-content/).
11. **Measured PBS-style staleness distributions as a first-class metric and SLO** — [Cosmos DB](https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels), [PBS](https://vldb.org/pvldb/vol5/p776_peterbailis_vldb2012.pdf).
12. **Write/read throttling to protect a staleness bound when refresh budget is exhausted** (Cosmos DB throttles writes when lag exceeds K/T) — [Cosmos DB](https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels).
13. **Response freshness envelope `{age, last_validated_at, reason}`** to replace the obsoleted `Warning: 110` and enable UI banners — [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html), [Cloudflare Always Online](https://developers.cloudflare.com/cache/how-to/always-online/).
14. **Durable fallback must fail open to the next tier** (Cache Reserve → origin during R2 incidents) — [Cloudflare Feb 2025](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/).

### Overall gaps (not found anywhere in this research)
- A system tying background-refresh admission to an SLO error budget.
- A published refresh scheduler prioritising by hotness × time-to-expiry.
- "Delta consistency" or entropy-based refresh scheduling as named techniques.
- Measurements of `max-stale` / `min-fresh` support in application API servers or reverse proxies.
- Incident-level quantitative evidence for EVCache, Redis Active-Active, or per-pod persisted L1 caches.
- Cloudflare cache tags / Workers KV and Envoy xDS internals (not researched due to budget).
