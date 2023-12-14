# Fallback Caches Mask Outages, Then Collapse

TTL fallback caching (soft TTL plus hard TTL, stale-while-revalidate, stale-if-error, single-flight, jitter, XFetch, circuit breakers) fails in five predictable places: at **recovery** rather than at outage, when it **serves wrong data that looks valid**, where **protocol and CDN semantics diverge** under the same header, where **stacked layers compound staleness and invalidation races never fully close**, and at the **expiry cliff** that observability hides until it arrives. The two best primary postmortems in the research, Facebook's 2.5-hour outage in 2010 and Slack's incident on 22 Feb 2022, are both recovery stampedes in which a cache that "worked" became the outage ([Facebook](https://engineering.fb.com/2010/09/23/uncategorized/more-details-on-today-s-outage/), [Slack](https://slack.engineering/slacks-incident-on-2-22-22/)). No source found a named public postmortem of a stale window expiring mid-outage, so the cliff is a documented mechanism rather than a documented incident. Part 2 proposes seven improvements beyond the standard stack, ranked by value-to-effort: (1) a cliff-runway forecast, (2) probation promotion for suspicious refreshes, (3) freshness-floor tokens for recent writers, (4) health-graded grace with a latency-deadline stale answer, (5) a budgeted refresh lane with a recovery ramp and value-density ordering, (6) an end-to-end staleness budget with origin-attested validation time, and (7) epoch-fenced refresh leases. All seven are compositions of published pieces; for most, the notes found no published system that combines them, which is stated per item rather than claimed as invention.

**Evidence convention.** `[D]` marks a claim documented in the cited source. `[I]` marks inference by the researchers or by me from documented facts. Sources the notes flag as weak or secondary are marked `(secondary)` and collected in the sources section.

---

# Part 1. Shortcomings and edge cases

## Recovery, not outage, is where fallback caches fail

The first-order shortcoming is architectural: a cache that carries load the origin cannot absorb is a hard dependency, whatever its TTL settings say. Google SRE distinguishes a latency cache from a *capacity cache* whose absence leaves the service unable to sustain its load, and warns that caches "wind up being hard dependencies" ([Google SRE](https://sre.google/sre-book/addressing-cascading-failures/)) `[D]`. The arithmetic is brutal: a hit-rate fall from 99.9% to 90% multiplies origin load roughly 100x `[I]`, an observation echoed by a secondary 10M-QPS write-up ([besthub](https://www.besthub.dev/articles/cache-rebuild-evolution-at-10m-qps-from-cold-start-to-hot-standby-7370f576a98a)) `(secondary)`.

Both primary postmortems show the same loop. In Facebook's September 2010 outage a config-verification system deleted keys it judged invalid; the persistent store itself held the bad value, so every client queried the database cluster at hundreds of thousands of queries per second; a failed query was treated as another invalid value, so the key was deleted again; fixing the root value did not stop the loop, and recovery required cutting *all* traffic to the database and re-admitting users slowly ([Facebook](https://engineering.fb.com/2010/09/23/uncategorized/more-details-on-today-s-outage/)) `[D]`. In Slack's 2022 incident a 25% fleet step of cache nodes was replaced by empty spares, a missing cache entry forced a scatter query to every Vitess shard, load grew "superlinearly" with miss percentage, timeouts prevented the cache from refilling, and client retries with backoff and jitter "still contributed to the load." Recovery needed a boot-request throttle, and the first raise of that throttle was too large and re-overloaded the database; only small increments worked ([Slack](https://slack.engineering/slacks-incident-on-2-22-22/)) `[D]`. Jitter randomizes arrival time but not total demand, so above capacity it only smooths the surge `[I]`; AWS's own analysis agrees that jitter leaves the N-squared shape of contention work intact while reducing it at moderate contention ([AWS Architecture Blog](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/)) `[D]`.

Each element of the standard stack has a documented or derivable weakness at precisely this moment:

| Component | Documented behavior | Edge case it leaves open | Status |
|---|---|---|---|
| XFetch early refresh | Exp(1) gap gives expected stampede about 2.4 with early gap about ln n; uniform early expiry needs about sqrt(n)/2 time units early to cut a stampede to sqrt(n) ([VLDB 2015](https://www.vldb.org/pvldb/vol8/p886-vattani.pdf)) | Theory covers one hot key with high read rate n and treats recompute time as a known constant; pseudocode has no failure path, so a failing origin is retried by every reader as the probability approaches 1 | Theory `[D]`; failure and cold-key behavior `[I]` |
| XFetch on cold keys | Benefit scales with reads inside the early window | A key read every 30 s with a 100 ms recompute never benefits; first post-expiry reader takes a full miss | `[I]` |
| Caffeine `refreshAfterWrite` | Refresh starts only when an eligible entry is queried; a failed reload is logged and the old value kept ([Caffeine](https://github.com/ben-manes/caffeine/wiki/Refresh)) | Rarely read keys are never pre-refreshed; a swallowed exception means silent aging to hard expiry | `[D]` |
| Go singleflight | Duplicates receive the leader's value and error; no retry ([source](https://raw.githubusercontent.com/golang/sync/master/singleflight/singleflight.go)) | One transient error fans out to all waiters and nothing is stored, so the next request stampedes | Fan-out `[D]`; stampede `[I]` |
| Leader context coupling | Go's resolver deliberately detaches lookup from caller cancellation ([net/lookup.go](https://raw.githubusercontent.com/golang/go/master/src/net/lookup.go)); aws-sdk-go-v2 #3574 shows the failure: 1000 PutObject calls produced 169 CreateSession calls, 168 cancelled, 1 session ever issued; a non-shared coalescer turned 100 cold requests into 100 calls ([issue](https://github.com/aws/aws-sdk-go-v2/issues/3574)) | Any refresh bound to a short-deadline caller's context is starved | `[D]`, open issue, maintainer confirmation not seen |
| nginx `proxy_cache_lock` | `lock_timeout` 5 s: on expiry the waiter goes to origin and the response is not cached; `lock_age` 5 s admits one more request ([nginx](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)) | Waiters release together after 5 s; an origin consistently slower than 5 s never fills the cache | Settings `[D]`; herd and never-fills `[I]` |
| Redis lock coalescing | TTL is both auto-release time and work window; failover can yield two holders ([Redis](https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/)); a paused holder outlives its lease ([Kleppmann](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html)) | No lock TTL is right: below p99 recompute yields duplicate refreshers on the slowest, costliest recomputes; far above it blocks refresh after a holder crash | `[D]`/`[I]` |
| Circuit breaker | resilience4j defaults: 10 half-open probes, 60 s open wait, 50% failure threshold, slow calls do not trip (100%), lazy transition ([resilience4j](https://resilience4j.readme.io/docs/circuitbreaker)); AWS calls breakers "modal behavior that is hard to test and can slow recovery" ([AWS](https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter)) | Half-open is a probe count, not a load ramp; breakers sharing a wait time close together across the fleet | Defaults `[D]`; synchronized close `[I]` |
| Layered retries | Four layers of three retries give 64 attempts at the database ([SRE](https://sre.google/sre-book/addressing-cascading-failures/)); a five-deep stack gives 243x ([AWS](https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter)) | A refresh path that retries inside a request path that retries | `[D]` |

Fleet size multiplies all of this. AWS documents that local caches produce "downstream load that grows with fleet size" and that new servers with empty caches flood dependencies during deploys or fleet flushes ([AWS](https://builder.aws.com/content/3K9TeXp6strMiJ4vhakpRD7BQWO/caching-challenges-and-strategies)) `[D]`. With perfect in-process coalescing, 1,000 instances still produce up to 1,000 concurrent origin requests for one hot key, and XFetch's per-key analysis does not decorrelate instances whose copies were loaded together `[I]`. Warming concentrates the problem: a warmed set gets near-identical write times, the most synchronized expiry cohort possible, and a secondary guide warns that warming can itself be a herd `[I]`. Facebook's mitigation is a server-side lease that returns a token once per 10 seconds per key, which cut peak database query rate on herd-prone keys from 17K/s to 1.3K/s over a week ([NSDI '13](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf)) `[D]`.

One gap deserves flagging because it shapes Part 2: the notes found **no published algorithm for choosing which stale or expired keys to refresh first after recovery**. Lazy read-driven refresh orders keys roughly by hotness, which is the right direction for hit rate but sends the heaviest recomputes first and all at once `[I]`.

## Stale serving happily serves wrong data

Stale-if-error guards against errors the cache recognizes. It has no defense against a degraded origin that answers successfully. Cloudflare triggers stale-if-error only on 500, 502, 503 and 504, treats 404 as a normal response that *replaces* the stale object, and offers no way to change the status list ([Cloudflare](https://developers.cloudflare.com/cache/concepts/cache-control/)) `[D]`. In Fastly Compute a 5xx "counts as a successful fetch" and a cacheable one replaces the stale object unless an after-send hook converts it to an error ([Fastly](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale/)) `[D]`. Varnish's own guide recommends refusing cache insertion on a backend 5xx so an error never overwrites a graced object ([Varnish](https://www.varnish.org/docs/users-guide/vcl-grace/)) `[D]`, and a Varnish operator guide describes the failure when it is not done: a background 5xx overwrites the graced object and is served for its own TTL, commonly 120 s ([Netdata](https://www.netdata.cloud/guides/varnish/varnish-grace-masking-backend-failure/)) `(secondary)`. The consequence for a half-up origin, such as a pod routing to a misconfigured backend and returning 404, is that Cloudflare's stale-if-error is defeated by documented behavior `[I]`. Application caches fare no better: PostHog's 2024 flag outage left some users with empty flag responses and others with crashes from long timeouts ([PostHog](https://github.com/PostHog/post-mortems/blob/main/investigations/2024-02-28-decide%20is%20down.md)) `[D]`, and one developer reports a Next.js `unstable_cache` storing a failed read for an hour past a 20-minute outage ([DEV](https://dev.to/kyisaiah47/unstablecache-stored-my-outage-for-a-full-hour-3njm)) `(secondary, anecdotal)`. The notes found **no public postmortem of a zeroed price or empty catalog cached for a full stale window**; the failure is plausible and widely discussed, not well documented.

Negative caching has a mature theory in DNS and none in HTTP. RFC 2308 bounds negative TTLs to the SOA minimum, calls one to three hours sensible and more than a day "problematic," and caps SERVFAIL caching at five minutes ([RFC 2308](https://www.rfc-editor.org/rfc/rfc2308.html)) `[D]`. RFC 9111 allows storing 404s with no cap ([RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html)), Cloudflare caches 404/410 for 3 minutes with no origin headers ([Cloudflare](https://developers.cloudflare.com/cache/how-to/configure-cache-status-code/)), and the create-after-read trap is documented: Sonatype's Central CDN served cached 404s when a post-publish purge failed and was never retried ([Sonatype](https://central.sonatype.org/news/20140204_cache-purge/)), and an npm proxy held negative results for 24 hours ([npm/cli#292](https://github.com/npm/cli/issues/292)) `[D]`. Workers KV adds a create-then-404 window of up to 60 s because it caches negative lookups ([Cloudflare KV](https://developers.cloudflare.com/kv/concepts/how-kv-works/)) `[D]`.

Security data is where "stale but plausible" turns dangerous, and the failure runs in both directions. Stale *allow* data fails open; stale *verification material* fails closed.

| Data | Published window | Source |
|---|---|---|
| kube-apiserver token webhook cache | 2 min default | [kube-apiserver](https://kubernetes.io/docs/reference/command-line-tools-reference/kube-apiserver/) `[D]` |
| kube-apiserver authorized / unauthorized | 5 min / 30 s defaults | same `[D]` |
| OpenShift token after logout | "a few seconds up to two minutes", by design | [Red Hat](https://access.redhat.com/node/7129091) `[D]` |
| AWS IAM change visibility | No numeric bound; cached data "might not be visible until the previously cached data times out" | [AWS IAM](https://docs.aws.amazon.com/IAM/latest/UserGuide/troubleshoot_general.html) `[D]` |
| Logto JWKS rotation, Jan 2026 | ~60 min of token validation failures from a stale cached JWKS | [Logto](https://blog.logto.io/postmortem-jwks-cache) `[D]` |
| JWKS consumer with 24 h TTL | Broke ~4 min after rotation without key overlap | [DEV](https://dev.to/bluehills/we-rotated-our-jwks-without-overlap-here-is-the-4-minute-window-that-broke-prod-11i3) `(secondary)` |

A single grace window cannot serve both failure directions, and any stale-if-error grace applied to authorization data extends the fail-open window by its full length `[I]`. Vendor guidance for the fail-closed side is content-triggered, not time-triggered: refetch once on an unknown `kid`, rate-limited ([Auth0](https://auth0.com/docs/secure/tokens/json-web-tokens/json-web-key-sets)) `[D]`.

Compliance exposure is dominated by keying mistakes, not age, but stale serving amplifies them. Steam's Christmas 2015 caching configuration showed roughly 34,000 users other people's account pages for about 90 minutes ([Valve](https://store.steampowered.com/news/19852)) `[D]`, and PortSwigger's 2024 research shows delimiter and normalization discrepancies letting attackers cache authenticated responses under static-looking URLs ([PortSwigger](https://portswigger.net/research/gotta-cache-em-all)) `[D]`. Erasure creates a direct conflict with the standard mark-stale invalidation: Fastly recommends soft purges because a hard purge destroys the fallback copy ([Fastly](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale/)), while the ICO expects erasure "without undue delay and at the latest within one month" ([ICO](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/individual-rights/right-to-erasure/)). A soft purge deliberately keeps the deleted record, so erasure must take a hard-purge or versioning path `[I]`. The notes found no ICO or CNIL text mentioning CDN caches explicitly; the application to caches is by analogy.

## The same header means six different things at six CDNs

RFC 5861 is Informational, defines "error" as "any situation that would result in a 500, 502, 503, or 504," never defines the phrase "absent other information," and never mentions `must-revalidate`, `Vary` or shared versus private caches ([RFC 5861](https://www.rfc-editor.org/rfc/rfc5861.html)) `[D]`. RFC 9111 then states that `s-maxage` "incorporates the semantics of proxy-revalidate," which read literally forbids serving stale under `s-maxage=60, stale-while-revalidate=30` ([RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html)) `[D]`. Vendors split on this reading, so the common `s-maxage` plus SWR combination is a portability trap `[I]`.

| Platform | Error trigger for stale-if-error | Notable limits and traps | Source |
|---|---|---|---|
| Cloudflare | 500/502/503/504 only; 404 is not an error | `s-maxage` disables SWR; both directives ignored with Always Online and unsupported in the Workers Cache API; no maximum documented | [Cloudflare](https://developers.cloudflare.com/cache/concepts/cache-control/) |
| Fastly | Sick backend automatically; 5xx needs explicit `return(deliver_stale)` | SWR and SIE start together at expiry; if SWR >= SIE, SIE never applies; SIE is blocking; eviction can remove objects before their windows | [Fastly](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale/) |
| CloudFront | Unreachable or 5xx (500 to 600) | Stale served for min(directive, distribution Maximum TTL); Minimum TTL above 0 caches `no-store` objects and serves them on failure unless `stale-if-error=0` | [AWS](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Expiration.html) |
| Akamai | Unreachable or 5xx | Serving stale resets the TTL timer; stale not served when `s-maxage` is present; header-level SWR/SIE support not confirmed | [Akamai](https://techdocs.akamai.com/property-mgr/docs/caching-2) |
| Vercel | Supports `stale-if-error` | 1-year maximum; cache times "best-effort and not guaranteed"; strips `s-maxage` and SWR from browser-bound headers without `CDN-Cache-Control` | [Vercel](https://vercel.com/docs/caching/cdn-cache) |
| nginx | Configurable list incl. timeouts, optionally 403/404/429 | Directive parameters outrank `stale-while-revalidate` and `stale-if-error` headers; `inactive` default 10 m removes cold entries regardless of freshness | [nginx](https://nginx.org/en/docs/http/ngx_http_proxy_module.html) |
| Varnish | Grace is not error-triggered; health-gated via `std.healthy` | Defaults: TTL 120 s, grace 10 s, keep 0 s; a grace extension in an incident reaches only objects fetched afterward | [Varnish](https://www.varnish.org/docs/tutorials/object-lifetimes/), [Netdata](https://www.netdata.cloud/guides/varnish/varnish-grace-masking-backend-failure/) `(secondary)` |

Precedence surprises are the recurring incident class. A Squid 5.7 bug (Feb 2024) had a default `refresh_pattern max-stale=0` override an origin's `stale-if-error=31536000`, returning 502 during an outage when stale 200s were expected ([squid-users](https://ml-archives.squid-cache.org/squid-users/2024-February/026444.html)) `[D]`; CloudFront's Minimum TTL silently caches `no-store` content ([AWS](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Expiration.html)) `[D]`; the Fastly SWR >= SIE rule means a "stale-while-revalidate=86400, stale-if-error=3600" setup silently disables error fallback `[I]`. Eviction is the universal unstated bound: Fastly, CloudFront and Vercel all say stale objects can be evicted early, so a "7-day grace" is a probability, not a guarantee `[D]`/`[I]`. Browsers do not help: Chrome 75 and Firefox 68 honor SWR ([web.dev](https://web.dev/articles/stale-while-revalidate)), the Chromium implementation targeted subresources rather than the main document ([blink-dev](https://groups.google.com/a/chromium.org/g/blink-dev/c/rspPrQHfFkI/m/c5j3xJQRDAAJ)), and no browser implements stale-if-error in the research, so SIE protects only CDN and proxy tiers `[I]`. Safari status and Akamai header-level behavior went unverified.

Application frameworks add a third clock. Next.js `cacheLife` separates `stale` (client router time, minimum 30 s enforced), `revalidate` and `expire`, and a nested `use cache` without an explicit lifetime silently inherits the shortest inner one ([Next.js](https://nextjs.org/docs/app/api-reference/functions/cacheLife)) `[D]`; developers conflating the router clock with HTTP SWR is a likely confusion `[I]`. Next.js ISR keeps serving the last good page when regeneration throws, but with multiple instances each runs an independent clock and an independent origin refresh ([Next.js ISR](https://nextjs.org/docs/app/guides/incremental-static-regeneration)) `[D]`/`[I]`. Rails' `race_condition_ttl` only bumps expiry by a fixed amount and a failed first regenerator is retried after the extended window ([Rails](https://api.rubyonrails.org/classes/ActiveSupport/Cache/Store.html)) `[D]`.

## Layers compound staleness and invalidation races never fully close

`Age` is the only standard cross-tier clock, and it shrinks only the *fresh* window. Fastly documents that `Age` "does not affect the initial values of `stale-while-revalidate` or `stale-if-error` TTLs": with `max-age=60, stale-while-revalidate=300` and `Age: 90`, fresh TTL is 0 but the SWR window is still 300 s ([Fastly](https://fastly.com/documentation/guides/concepts/edge-state/cache/cache-freshness)) `[D]`. In a chain of origin, L2, CDN shield and CDN edge, worst-case age is therefore max-age plus every tier's grace, and application caches typically neither emit nor honor `Age` `[I]`. Age also measures time since last *validation*, not since the content changed: a 304 resets it ([Fastly](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale/)), and Akamai resets the TTL timer when serving stale ([Akamai](https://techdocs.akamai.com/property-mgr/docs/caching-2)) `[D]`. Fastly lists the shield failure modes explicitly: after a soft purge a shield serves stale while revalidating and the edge "may cache that stale copy with a fresh TTL," edge TTL code can override the shield's `Age`, and a shield answering a conditional GET with 304 lets the edge extend a stale object's life; its mitigation is `req.max_stale_while_revalidate = 0s` on edge POPs for shield-originated responses ([Fastly](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale)) `[D]`. Marfeel's docs describe the same problem and a custom signal so inner tiers refresh from origin instead of answering stale-on-stale ([Marfeel](https://www.marfeel.com/docs/touch/caching/cache-headers.html)) `(secondary)`. No source documents a "total age budget" primitive `[D, as absence]`.

Invalidation races are the other structural weakness. The canonical sequence, per Meta: a cache fills x from the database, x is then mutated to 43, the invalidation lands first, and the stale fill of 42 overwrites it, leaving 43 in the database and 42 in the cache indefinitely. Versioning does not fully close it: "if x=43 @version=2 is evicted before x=42 arrives, the cache loses knowledge of the newer version" ([Meta](https://engineering.fb.com/2022/06/08/core-infra/cache-made-consistent/)) `[D]`. Meta's remedy is observability: Polaris reports that 99.99999999% of TAO cache writes are consistent within five minutes, and consistency tracing found a bug in under 30 minutes that previously took weeks ([Meta](https://engineering.fb.com/2022/06/08/core-infra/cache-made-consistent/)) `[D]`. TAO admits a residual race in replica regions where "a client may observe a value go back in time" ([TAO](https://www.usenix.org/system/files/conference/atc13/atc13-bronson.pdf)) `[D]`. Uber's CacheFront fixes the fill race with a Redis Lua script that writes only rows with a newer MySQL timestamp, keeps a 5-minute TTL as a safety net, and measures 99.99% consistency by shadow reads ([Uber](https://www.uber.com/blog/how-uber-serves-over-40-million-reads-per-second-using-an-integrated-cache/)) `[D]`. Facebook's cross-region delete reliability is three nines within a second and four nines within 10 minutes ([NSDI '13](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf)) `[D]`, a usable prior for the tail of any CDC-driven invalidation `[I]`. Leases and version fencing protect one cache; a downstream L1 or CDN that already copied the stale value needs its own fencing or the same pipeline `[I]`. The weak "delayed double delete" pattern has only secondary sourcing ([besthub](https://www.besthub.dev/articles/why-delayed-double-delete-fails-a-hierarchical-java-design-for-mysql-redis-consistency-6d0f479f0168)) `(secondary)`.

Tag-based invalidation hits documented size and rate ceilings, and several fail silently:

| System | Limit | Failure behavior | Source |
|---|---|---|---|
| Fastly surrogate keys | 1 KB per token, 16 KB per header | The token being parsed and all following tokens are ignored (silent truncation); surrogate-key purges are not logged | [Fastly](https://www.fastly.com/documentation/guides/full-site-delivery/purging/working-with-surrogate-keys/) |
| Cloudflare Cache-Tag | 16 KB header (about 1,000 tags); 1,024 chars per tag in API calls; 100 tags per dashboard purge | Workers `cache.match()` drops `Cache-Tag`, so a re-stored response is untagged and un-purgeable by tag | [Cloudflare](https://developers.cloudflare.com/cache/how-to/purge-cache/purge-by-tags/), [Workers](https://developers.cloudflare.com/workers/runtime-apis/cache/) |
| Cloudflare purge rate | Free 5 req/min up to Enterprise 50 req/s, 100 keys per request; pipeline under 150 ms, P50 about 250 ms for single-file purge | No P99 published; ordering and purge-versus-fill races not addressed | [Cloudflare blog](https://blog.cloudflare.com/instant-purge-for-all/) |
| Next.js tags | 256 chars | A longer tag is never assigned, so revalidating it does nothing | [Next.js](https://nextjs.org/docs/app/api-reference/functions/revalidateTag) |
| Vercel Data Cache | 128 tags/item, 2 MB item; revalidation 50/s Hobby, 200/s Pro, 500/s Enterprise per 30 s average | Excess returns 429 and the cache is left unchanged; Hobby/Pro share one cache per team | [Vercel](https://vercel.com/docs/data-cache) |

All figures `[D]`; the conclusion that high-cardinality tagging fails open and should be enforced at emit time is `[I]`. Mark-stale also needs a stale copy to exist, so it gives no cover for cold or evicted keys `[I]`. When the invalidation pipeline itself is down, Facebook's documented behavior is buffering and replay with "an increased probability of reading stale data" ([NSDI '13](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf)) `[D]`; only a soft TTL bounds that exposure.

Read-your-writes is the user-visible edge case. TAO gives read-after-write within one tier but admits failover between tiers can violate it ([TAO](https://www.usenix.org/system/files/conference/atc13/atc13-bronson.pdf)); Facebook replaced write-through with client-carried FlightTracker metadata for scale ([OSDI 2020](https://www.usenix.org/conference/osdi20/presentation/shi)); Uber exposes an explicit post-write invalidation API ([Uber](https://www.uber.com/blog/how-uber-serves-over-40-million-reads-per-second-using-an-integrated-cache/)) `[D]`. Fastly's stale serving is user-agnostic and can only be disabled per request with `req.hash_always_miss` or `req.set_pass(true)` ([Fastly](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale/)) `[D]`. During an origin outage, a user who just wrote sees the pre-write value because **no surveyed CDN makes stale-if-error aware of the requester's recent writes**; the notes found this to be application-level practice only `[D, as absence]`.

Versioned keys relocate the problem to the version pointer. Cloudflare KV changes "may take up to 60 seconds or more" to become visible elsewhere, and Kinsta's version-pointer-in-KV design suffered from propagation delay before moving the version into the Cache API key ([KV](https://developers.cloudflare.com/kv/concepts/how-kv-works/), [Cloudflare blog](https://blog.cloudflare.com/how-kinsta-used-workers-and-workers-kv-to-improve-cache-hit-rates/)) `(secondary summary)`. The pointer's own cache TTL becomes the staleness floor, and an unavailable pointer forces either pinning to the last version or failing, structurally identical to stale-if-error `[I]`. Schema-versioned keys carry a deploy-time cost: a rolling deploy after a field rename produced deserialization errors in both directions, and the fix doubled entries for a TTL period (memory 45% to 52%) with first-access misses ([DEV](https://dev.to/orr_benyamini_3946b4089a4/version-your-cache-keys-or-your-rolling-deployments-will-break-3m75)) `(secondary, single-team)`. Outage cover is therefore zero right after a deploy, because the new namespace is empty `[I]`, and the set of formats a tolerant reader must accept equals everything deployed within max-age plus grace `[I]`. Next.js 16 `use cache: remote` entries are build-scoped, the same trade at platform level ([Vercel](https://vercel.com/docs/data-cache)) `[D]`.

## Clocks, the expiry cliff and masked failures

Time bugs are mundane and documented. Redis stores absolute Unix-millisecond expiry, so a clock step or a moved RDB file can expire keys at once ([Redis](https://redis.io/docs/latest/commands/expire/)); memcached treats relative TTLs above 30 days as absolute Unix times, so `2678400` becomes a 1970 timestamp and expires immediately, which bit TYPO3 and Django ([memcached protocol](https://github.com/memcached/memcached/blob/master/doc/protocol.txt)); Cloudflare's 2017 leap-second RRDNS panic came from a negative duration fed to `rand.Int63n()` ([Cloudflare](https://blog.cloudflare.com/how-and-why-the-leap-second-affected-cloudflare-dns/)); and Go's monotonic clock pauses during sleep ([golang/go#66870](https://github.com/golang/go/issues/66870)) `[D]`. The standard design uses two clocks, an app-side `freshUntil` and a Redis-side `EXPIRE`: an ahead app clock causes extra origin load, a behind clock serves past the soft TTL, and a Redis clock jump deletes the hard-TTL fallback with nothing else changed `[I]`. Any "last known good for 90 days" implemented as a relative TTL on memcached silently becomes "expire immediately" `[I]`. The notes found no postmortem attributing a cache-expiry incident to NTP skew.

The expiry cliff is the least-documented edge case. Fastly says content past its stale window "can no longer be served to clients or used as a fallback" ([Fastly](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale/)) `[D]`, and a Varnish operator guide reports hit rate falling from about 97% to near zero within minutes once grace expires on popular objects ([Netdata](https://www.netdata.cloud/guides/varnish/varnish-grace-masking-backend-failure/)) `(secondary)`. Cover can work: HashiCorp credited `stale-if-error` and `stale-while-revalidate` for surviving the 2017 S3 outage ([Fastly blog](https://www.fastly.com/blog/hashicorp-on-recovering-from-failures)) `[D]`. But **no source describes users' experience when a window expired mid-incident**, so a 1-hour grace in a 3-hour outage is an assumed rather than documented failure.

Observability is the reason the cliff arrives unannounced. Grace hits count as cache hits in Varnish, so hit ratio, 503 rate and latency look healthy while the origin is down ([Netdata](https://www.netdata.cloud/guides/varnish/varnish-grace-masking-backend-failure/)) `(secondary)`; CoreDNS's NOERROR ratio stays healthy while the upstream is down and only `coredns_cache_served_stale_total` reveals it ([Netdata CoreDNS](https://www.netdata.cloud/guides/coredns/coredns-serve-stale-masking-failures/)) `(secondary)`; AWS MediaTailor tells customers to alarm on a stale-manifest metric ([AWS](https://docs.aws.amazon.com/mediatailor/latest/ug/stale-manifest-diagnose.html)) `[D]`; Fastly keeps retrying a failed SWR revalidation until the window ends, so the edge sees hits during a sustained origin failure ([Fastly](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale/)) `[D]`. Error budgets computed only from user-facing SLIs never burn during a masked outage `[I]`. The fallback path also rots: Google SRE notes "the code path you never use is the code path that (often) doesn't work" and advises a quick off switch ([SRE](https://sre.google/sre-book/addressing-cascading-failures/)) `[D]`, while an incident-mode flag stored behind the failing flag service cannot be flipped (PostHog 2024) `[I]`. Logto's postmortem lists "production-like caching in integration tests" as a fix because tests had not covered the cache layer ([Logto](https://blog.logto.io/postmortem-jwks-cache)) `[D]`.

---

# Part 2. Seven improvements beyond the standard setup

**Baseline.** "Standard" here means: soft and hard TTL stored in the value, SWR and SIE, single-flight, TTL jitter, XFetch early refresh, a circuit breaker, validate-before-write, mark-stale invalidation, versioned keys, `Age` or `writtenAt` pass-through, pre-warming, and stale-share and served-age metrics. Nothing below repeats those. Every proposal is a composition or adaptation of published pieces; none is presented as an invention. Parameters are starting points, not tuned values. Where the notes found no published system that does the same thing, that is stated; absence in the notes is not proof of absence in the world.

## Ranking by value-to-effort

| Rank | Improvement | Gap it targets (Part 1) | Effort | Value | Novelty status |
|---|---|---|---|---|---|
| 1 | Cliff-runway forecast and pre-cliff actions | Expiry cliff, masked outages | Low | High | Derived metric from known parts; no source defines it |
| 2 | Probation promotion for suspicious refreshes | Degraded 200 / 404 overwrite | Low to medium | High | Adapts Envoy NACK; notes found no cache doing it |
| 3 | Freshness-floor tokens for recent writers | SIE ignores read-your-writes | Medium | High for write-heavy UX | Composition of zookies, session tokens, per-request bypass |
| 4 | Health-graded grace plus latency-deadline stale | Binary grace, slow-200 origin, cliff | Medium | High | Notes found only binary health gating |
| 5 | Budgeted refresh lane, recovery ramp, value-density order | Breaker half-open, recovery stampede, cold keys | Medium to high | High at scale | No published refresh-order scheduler found |
| 6 | End-to-end staleness budget with origin-attested time | Additive grace, 304 laundering | Medium to high | Medium (multi-tier only) | No primitive documented |
| 7 | Epoch-fenced refresh leases | Lock-TTL guess, fleet multiplication, stale sets | High | Medium to high at large fleets | Closest to existing practice (Facebook leases) |

Effort estimates are mine `[I]`. The ranking favors changes that reuse data the cache already holds (rank 1), guard the most consequential documented failure (rank 2), and defer the ones needing multi-tier or L2 protocol changes (ranks 6 and 7).

## 1. Cliff-runway forecast: know when users will start feeling the outage

**Problem.** Stale-share and served-age metrics say you are masking an outage, not when cover ends. Grace hits look like hits ([Netdata](https://www.netdata.cloud/guides/varnish/varnish-grace-masking-backend-failure/)), hit rate can fall from about 97% to near zero within minutes once grace expires on popular objects (secondary), content past its window cannot be used as a fallback ([Fastly](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale/)), and a hit-rate drop to 90% means roughly 100x origin load `[I]`. Nobody in the notes publishes a forward-looking measure.

**How it works.** Every entry already carries its hard expiry. Maintain, per criticality class, a histogram of hard-expiry buckets (1-minute width, indexed like Segcache's TTL buckets, [Segcache](https://www.usenix.net/system/files/nsdi21-yang.pdf)) weighted by an EWMA of each key's request rate and its single-flight-bounded origin cost. On each tick, project the origin load that would arrive if the outage lasted another T minutes, and compare it with origin headroom.

```
on write/refresh(k, class c, hardExpiry):
    b = floor(hardExpiry / 60s)
    bucket[c][b].load += min(rate_ewma[k], 1/delta[k])   # req/s origin would see once k expires, coalesced
    bucket[c][b].keys += 1

every 10s:
    for T in (5m, 15m, 30m, 60m, 120m):
        projected[T] = sum(bucket[*][b].load for b where bucketEnd(b) <= now + T)
        coverage[T]  = 1 - projected[T] / total_rate
    runway = min(T where projected[T] > 0.8 * origin_headroom)
    page if origin_unhealthy and runway < time_to_fix_estimate   # default 60m
    warn if >30% of load mass sits in one bucket                 # synchronized cohort (warming, deploy, flush)
```

Pre-cliff actions, all optional: lower admission of SHEDDABLE classes early (borrowing the Cosmos DB inversion of throttling to protect a bound, [Cosmos DB](https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels)), stagger any extension of hard TTL by key value, and show the runway on the incident dashboard so the decision to shed load or restore the origin has a deadline. A second output, the share of load in one hard-expiry bucket, flags the synchronized cohorts that warming and deploys create `[I]`.

**Builds on.** Google SRE's capacity-cache definition ([SRE](https://sre.google/sre-book/addressing-cascading-failures/)), CoreDNS's served-stale counter ([Netdata CoreDNS](https://www.netdata.cloud/guides/coredns/coredns-serve-stale-masking-failures/)), Segcache's TTL-bucket indexing, and Cosmos DB's PBS-style measured-staleness metric ([Cosmos DB](https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels)).

**Costs and failure modes.** The forecast is an upper bound on cover, because eviction can remove stale objects before their windows (Fastly, CloudFront and Vercel all say so); pair it with an eviction counter and treat evicted-early share as a derating factor. Rate EWMAs are poor for bursty keys (the Goodreads trace in the XFetch paper had inter-arrival std about 3.6x Poisson). Origin headroom must be measured, not configured, or the alert encodes a stale guess.

**Novelty.** Honest assessment: this is arithmetic over data the cache already has, so the technique is not deep, but the notes found no shipped metric or paper that forecasts the cliff. It is a derived composition.

**How to test.** Game day: block the origin for 2x the longest grace and compare predicted against actual time of first user-visible miss and of 10x origin load; replay a recorded key access log against the bucket model offline; inject a warm-up cohort and confirm the synchronized-bucket alarm fires.

## 2. Probation promotion: a NACK-with-last-known-good for caches

**Problem.** A 200 with an empty list, a 404 for an existing key, or a payload that shrinks 90% passes validate-before-write if it is schema-valid, then overwrites the good copy for a full TTL. Cloudflare's 404 replaces stale ([Cloudflare](https://developers.cloudflare.com/cache/concepts/cache-control/)); Fastly Compute treats 5xx as success ([Fastly](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale/)); PostHog flags fell back to empty ([PostHog](https://github.com/PostHog/post-mortems/blob/main/investigations/2024-02-28-decide%20is%20down.md)). The notes found no vendor shipping a "never shrink by more than X" validator in an HTTP or Redis app cache.

**How it works.** Add a second write slot and a promotion rule. Each key class declares guards beyond schema: `max_shrink_ratio` (item count may not fall below 50% of last-known-good), `max_null_field_delta`, and invariant checks (price above zero). A refresh that fails a guard goes to a `candidate` slot, never the live slot, and the live value stays served. Promotion requires one of three things: two consecutive candidates, fetched at least `confirm_gap` apart (default 30 s) and ideally from different origin instances, that agree within tolerance; an operator override; or `lkg_age > max_lkg_age` for the class (so the cache cannot be stuck forever; flags may allow unlimited, prices 1 hour).

```
refresh(k):
    v = fetch(k)
    if !schemaValid(v) or (status==404 and lkg[k].exists): reject_or_probation
    if violatesGuard(v, lkg[k]):
        if candidate[k] and agrees(candidate[k], v) and now - candidate[k].at >= confirm_gap:
            promote(v); metric("probation_promoted")
        else:
            candidate[k] = (v, now); metric("probation_nack", class)
            return keep(lkg[k])            # last known good stays live
    else: write(v)
alert if lkg_age[k] > class.max_lkg_age or probation_nack_rate > threshold
```

Two further pieces make it safe to run. Revocation and erasure signals bypass probation (a legitimate mass change must not be delayed), and an event-driven invalidation carrying an `expected_change` marker lets a deliberate large change skip the confirm step.

**Builds on.** Envoy's xDS validation: a config violating a constraint is rejected, the previous config keeps serving, and a documented custom validator rejects an update that drops the cluster count below a minimum ([Envoy](https://envoyproxy.io/docs/envoy/latest/configuration/operations/config_validation/config_validation.html)); the LaunchDarkly and Unleash last-known-good practice ([LaunchDarkly](https://launchdarkly.com/docs/sdk/features/offline-mode), [Unleash](https://docs.getunleash.io/sdks/index)); Facebook's lease-as-canary-on-write idea ([NSDI '13](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf)); and Varnish's refusal to insert 5xx bodies ([Varnish](https://www.varnish.org/docs/users-guide/vcl-grace/)).

**Costs and failure modes.** Envoy's own failure mode transfers: a rejected state persists silently, and Envoy filesystem subscriptions have no NACK channel, only stats and logs ([Envoy](https://envoyproxy.io/docs/envoy/latest/configuration/operations/config_validation/config_validation.html)). The `lkg_age` alert and `max_lkg_age` promotion exist for that reason. A legitimate catalog purge is delayed by one confirm gap. Guard thresholds need per-class tuning, and a shrink guard is wrong for data that legitimately shrinks.

**Novelty.** Adaptation of Envoy's NACK pattern to application caches. The confirm-by-repeat promotion and the `lkg_age` ceiling are my additions `[I]`; the notes found no system that does either for caches.

**How to test.** Replay recorded degraded responses (empty 200, 404, truncated JSON) and assert the old value keeps serving and `probation_nack` fires; inject a legitimate 60% shrink and assert it promotes within two confirm gaps; run a 24-hour soak with a permanently bad origin and assert the `max_lkg_age` ceiling triggers the page, not silent staleness.

## 3. Freshness-floor tokens: stale-if-error that respects who just wrote

**Problem.** Stale-if-error and SWR are user-agnostic. During an origin outage a user who just saved a change sees the pre-write value, and TAO documents that tier failover can violate read-after-write ([TAO](https://www.usenix.org/system/files/conference/atc13/atc13-bronson.pdf)). Facebook's own cache serves stale values to tolerant apps by design ([NSDI '13](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf)). The notes found no CDN or vendor that connects stale-if-error to the requester's write history.

**How it works.** The write response returns a `version_floor` token, the origin commit version or timestamp (a database commit timestamp or LSN, not a cache timestamp). The client keeps it for a short window `W`, stored in a cookie or session. Each cache entry stores `origin_version`. Reads carry the token, and the cache checks it before using any stale path:

```
read(k, floor):
    e = cache.get(k)
    if e and (floor is None or e.origin_version >= floor):
        serve per normal soft/hard/SWR rules
    else:                                   # entry predates the user's write
        v = try_refresh(k, deadline)        # bypass SWR: treat as miss for this caller only
        if v: return v
        switch route.policy:
            "error":  return 503 + Retry-After          # fail closed for the writer
            "flag":   return e.value + {pending_write: true}   # stale, explicitly labeled
            "overlay": return client-held optimistic copy
```

Choose `W` from the invalidation tail: Facebook measured four nines of cross-region deletes within 10 minutes ([NSDI '13](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf)) and Uber holds a 5-minute TTL as its safety net ([Uber](https://www.uber.com/blog/how-uber-serves-over-40-million-reads-per-second-using-an-integrated-cache/)), so 5 to 10 minutes is a defensible default `[I]`. Because the token only forces a *bypass* for that caller and entries stay keyed by `k`, other users keep sharing the same cache entry. Zanzibar's design needs quantized timestamps in the cache key to preserve sharing ([Zanzibar](https://www.usenix.org/system/files/atc19-pang.pdf)); this variant avoids the key change at the cost of per-request bypass.

**Builds on.** Zanzibar zookies (at-least-as-fresh tokens), Cosmos DB session tokens as a "minimum version barrier" ([Cosmos DB](https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels)), Facebook FlightTracker's client-carried metadata ([OSDI 2020](https://www.usenix.org/conference/osdi20/presentation/shi)), Fastly's per-request stale bypass via `req.hash_always_miss` ([Fastly](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale/)), and the Pileus idea of ranked per-request consistency alternatives ([Pileus](https://www.cs.yale.edu/homes/mahesh/papers/pileus-sosp2013.pdf)).

**Costs and failure modes.** Needs a monotonic version from the primary store; reading it from a cached source recreates the problem (KV's 60 s propagation). Cookies do not follow users across devices. At a CDN, the bypass requires edge code that reads the cookie, and Vercel does not cache `Vary: Cookie` responses at all ([Vercel](https://vercel.com/docs/caching/cdn-cache)), so apply it at the application cache tier first. The "error" policy trades availability for correctness for a small cohort; that is a product decision.

**Novelty.** Composition of existing consistency-token ideas with stale-if-error. The notes found the SIE-plus-write-freshness link to be application-level practice only (documented gap), so no published system packages it.

**How to test.** Property test: for random write, outage and read sequences, assert no response has `origin_version < floor` unless it carries `pending_write`; chaos test with origin 100% down and a writer session; assert cohort-only impact and unchanged hit rate for non-writers.

## 4. Health-graded grace, plus a latency-deadline stale answer

**Problem.** Grace is a fixed window or a binary healthy/sick switch. Varnish caps grace at 10 s while `std.healthy` is true and unlocks 24 h when sick ([Varnish](https://www.varnish.org/docs/users-guide/vcl-grace/)); Fastly auto-serves stale only for health-check-sick origins ([Fastly](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale/)). Neither responds to a *degraded* origin: a slow-but-200 origin yields neither stale serving nor fast failure (the PostHog 2024 lesson, `[I]`). A flag that extends grace in an incident fails if it lives behind the failing dependency `[I]`. The notes found no system that sets grace continuously from origin health signals.

**How it works.** Store entries with a long physical retention `R` (for example 24 h, as in Varnish's example) and enforce an effective grace `g_eff` computed from a local health score. Derive the score from the same gradient an adaptive concurrency controller uses: `gradient = (minRTT + B) / sampleRTT` ([Envoy](https://www.envoyproxy.io/docs/envoy/latest/configuration/http/http_filters/adaptive_concurrency_filter)).

```
h_lat = clamp((1 - gradient) / 0.5, 0, 1)         # gradient 1.0 -> 0 (healthy), <=0.5 -> 1 (sick)
h_err = clamp(error_rate / 0.5, 0, 1)
h     = max(h_lat, h_err); rise instantly, decay 10% per minute (hysteresis)
g_eff = g_min + h * (min(R, class.max_stale) - g_min)    # g_min = 10s; class.max_stale = 0 for authz data

serve(k):
    if fresh(e): return e
    if age(e) <= g_eff: return e, refresh_async()          # SWR under graded grace
    r = refresh(k, deadline = D)                           # D = 0.9 * caller_timeout, e.g. 1.8s for a 2s timeout
    return r if r else (e if age(e) <= class.max_stale else error)
```

The latency-deadline clause borrows RFC 8767's timers: answer from stale at a client response timer (1.8 s against a 2 s client timeout) while the refresh continues, wait at least a 30 s failure-recheck interval between attempts to a failing origin, and advertise stale answers downstream with a short 30 s TTL, never 0 ([RFC 8767](https://www.rfc-editor.org/rfc/rfc8767.html)). The refresh must run on a context detached from the caller, or the AWS SDK starvation pattern returns ([aws-sdk-go-v2#3574](https://github.com/aws/aws-sdk-go-v2/issues/3574)). Authorization and verification data take `class.max_stale = 0` or their security-owner-approved ceiling, because stale grace on authz data extends the fail-open window `[I]`.

**Builds on.** Varnish `std.healthy` grace switching, Envoy's gradient controller and Netflix concurrency-limits ([Netflix](https://github.com/Netflix/concurrency-limits)), RFC 8767 serve-stale timers, and Zanzibar's adaptive default staleness, the one documented system that tunes a staleness bound from a backend signal ([Zanzibar](https://www.usenix.org/system/files/atc19-pang.pdf)).

**Costs and failure modes.** The gradient signal needs enough origin samples; refresh-only traffic is sparse, so feed it from user-path origin calls too. Envoy notes that its minRTT re-measurement can cut the limit sharply and cause 503s, so use a smoothed score and not raw limit changes. A load-induced slowdown stretches staleness for the whole class, which is the intended trade but must be visible (rank 1). Long retention costs memory, and eviction still bounds real cover.

**Novelty.** The notes state that only binary health gating exists, so a continuous, gradient-driven grace plus a latency-deadline stale trigger is a new composition of documented parts. It is untested in any published source.

**How to test.** Fault injection sweeping origin latency 50 ms to 10 s and error rate 0 to 100%; plot `g_eff` against time and assert no flapping (hysteresis), assert slow-200 origins now produce stale answers at the deadline, and assert `max_stale = 0` classes never serve stale.

## 5. Budgeted refresh lane with a recovery ramp and value-density ordering

**Problem.** Breaker half-open is a probe count (resilience4j default: 10 permitted calls), not a load ramp, and breakers that share a wait time close together ([resilience4j](https://resilience4j.readme.io/docs/circuitbreaker)) `[I]`. Slack's recovery needed small throttle steps after an overshoot ([Slack](https://slack.engineering/slacks-incident-on-2-22-22/)). The notes found no published scheme for which stale keys to refresh first, and read-driven triggers never reach cold keys.

**How it works.** Four parts share one budget.

First, tag all background refresh as sheddable and run it in a *partitioned* slice of the origin concurrency limiter, for example 10% of the learned limit, mirroring Netflix's 90/10 live/batch partition ([Netflix](https://github.com/Netflix/concurrency-limits)) and Google's SHEDDABLE criticality ([SRE](https://sre.google/sre-book/handling-overload/)). Second, cap refresh retries at 10% of refresh attempts, the SRE retry-budget figure ([SRE](https://sre.google/sre-book/handling-overload/)). Third, replace half-open with an AIMD ramp:

```
on cold start | breaker close | gradient recovers from <0.8:
    L = max(1, 0.02 * origin_limit); start at uniform(0, W)       # per-instance jitter, as Envoy jitters minRTT probes
every W=5s: if gradient >= 0.9: L += max(1, 0.05 * origin_limit)
            if gradient <  0.8: L *= 0.5
```

Fourth, order the queue by expected loss avoided per origin-second, with criticality as the leading key:

```
score[k] = rate_ewma[k] * miss_penalty[k] * P(k unservable within H) / delta[k]
sweep: TTL-bucket scanner pushes keys with hardExpiry < now + H into the heap, even with no recent read
```

The sweep covers cold-but-valuable keys that XFetch, Caffeine and SWR never touch.

**Builds on.** Netflix partitioned limits, Envoy gradient control, Google SRE criticality and retry budgets ([SRE](https://sre.google/sre-book/handling-overload/)), Slack's incremental throttle, Segcache TTL-bucket scanning (cheap expiry indexing), and the XFetch paper's note that external recomputation prevents stampedes but is dismissed for the burden of tracking many keys ([VLDB 2015](https://www.vldb.org/pvldb/vol8/p886-vattani.pdf)).

**Costs and failure modes.** Per-instance ramps sum across the fleet; for a large fleet, take the lane budget from a shared token bucket in L2 instead of local limits `[I]`. The score needs rate and cost estimates that go stale during an outage. Low-value keys are starved by design, so the rank-1 forecast should report the load mass in the starved tail. Priority inversion is possible if class labels inflate; a graceful-degradation handbook warns that if every team labels its feature CRITICAL_PLUS the signal is destroyed ([handbook](https://handbook-hld.pages.dev/curriculum/reliability-and-operations/graceful-degradation/)) `(secondary)`.

**Novelty.** The notes found no published refresh scheduler that orders by hotness x time-to-expiry or ties refresh admission to an error budget. Each part exists elsewhere; the assembly is new in the notes' scope.

**How to test.** Reproduce Slack's shape in staging: empty a quarter of the cache, enable a scatter query, and compare origin concurrency overshoot and time to 95% hit rate against lazy refill plus a standard breaker; run a recovering-origin test at 10% capacity and assert the lane never exceeds its partition.

## 6. End-to-end staleness budget with origin-attested validation time

**Problem.** `Age` does not shrink SWR or SIE windows (Fastly's example: `Age: 90` leaves a 300 s window untouched, [Fastly](https://fastly.com/documentation/guides/concepts/edge-state/cache/cache-freshness)), a 304 from a stale upstream resets age, and Akamai resets the TTL timer when serving stale. Worst-case staleness is the sum of every tier's window `[I]`. The standard "Age or writtenAt pass-through" propagates a number but cannot stop a tier from laundering a stale object back to fresh.

**How it works.** Carry two stamps and a budget. `generated_at` is the time an origin-contacting fetch last confirmed the content, set only by the origin or by a tier that successfully contacted the origin, and passed through untouched by every other tier. Each tier computes remaining budget `B - (now - generated_at)` and serves stale only while it is positive, regardless of its own SWR or SIE window. A tier that serves stale sends its background refresh upstream with an explicit marker (`Cache-Control: max-age=0`, or Marfeel's `background-fetch` convention, [Marfeel](https://www.marfeel.com/docs/touch/caching/cache-headers.html)) so the next tier does not answer with another stale copy. A 304 may extend an entry's *freshness* but never its `generated_at` unless the 304 carries a newer origin-attested stamp. On shielded CDNs, apply Fastly's documented mitigation of `req.max_stale_while_revalidate = 0s` on the edge for shield-originated responses ([Fastly](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale)). Where one tier can own all grace, set grace to 0 on the others instead.

**Builds on.** RFC 9111 `Age`, `max-stale` and `min-fresh` request directives ([RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html)), Fastly's shield mitigation, Marfeel's stale-on-stale signal, and Zanzibar's idea of a lower bound carried with the request.

**Costs and failure modes.** Only works across tiers you control: Vercel strips `s-maxage` and SWR from browser-bound responses without `CDN-Cache-Control` ([Vercel](https://vercel.com/docs/caching/cdn-cache)), and third-party CDNs will ignore custom budget headers. Trusting `generated_at` across trust boundaries needs signing or a closed network `[I]`. Skewed clocks cut both ways, which is why RFC 9111's conservative `max(apparent_age, corrected_age)` math is the model to follow.

**Novelty.** The notes state that no fetched source documents a total-age-budget primitive. This is an assembly of per-hop mechanisms that exist today.

**How to test.** Three-tier harness (origin, shield, edge) with an injected outage: assert the maximum served age never exceeds `B`; a 304-laundering test where the shield serves stale and answers a conditional GET, asserting the edge does not extend `generated_at`; a soft-purge test through the shield asserting no stale-as-fresh caching at the edge.

## 7. Epoch-fenced refresh leases

**Problem.** Lock-based coalescing guesses a TTL (Kleppmann: pauses and 90 s packet delays outlive leases, [Kleppmann](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html)). Meta shows that version fencing fails when the newer version is evicted before the stale fill arrives ([Meta](https://engineering.fb.com/2022/06/08/core-infra/cache-made-consistent/)). Per-instance coalescing leaves origin load proportional to fleet size ([AWS](https://builder.aws.com/content/3K9TeXp6strMiJ4vhakpRD7BQWO/caching-challenges-and-strategies)), and a short-deadline caller can starve a refresh ([aws-sdk-go-v2#3574](https://github.com/aws/aws-sdk-go-v2/issues/3574)).

**How it works.** Move coordination into L2 with four rules, implemented as Redis Lua scripts. (a) *Epoch floor outside the evictable value store.* Each key has a tiny `epoch` record, held in a keyspace or instance configured never to evict, with TTL of at least a hold-off window. `INVALIDATE k` bumps the epoch and marks the value stale without deleting it, so the knowledge of "newer exists" survives eviction of the value. (b) *Rate-limited tokens, not locks.* `LEASE k` returns a token `(epoch, nonce)` at most once per `issue_interval = max(2 s, 1.5 x p99 recompute)`; Facebook's 10 s per key is the documented reference point ([NSDI '13](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf)). A holder crash costs at most one interval, and a slow holder does not extend a lock. (c) *Fenced write.* `SET k value token` succeeds only if the token epoch equals the current epoch and the value's origin version is not older than the stored one, the same compare-then-set Uber implements with a Lua script ([Uber](https://www.uber.com/blog/how-uber-serves-over-40-million-reads-per-second-using-an-integrated-cache/)). (d) *Waiters never block.* A caller refused a token serves stale (SWR) immediately; a failed leader writes a short `fail_until` negative marker so followers do not each retry, mirroring AWS's advice to negative-cache errors with a distinct TTL ([AWS](https://builder.aws.com/content/3K9TeXp6strMiJ4vhakpRD7BQWO/caching-challenges-and-strategies)) and RFC 2308's five-minute ceiling on server-failure caching ([RFC 2308](https://www.rfc-editor.org/rfc/rfc2308.html)). The leader runs the refresh on a detached context with its own deadline.

**Builds on.** Facebook leases and delete hold-off ([NSDI '13](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf)), Uber's Lua fenced write, Meta's eviction-loses-version analysis, Kleppmann's fencing-token argument, Go's detached-context practice ([net/lookup.go](https://raw.githubusercontent.com/golang/go/master/src/net/lookup.go)), and the RFC 2308 negative-cache ceiling.

**Costs and failure modes.** L2 enters the critical path of stale hits: fail open to per-instance single-flight under the rank-5 retry budget, never fail closed. A tombstone that expires before a slow fill arrives reopens the race; Facebook concedes a theoretical window past its 2-second hold-off, so set the hold-off above p99.99 fill time. Non-evicting storage for epoch records needs capacity planning. The Redis-docs caveat that async replication can yield double holders still applies, though a fenced write makes a double holder harmless instead of corrupting `[I]`.

**Novelty.** Least novel item: Facebook memcached already ships server-side leases with stale-set protection and a 10 s token rate. The additions are the non-evictable epoch floor, an issue interval tied to measured recompute time, detached leader context, and the `fail_until` marker, a composition `[I]`.

**How to test.** Jepsen-style property test: random delays, SIGSTOP on lease holders, and reordered invalidate-versus-fill; assert no stale value is readable after invalidation plus hold-off. Kill the lock store and assert the fleet degrades to bounded per-instance single-flight. Sample with a Polaris-style consistency checker ([Meta](https://engineering.fb.com/2022/06/08/core-infra/cache-made-consistent/)).

## Considered and left out

Two candidates were close. **Change-rate-adaptive soft TTL**: Readyset's ADAPTIVE shortens a key's refresh interval when it changed at the last refresh and lengthens it otherwise, clamped to 10% to 100% of the configured interval with a capped extra-load budget ([Readyset](https://readyset.io/blog/adaptive-cache)), and FreshCache admits a stale read only while P(stale) stays under a per-tier error budget ([FreshCache](https://arxiv.org/abs/2607.04281)). It is a good idea, but the evidence is a vendor demo and one preprint (both flagged below), and RLCache warns TTL and eviction controllers interfere with each other ([RLCache](https://arxiv.org/pdf/1909.13839)). **Cross-version N-1 stale fallback** (consult the previous schema namespace through an upcaster when refresh fails, so deploys do not erase outage cover) addresses a real gap, but the supporting evidence is single-engineer blog posts. Either becomes a strong eighth item once better evidence exists.

---

# Gaps in the evidence

The notes' own Gaps sections limit how far these conclusions can be pushed.

**Incidents.** No named, dated public postmortem shows a stale window causing or masking an outage, and none describes a stale window expiring mid-incident; the cliff is a mechanism, not a case. No public postmortem shows a zeroed price or empty catalog served for a full stale window, a deleted record served after a GDPR erasure, stale entitlements, or a latent bug in the stale-serving code path itself. Only two primary stampede postmortems (Facebook 2010, Slack 2022) and one GitHub bug reproduction (aws-sdk-go-v2 #3574, open, maintainer confirmation not seen) were retrieved.

**Theory and numbers.** No peer-reviewed critique or extension of XFetch was found, no source quantifies XFetch on rarely read keys, and no primary source gives a recommended TTL-jitter magnitude or distribution, so the "plus or minus 10 to 20%" folklore is unsourced. No source quantifies the cost of losing an in-process L1 on deploy, fleet multiplication factors, or Debezium end-to-end invalidation lag. No source measures how many public APIs or proxies honor `max-stale` and `min-fresh`. No published algorithm prioritizes refresh order after recovery, ties refresh admission to an error budget, or sets grace continuously from origin health.

**Platform coverage.** Apache Traffic Server, Akamai header-level SWR/SIE, Safari support, Cloudflare and CloudFront request coalescing during SWR, per-CDN `Age` handling for Cloudflare, CloudFront, Varnish and ATS, Django, Spring and Vercel Data Cache failure behavior, Lambda@Edge, Cloudflare Always Online details, Envoy xDS internals, Cloudflare cache tags and KV internals, and Hystrix were not researched or not obtained from primary docs. Cloudflare's purge figures cite only P50 and "consistently under 150 ms"; no P99 is published.

**Source access.** Netflix TechBlog originals (cache warming, global replication) returned 403 and were seen via summaries; the Coinbase Pro postmortem was seen only via a mirror; the ICO erasure page returned 403 and was read through search summaries; the FlightTracker paper body and Facebook's remote-marker section details were not read in full; the SRE Workbook "Cache Me If You Can" case study could not be retrieved. Several WebFetch results were summarized by a small model, so some quotes are paraphrases.

---

# Conclusion

Taken together, the notes say the standard stack optimizes the wrong moment. Soft and hard TTLs, SWR, single-flight and XFetch are tuned for a healthy-origin hot key, while every documented catastrophe (Facebook 2010, Slack 2022) happened at recovery from a cold or invalid cache, and every documented masking failure happened because the fallback made the outage invisible. The most useful reframing is that grace, refresh and validation are one control problem sharing one signal, origin health, yet today they are configured independently, per CDN, with different semantics.

The strongest low-cost moves (ranks 1 and 2) add no new infrastructure: forecast the cliff from data the cache already holds, and refuse to let a plausible-looking bad refresh replace a good value. The expensive moves (ranks 5 to 7) pay off only at fleet scale or across tiers you control. The honest limit is evidence: all seven proposals are untested compositions, and the notes' own gaps (no cliff postmortem, no refresh-order literature, no jitter-magnitude source) mean the first deployments should instrument before they tune.

---

# Sources

Primary or authoritative sources unless flagged. `(secondary)` marks vendor blogs, practitioner write-ups and summaries; `(weak)` marks sources the notes found unreliable or unverified.

| Source | Used for | Quality |
|---|---|---|
| [RFC 5861](https://www.rfc-editor.org/rfc/rfc5861.html) | SWR/SIE definitions, error scope | Primary (Informational) |
| [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html) | Age math, s-maxage, stale rules | Primary |
| [RFC 2308](https://www.rfc-editor.org/rfc/rfc2308.html) | Negative-caching bounds | Primary |
| [RFC 8767](https://www.rfc-editor.org/rfc/rfc8767.html) | DNS serve-stale timers | Primary |
| [RFC 7009](https://www.rfc-editor.org/rfc/rfc7009.html) | Revocation propagation | Primary |
| [Vattani et al., VLDB 2015](https://www.vldb.org/pvldb/vol8/p886-vattani.pdf) | XFetch theorems and trace results | Primary |
| [Scaling Memcache at Facebook, NSDI 2013](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf) | Leases, Gutter, invalidation, cold warmup | Primary |
| [TAO, USENIX ATC 2013](https://www.usenix.org/system/files/conference/atc13/atc13-bronson.pdf) | Version fencing, RYW within a tier | Primary |
| [Meta, Cache made consistent](https://engineering.fb.com/2022/06/08/core-infra/cache-made-consistent/) | Fill/invalidate race, Polaris | Primary |
| [FlightTracker, OSDI 2020](https://www.usenix.org/conference/osdi20/presentation/shi) | Client-carried RYW metadata (abstract only) | Primary |
| [Zanzibar, ATC 2019](https://www.usenix.org/system/files/atc19-pang.pdf) | Zookies, adaptive default staleness | Primary |
| [Pileus, SOSP 2013](https://www.cs.yale.edu/homes/mahesh/papers/pileus-sosp2013.pdf) | Consistency SLAs | Primary |
| [Kleppmann, distributed locking](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html) | Fencing tokens | Authoritative |
| [Redis distributed locks](https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/) | Lock TTL, failover race | Primary |
| [Facebook, 2010 outage](https://engineering.fb.com/2010/09/23/uncategorized/more-details-on-today-s-outage/) | Feedback-loop outage | Primary postmortem |
| [Slack, 22 Feb 2022](https://slack.engineering/slacks-incident-on-2-22-22/) | Cold cache recovery stampede | Primary postmortem |
| [Google SRE: cascading failures](https://sre.google/sre-book/addressing-cascading-failures/) | Capacity cache, retries, degradation | Primary |
| [Google SRE: handling overload](https://sre.google/sre-book/handling-overload/) | Criticality, retry budgets | Primary |
| [Google, Calculus of Service Availability](https://queue.acm.org/detail.cfm?id=3096459) | Dependency availability | Primary |
| [AWS: caching challenges](https://builder.aws.com/content/3K9TeXp6strMiJ4vhakpRD7BQWO/caching-challenges-and-strategies) | L1 fleet scaling, soft/hard TTL | Primary |
| [AWS: timeouts, retries, jitter](https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter) | Retry layering, breaker critique | Primary |
| [AWS: backoff and jitter](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/) | Jitter limits | Primary |
| [resilience4j](https://resilience4j.readme.io/docs/circuitbreaker) | Breaker defaults | Primary |
| [Envoy adaptive concurrency](https://www.envoyproxy.io/docs/envoy/latest/configuration/http/http_filters/adaptive_concurrency_filter) | Gradient controller | Primary |
| [Envoy config validation](https://envoyproxy.io/docs/envoy/latest/configuration/operations/config_validation/config_validation.html) | NACK, last known good | Primary |
| [Netflix concurrency-limits](https://github.com/Netflix/concurrency-limits) | Partitioned limits | Primary |
| [Cloudflare Cache-Control](https://developers.cloudflare.com/cache/concepts/cache-control/), [revalidation](https://developers.cloudflare.com/cache/concepts/revalidation/), [status-code TTLs](https://developers.cloudflare.com/cache/how-to/configure-cache-status-code/) | Cloudflare SWR/SIE semantics | Primary |
| [Fastly staleness](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale/), [freshness](https://fastly.com/documentation/guides/concepts/edge-state/cache/cache-freshness), [soft purges](https://www.fastly.com/documentation/guides/full-site-delivery/purging/soft-purges/), [surrogate keys](https://www.fastly.com/documentation/guides/full-site-delivery/purging/working-with-surrogate-keys/) | Fastly semantics, shield risks, limits | Primary |
| [CloudFront expiration](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Expiration.html) | CloudFront semantics, Min TTL gotcha | Primary |
| [Akamai caching](https://techdocs.akamai.com/property-mgr/docs/caching-2) | Serve-stale, TTL reset | Primary (header support unverified) |
| [Vercel CDN cache](https://vercel.com/docs/caching/cdn-cache), [Data Cache](https://vercel.com/docs/data-cache) | Limits, regional caches | Primary |
| [nginx proxy module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html) | Lock, use_stale, defaults | Primary |
| [Varnish object lifetimes](https://www.varnish.org/docs/tutorials/object-lifetimes/), [grace](https://www.varnish.org/docs/users-guide/vcl-grace/) | Grace, keep, std.healthy | Primary |
| [Squid thread, Feb 2024](https://ml-archives.squid-cache.org/squid-users/2024-February/026444.html) | max-stale precedence bug | Primary (mailing list) |
| [web.dev SWR](https://web.dev/articles/stale-while-revalidate), [blink-dev](https://groups.google.com/a/chromium.org/g/blink-dev/c/rspPrQHfFkI/m/c5j3xJQRDAAJ) | Browser support, Chrome trial | Primary |
| [Next.js ISR](https://nextjs.org/docs/app/guides/incremental-static-regeneration), [cacheLife](https://nextjs.org/docs/app/api-reference/functions/cacheLife), [revalidateTag](https://nextjs.org/docs/app/api-reference/functions/revalidateTag) | Framework clocks, tag limits | Primary |
| [Caffeine refresh wiki](https://github.com/ben-manes/caffeine/wiki/Refresh), [Rails Store](https://api.rubyonrails.org/classes/ActiveSupport/Cache/Store.html) | Refresh and race_condition_ttl | Primary |
| [Go singleflight](https://raw.githubusercontent.com/golang/sync/master/singleflight/singleflight.go), [net/lookup.go](https://raw.githubusercontent.com/golang/go/master/src/net/lookup.go) | Coalescing, context detach | Primary (one Goexit detail unverified) |
| [aws-sdk-go-v2#3574](https://github.com/aws/aws-sdk-go-v2/issues/3574) | Leader-context starvation | Primary but open, unconfirmed |
| [Uber CacheFront](https://www.uber.com/blog/how-uber-serves-over-40-million-reads-per-second-using-an-integrated-cache/) | Lua fenced write, key-only warming | Primary |
| [Cloudflare KV](https://developers.cloudflare.com/kv/concepts/how-kv-works/), [Workers Cache API](https://developers.cloudflare.com/workers/runtime-apis/cache/), [Cache Reserve](https://developers.cloudflare.com/cache/advanced-configuration/cache-reserve/), [purge by tags](https://developers.cloudflare.com/cache/how-to/purge-cache/purge-by-tags/), [Instant Purge](https://blog.cloudflare.com/instant-purge-for-all/) | Edge consistency, limits | Primary |
| [Cloudflare leap second](https://blog.cloudflare.com/how-and-why-the-leap-second-affected-cloudflare-dns/), [Redis EXPIRE](https://redis.io/docs/latest/commands/expire/), [memcached protocol](https://github.com/memcached/memcached/blob/master/doc/protocol.txt), [golang/go#66870](https://github.com/golang/go/issues/66870) | Time bugs | Primary |
| [Logto postmortem](https://blog.logto.io/postmortem-jwks-cache), [PostHog 2024](https://github.com/PostHog/post-mortems/blob/main/investigations/2024-02-28-decide%20is%20down.md), [Sonatype](https://central.sonatype.org/news/20140204_cache-purge/), [Steam](https://store.steampowered.com/news/19852), [PortSwigger](https://portswigger.net/research/gotta-cache-em-all) | Incidents and security | Primary or first-party |
| [Auth0 JWKS](https://auth0.com/docs/secure/tokens/json-web-tokens/json-web-key-sets), [kube-apiserver](https://kubernetes.io/docs/reference/command-line-tools-reference/kube-apiserver/), [Red Hat OpenShift](https://access.redhat.com/node/7129091), [AWS IAM](https://docs.aws.amazon.com/IAM/latest/UserGuide/troubleshoot_general.html), [ICO erasure](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/individual-rights/right-to-erasure/) | Security and compliance windows | Primary (ICO read via search summary) |
| [npm/cli#292](https://github.com/npm/cli/issues/292) | 24 h negative cache | Primary issue thread |
| [LaunchDarkly offline mode](https://launchdarkly.com/docs/sdk/features/offline-mode), [Unleash](https://docs.getunleash.io/sdks/index) | Last-known-good practice | Vendor docs |
| [Cosmos DB consistency](https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels), [Spanner staleness](https://docs.cloud.google.com/spanner/docs/timestamp-bounds) | Session tokens, bounded staleness, PBS | Vendor docs |
| [Segcache, NSDI 2021](https://www.usenix.net/system/files/nsdi21-yang.pdf) | TTL-bucket indexing | Primary (domain as given in notes) |
| [HashiCorp on Fastly](https://www.fastly.com/blog/hashicorp-on-recovering-from-failures), [AWS MediaTailor](https://docs.aws.amazon.com/mediatailor/latest/ug/stale-manifest-diagnose.html) | Cover works; stale metric advice | Vendor blog / docs |
| [Readyset adaptive cache](https://readyset.io/blog/adaptive-cache) | Adaptive refresh | **Weak: vendor blog, unverified figures** |
| [FreshCache, arXiv 2607.04281](https://arxiv.org/abs/2607.04281) | P(stale) thresholds | **Weak: single preprint, no production reports** |
| [RLCache, arXiv 1909.13839](https://arxiv.org/pdf/1909.13839) | TTL and eviction interference | Preprint |
| [Netdata Varnish guide](https://www.netdata.cloud/guides/varnish/varnish-grace-masking-backend-failure/), [Netdata CoreDNS guide](https://www.netdata.cloud/guides/coredns/coredns-serve-stale-masking-failures/) | Masking, overwrite by 5xx | **Secondary, undated** |
| [Marfeel docs](https://www.marfeel.com/docs/touch/caching/cache-headers.html) | Stale-on-stale signal | **Secondary** |
| [DEV: version cache keys](https://dev.to/orr_benyamini_3946b4089a4/version-your-cache-keys-or-your-rolling-deployments-will-break-3m75), [DEV: JWKS rotation](https://dev.to/bluehills/we-rotated-our-jwks-without-overlap-here-is-the-4-minute-window-that-broke-prod-11i3), [DEV: unstable_cache](https://dev.to/kyisaiah47/unstablecache-stored-my-outage-for-a-full-hour-3njm) | Deploy, rotation and poisoning anecdotes | **Weak: single-author** |
| [besthub: 10M QPS rebuild](https://www.besthub.dev/articles/cache-rebuild-evolution-at-10m-qps-from-cold-start-to-hot-standby-7370f576a98a), [besthub: delayed double delete](https://www.besthub.dev/articles/why-delayed-double-delete-fails-a-hierarchical-java-design-for-mysql-redis-consistency-6d0f479f0168) | Recovery arithmetic, double delete | **Weak: secondary summaries** |
| [Cloudflare blog: Kinsta](https://blog.cloudflare.com/how-kinsta-used-workers-and-workers-kv-to-improve-cache-hit-rates/) | Version-pointer propagation | **Secondary: seen via snippets only** |
| [Graceful degradation handbook](https://handbook-hld.pages.dev/curriculum/reliability-and-operations/graceful-degradation/) | Criticality inflation warning | **Weak: community handbook** |
