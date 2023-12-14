# Protocol and CDN/proxy semantics of stale-while-revalidate, stale-if-error and grace windows

Research date: 2026-11-06. Doc "last updated" stamps cited where seen. Source-quality caveat: several WebFetch results were summarized by a small model; claims marked "(secondary)" come from vendor blogs/search snippets and should be verified before being stated as fact.

## 1. What RFC 5861 and RFC 9111 say, and where they are silent or ambiguous

### Takeaway
RFC 5861 (Informational, May 2010) defines both directives loosely and RFC 9111 only references them generically as "extension directives". Error scope, window start, failed-background-revalidation, must-revalidate interaction and shared/private scope are unspecified, and RFC 9111's s-maxage rule literally conflicts with the common practice of `s-maxage=N, stale-while-revalidate=Z`.

### Cited Findings
- RFC 5861 is Informational, not Standards Track, yet uses RFC 2119 keywords. SWR: caches "MAY serve the response ... after it becomes stale, up to the indicated number of seconds" and SHOULD attempt to revalidate while serving stale. After the window the next request blocks. — [RFC 5861](https://www.rfc-editor.org/rfc/rfc5861.html)
- RFC 5861 stale-if-error (SIE) normative error definition: "any situation that would result in a 500, 502, 503, or 504 HTTP response status code being returned". The introduction, however, lists network-segment/DNS failure as errors, so intro and section 4 diverge; timeouts/resets/DNS count only when a gateway turns them into 502/504. — [RFC 5861](https://www.rfc-editor.org/rfc/rfc5861.html)
- SIE "does not affect freshness". It can be a request directive (applies to that request) or a response directive (applies to any request the cached response could satisfy). Example 4.1: max-age=600, stale-if-error=1200: failed validation at age 900 may return cached 200; beyond age 1800 the error is written through. — [RFC 5861](https://www.rfc-editor.org/rfc/rfc5861.html)
- Both directives say a stale response SHOULD NOT be used past the window "absent other information"; that phrase is never defined. RFC 5861 never mentions must-revalidate, proxy-revalidate, no-cache, no-store, Vary, or shared vs private caches (only "caches"). — [RFC 5861](https://www.rfc-editor.org/rfc/rfc5861.html)
- RFC 5861 says a stale response will carry non-zero Age and a "warning header"; RFC 9111 section 5.5 obsoletes Warning, so that requirement is dead letter. — [RFC 5861](https://www.rfc-editor.org/rfc/rfc5861.html), [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html)
- RFC 5861 security section: SWR revalidation should be predicated on an incoming request (to avoid amplification/self-driven refresh). — [RFC 5861](https://www.rfc-editor.org/rfc/rfc5861.html)
- RFC 9111 4.2.4: a cache MUST NOT generate a stale response unless disconnected or explicitly permitted (max-stale request directive, "extension directives such as those defined in" RFC 5861, or configuration), and MUST NOT if prohibited by an explicit in-protocol directive. RFC 9111 does not name stale-while-revalidate or stale-if-error itself. — [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html)
- RFC 9111 5.2.2.2: a cache "MUST NOT ignore the must-revalidate directive"; if it cannot reach origin it MUST generate an error (504 suggested) rather than reuse stale. RFC 9111 5.2.2.8: proxy-revalidate forbids a shared cache from reusing a stale response until validated (does not apply to private caches). — [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html)
- RFC 9111 5.2.2.10: "The s-maxage directive incorporates the semantics of the proxy-revalidate response directive" for shared caches. Read literally, a shared cache must not serve `s-maxage=60, stale-while-revalidate=30` stale at all. Cloudflare follows the literal reading (s-maxage disables SWR); Akamai too ("Stale objects are not served if s-maxage is present"); Vercel and CloudFront document s-maxage together with SWR as a supported pattern (see section 3). — [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html), [Cloudflare](https://developers.cloudflare.com/cache/concepts/cache-control/), [Akamai](https://techdocs.akamai.com/property-mgr/docs/caching-2), [Vercel](https://vercel.com/docs/caching/cdn-cache), [CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Expiration.html)
- RFC 9111 age model: apparent_age = max(0, response_time - date_value); corrected_age_value = age_value + response_delay; current age = corrected initial age + time resident; response_is_fresh = freshness_lifetime > current_age. — [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html)
- RFC 9111 4.1: a stored response with Vary MUST NOT be used without validation unless nominated request headers match; Vary "*" always fails to match. 4.3.3 allows a cache to forward or ignore a 5xx received during validation. 5.2.3: unrecognized directives MUST be ignored. — [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html)
- Fastly's docs state SWR/SIE "stale-*" directives apply to browsers too unless Surrogate-Control is used, i.e. the directive is end-to-end unless you scope it. — [Fastly](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale/)

### Inferences
- "Error" is effectively implementation-defined: spec = 4 status codes; CloudFront = unreachable or 5xx ("between 500 and 600"); Fastly = backend sick/unreachable/5xx via VCL; nginx = configurable list incl. timeouts and optionally 403/404/429; Cloudflare = 500/502/503/504 only.
- Because "absent other information" is undefined and RFC 9111 added s-maxage-implies-proxy-revalidate, the combination `s-maxage` + SWR/SIE is a portability trap across CDNs.
- The "grace" concept (Varnish) and "keep" (post-expiry validator retention) have no direct RFC equivalent; grace ~ SWR+SIE hybrid, keep ~ only enables conditional revalidation.

### Gaps
- No primary source found for HTTP Working Group intent on RFC 9111 not folding in RFC 5861 (was not researched).
- RFC 9111 4.2.4 full text not directly read (fetch truncated); relied on summary quotes.

## 2. Browser behavior (Chrome, Firefox, Safari)

### Takeaway
Chrome (75) and Firefox (68) honor `stale-while-revalidate` in the HTTP cache; no browser implements stale-if-error for navigation/subresources in this research; Safari status was not confirmed. Chromium's implementation targeted subresources, not the main document, and does not trigger from `fetch()`.

### Cited Findings
- web.dev (July 2019): Chrome 75 and Firefox 68 support SWR alongside max-age; the article does not mention Safari and states it was not supported in all modern browsers; unsupported browsers fall back to max-age; no max value stated (example 59s). — [web.dev](https://web.dev/articles/stale-while-revalidate)
- Chromium Intent to Ship (blink-dev, 2018): feature adds SWR handling to Cache-Control for subresource requests, not the main document; no flag; Finch trial showed 11-12% of requests to tested hosts were stale-served before revalidation, cache hit rate rose 81% to 82%, FCP -2.43% (p50) and -2.96% (p99). Edge/Firefox/Safari marked "no signals" at the time. Per a thread participant, `fetch()` requests did not trigger SWR handling in Chrome at the time; not testable in WPT (disputed in thread). Risk raised: stale resource out of sync with other page resources. — [blink-dev Intent to Ship](https://groups.google.com/a/chromium.org/g/blink-dev/c/rspPrQHfFkI/m/c5j3xJQRDAAJ)
- A 2018 Chromium design proposal discussed clamping how far the SWR window can extend on each use to avoid unbounded staleness (search snippet only; exact clamp not verified). — search result via [blink-dev Intent to Implement](https://groups.google.com/a/chromium.org/g/blink-dev/c/P8bZxeA84Z4/m/3LoxF_ZhBAAJ) (secondary)
- Mozilla bug 995651 "Cache-Control for Stale Content" was filed earlier; comments seen in snippets said no work was planned (2014-era). — [bugzil.la/995651](https://bugzil.la/995651) (secondary; status since then partly superseded by web.dev's Firefox 68 claim)

### Inferences
- Client-side stale-if-error does not exist in practice, so SIE protects only CDN/proxy tiers; browser-level resilience for origin outage must come from a service worker.
- SWR in browsers is reload-gated: a stale hit only refreshes if another request occurs; the user sees the stale copy for the current page view.

### Gaps
- Safari/WebKit current support: no primary source found. Chromium's actual clamp value and whether Chrome applies SWR to navigations (main resource) in 2026: not verified.

## 3. CDN and reverse-proxy implementations

### Takeaway
Every vendor implements a different subset: error triggers, max windows, s-maxage handling, coalescing behavior and purge interaction all differ. Max windows are mostly undocumented except CloudFront (capped by distribution Maximum TTL) and Vercel (1 year).

### Cited Findings

**Cloudflare**
- SWR honored from origin Cache-Control; async revalidation; first request and any request before the origin responds gets stale with cache status UPDATING; afterwards HIT. must-revalidate, proxy-revalidate, s-maxage, no-cache block stale serving (status EXPIRED) when Origin Cache Control is enabled; "Serve stale content while revalidating" in Cache Rules can disable it. Recommended workaround for separate edge/browser TTL: use max-age+SWR and Edge Cache TTL rule, not s-maxage. Page last updated 29 Sep 2026. — [Cloudflare revalidation](https://developers.cloudflare.com/cache/concepts/revalidation/)
- SIE triggers only on 500/502/503/504; 404 not an error; status codes not customizable; both SWR and SIE are ignored when Always Online is enabled; neither supported with Cache API cache.match/put; s-maxage disables SWR; with OCC off, must-revalidate is ignored and stale is served; no maximum values documented for any of max-age, s-maxage, SWR, SIE. — [Cloudflare Cache-Control](https://developers.cloudflare.com/cache/concepts/cache-control/)
- Smart Edge Revalidation: if origin sends no ETag/Last-Modified, Cloudflare uses cache-store time as Last-Modified. — [Cloudflare revalidation](https://developers.cloudflare.com/cache/concepts/revalidation/)
- Older default (CDN Planet, last updated 10 Nov 2022): Cloudflare does not serve stale when origin unreachable, returns 52x (521/522) errors. — [CDN Planet](https://www.cdnplanet.com/guides/serve-stale/) (dated; now partially superseded by documented SIE)
- Cloudflare's docs did not document request coalescing for SWR in the pages fetched.

**Fastly**
- SWR and SIE both start when max-age expires (not sequentially); SWR takes precedence while active; if SWR >= SIE, SIE never applies. Example in docs: max-age=300, SWR=60, SIE=86400. — [Fastly stale docs](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale/)
- SIE is blocking (no async revalidation). Request collapsing: one leader fetches; during SWR leader and followers get stale immediately; on failed SIE fallback the leader gets the actual error (or after-send custom error) and followers get a `RequestCollapse` error code. — same source
- 5xx is a valid HTTP response: CDN VCL `vcl_fetch` runs, `stale.exists` is true only within the SIE window and you must `return(deliver_stale)`; in Compute a 5xx counts as success and, if cacheable, replaces the stale object unless the after-send hook returns an error. — same source
- Failed SWR fetch: stale object stays in cache and revalidation retries until SWR window ends. Eviction can drop objects before their windows (large/rarely requested). Expired content cannot be used by VCL as fallback. A 304 with no freshness headers whose original TTL came from Expires gets a default 2-minute TTL. — same source
- Soft purge marks stale rather than deleting (recommended); with shielding, a soft-purged shield can pass stale content to an edge POP that caches it as fresh; mitigation: `req.max_stale_while_revalidate = 0s` on shield POPs. Surrogate-Control takes precedence and is stripped; does not support s-maxage. No maximum window documented; C++ SDK does not support these features. — same source

**CloudFront (AWS)**
- Supports SWR and SIE. Stale served for min(directive value, distribution Maximum TTL); after Maximum TTL the stale object is not available regardless of directive. SIE covers origin unreachable or error code "between 500 and 600"; if custom error responses are configured CloudFront tries stale first, then the custom error page. — [AWS CloudFront Expiration](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Expiration.html)
- Gotcha: if Minimum TTL > 0 and the origin sends no-cache/no-store/private, CloudFront still caches for min TTL, and if origin is unreachable and min or max TTL > 0 it serves the previously fetched object; adding `Cache-Control: stale-if-error=0` avoids that. CloudFront ignores Cache-Control/Pragma in viewer requests; max-age maximum is 100 years; objects can be evicted before expiry. — same source
- Docs note SWR could add unnecessary requests for content that rarely changes; recommend long TTL instead. — same source

**Akamai**
- Property Manager "Serve stale if unable to validate": serves stale when origin unreachable or returns 5xx; other codes do not trigger; TTL resets after serving stale. "Always revalidate with origin" returns 504 instead. must-revalidate/proxy-revalidate in origin headers make this setting ignored; with Honor s-maxage, "Stale objects are not served if s-maxage is present". The page does not mention stale-while-revalidate/stale-if-error by name; header-level support could not be confirmed from primary docs (a CDN Planet snippet said to contact support, attribution unclear). — [Akamai caching](https://techdocs.akamai.com/property-mgr/docs/caching-2)

**Vercel**
- Cacheable function responses need s-maxage (alone, with SWR, or with SWR plus SIE); proxy-revalidate not supported; Vercel's CDN supports stale-if-error. Max cache time 1 year for s-maxage, max-age and SWR; cache times are "best-effort and not guaranteed" and rarely requested assets may be evicted from the regional cache; CDN cache is segmented by region. Without CDN-Cache-Control, Vercel strips s-maxage and SWR before sending to the browser. Cacheable status codes 200, 404, 410, 301, 302, 307, 308; max 10MB (20MB streaming). Vary: Cookie responses are not cached. — [Vercel CDN cache](https://vercel.com/docs/caching/cdn-cache) (last_updated 2026-09-14)

**Varnish (grace / keep)**
- Defaults: default_ttl 120s, default_grace 10s, default_keep 0s; object removed after TTL + grace + keep; keep supports conditional revalidation; lifetimes are set in vcl_backend_response. — [Varnish object lifetimes](https://www.varnish.org/docs/tutorials/object-lifetimes/)
- Varnish parses Cache-Control stale-while-revalidate into grace (2014 patch, per mailing list) but does not natively understand stale-if-error (2021 misc post); Varnish Enterprise stale VMOD reads SIE and sets keep. Whether the 2014 patch merged and current behavior per version not verified. — [varnish-dev 2014 thread](https://varnish-cache.org/lists/pipermail/varnish-dev/2014-June/007861.html), [Varnish Enterprise stale VMOD](https://docs.varnish-software.com/varnish-enterprise/vmods/stale/) (secondary)
- Third-party guide (Netdata): grace hits count in cache_hit so hit ratio/503 rate/latency look healthy during an outage; a 5xx from a background fetch can overwrite the graced object and then be served for its own TTL (commonly 120s), creating a 503 window inside grace; fix `return (abandon)` in vcl_backend_response for background 5xx; grace runway is set by the shortest grace in the working set; extending grace in an incident only affects objects fetched after the VCL change; useful metrics: MAIN.cache_hit_grace (V7+), MAIN.backend_unhealthy, MAIN.s_synth, VBE.*.happy, `varnishlog -i TTL`. Guide undated; written for Varnish 7.x+. — [Netdata Varnish guide](https://www.netdata.cloud/guides/varnish/varnish-grace-masking-backend-failure/) (secondary)

**nginx**
- `proxy_cache_use_stale` default off; params error, timeout, invalid_header, updating, http_500/502/503/504/403/404/429 (match proxy_next_upstream; 429 since 1.11.13); `error` also covers "no upstream can be selected"; http_403/http_404 "never considered unsuccessful attempts" (in proxy_next_upstream context). Cache-Control stale-while-revalidate/stale-if-error are honored since 1.11.10 but at LOWER priority than the directive parameters. — [nginx proxy module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)
- `proxy_cache_background_update` (1.11.10, default off) needs `updating` enabled. `proxy_cache_lock` (1.1.12, default off) serializes only population of NEW cache elements; proxy_cache_lock_timeout default 5s (on expiry the request goes to upstream and its response is NOT cached since 1.7.8); proxy_cache_lock_age default 5s (a further request may be sent if the first has not completed). `proxy_cache_path inactive` default 10m: entries not accessed in that time are removed regardless of freshness (so cold keys have no effective grace). `proxy_cache_revalidate` default off. — same source
- Docs do not say whether `proxy_ignore_headers Cache-Control` also disables the SWR/SIE extensions. — same source

**Squid**
- collapsed_forwarding default off; max_stale part added in Squid 3.2, collapsed forwarding in 3.5 (wiki). SWR began as a Squid 2.6 refresh_pattern option, later replaced by the RFC 5861 header; an ignore-stale-while-revalidate option exists. — [Squid CollapsedForwarding wiki](https://wiki.squid-cache.org/Features/CollapsedForwarding), search snippet (secondary)
- Known bug (Feb 2024, Squid 5.7): origin `max-age=3600, stale-if-error=31536000`, network down, Squid returned 502 TCP_REFRESH_FAIL_ERR instead of stale 200 because default `refresh_pattern max-stale=0` overrode the header; maintainer called it a bug (PR 1664, untested patch); workaround: explicit refresh_pattern max-stale (unit seconds, unlike min/max in minutes) or rely on global `max_stale` (default one week). — [squid-users thread](https://ml-archives.squid-cache.org/squid-users/2024-February/026444.html)

**Apache Traffic Server**
- Not obtained: plugin doc URL 404'd and records.yaml page truncated before the cache sections. See Gaps.

### Inferences
- Windows semantics differ: Fastly SWR and SIE are concurrent from expiry (SIE only matters if longer than SWR); RFC 5861 example treats SIE as measured from staleness too, but CloudFront narrative describes SIE continuing "after SWR" (docs ambiguous).
- Only CloudFront and Vercel document an upper bound tied to platform maximum TTL; everyone else is silent, which means a "7-day SIE" intent may be silently capped or evicted.
- Eviction is the universal unstated bound: Fastly, CloudFront, Vercel all say stale/expired objects may be evicted early, so grace is best-effort, not a guarantee.
- Purge-during-grace: Fastly recommends soft purge; Vercel has invalidate vs delete (see purge page, not fetched); a hard purge destroys the fallback copy (a vendor blog also states this, secondary: [BlazingCDN](https://blog.blazingcdn.com/en-us/cache-control-stale-while-revalidate-cdn-caching)).

### Gaps
- Behavior on origin 4xx vs timeout vs connection reset per CDN not documented except as above (Cloudflare 5xx-only; Akamai unreachable/5xx; Fastly via VCL; CloudFront unreachable/5xx).
- ATS (stale_while_revalidate plugin, open_read_retry, max_stale_age, negative revalidating), Akamai header-level SWR/SIE, Cloudflare/CloudFront request-coalescing during SWR, Varnish purge-vs-grace/ban semantics: not obtained from primary docs.
- Cloudflare Always Online interaction detail beyond "ignored" not researched.

## 4. Age header computation and propagation

### Takeaway
Age is cumulative across caches by design (stacked caches should not double the TTL), but whether each layer correctly propagates and increments it is implementation-dependent; tiered/shielded setups can reset or misreport it, and soft-purged/stale shields can feed stale to the edge as fresh.

### Cited Findings
- RFC 9111 formulas (above): corrected_age_value = age_value + response_delay; current age adds residency; freshness is computed against current age, so an upstream Age eats downstream freshness. — [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html)
- Example (Tim Kadlec 2020): browser max-age 15 min behind CDN with same TTL; CDN reports Age 840s, so browser's remaining lifetime is ~1 min, preventing doubled staleness. — [Tim Kadlec](https://timkadlec.com/remembers/2020/06/prefetching-at-this-age/) (via search snippet; secondary)
- Marfeel docs describe a layered design where an outer layer that serves stale sends a header (`background-fetch="1"`) so inner caches refresh from origin rather than answering with another stale copy, i.e. SWR across tiers needs explicit signalling to avoid stale-on-stale. — [Marfeel](https://www.marfeel.com/docs/touch/caching/cache-headers.html) (secondary)
- Fastly: shield + soft purge can hand stale to an edge that caches it as fresh; custom TTL code at edge and 304s from a shield can do likewise; Age/TTL is not recomputed in that case. — [Fastly](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale/)
- Vercel strips s-maxage/SWR from the browser-bound Cache-Control unless CDN-Cache-Control is set, so downstream browser/CDN freshness cannot see the origin's stale intent. — [Vercel](https://vercel.com/docs/caching/cdn-cache)
- Akamai: serving stale on failed validation resets the object's TTL timer, so Age-based freshness downstream restarts from the reset, i.e. age tracking no longer reflects time since origin generation. — [Akamai](https://techdocs.akamai.com/property-mgr/docs/caching-2)

### Inferences
- End-to-end age breaks wherever a layer (a) rewrites TTL (Akamai reset-on-stale, Fastly 304 default TTL, CloudFront min/max TTL clamping), (b) strips Cache-Control/Age, or (c) revalidates a stale copy successfully with 304 (age restarts) so "age" no longer measures content age. Age measures time since last validation, not since content change.
- Layered SWR windows can add up (edge SWR + shield SWR + browser SWR) because each layer independently serves stale; no standard signal says "do not serve stale to me."

### Gaps
- No primary-source documentation of Age handling for Cloudflare/CloudFront/Varnish/ATS found; no measured study of Age propagation errors found.

## 5. Application/framework caches: the "two-clock" model

### Takeaway
Frameworks expose two (or three) clocks: a soft/refresh clock (serve stale and rebuild in background) and a hard/expire clock (must block). Failure semantics differ: Next.js and Caffeine keep serving the last good value on refresh failure; Rails' race_condition_ttl only extends by a fixed bump.

### Cited Findings
- Next.js `cacheLife` (v16.0.0 stable; docs lastUpdated 2026-09-29): three properties. `stale` = client router cache time (not Cache-Control), sent via `x-nextjs-stale-time`, **minimum 30 seconds enforced**; `revalidate` = after this, next request gets cached content immediately and server regenerates in background; `expire` = after this with no traffic the next request regenerates synchronously; `expire` must be longer than `revalidate`, validated. Presets (stale/revalidate/expire): default 5m/15m/never; seconds 30s/1s/1m; minutes 5m/1m/1h; hours 5m/1h/1d; days 5m/1d/1w; weeks 5m/1w/30d; max 5m/30d/1y. — [Next.js cacheLife](https://nextjs.org/docs/app/api-reference/functions/cacheLife)
- Next.js cacheLife gotchas: `revalidate: 0` or `expire` < 5 minutes is excluded from prerenders ("dynamic hole"); `stale` < 30s excluded from prerender; nested `use cache` without explicit cacheLife inherits the shortest inner lifetime (silent shortening; Next throws during prerender for short-lived nested); omitted properties inherit from `default`; revalidateTag/revalidatePath/updateTag/refresh from a Server Action clears the whole client cache bypassing stale time; `"use cache"` in-memory default does not persist across requests in serverless (use `use cache: remote`). — [Next.js cacheLife](https://nextjs.org/docs/app/api-reference/functions/cacheLife)
- Next.js ISR (docs lastUpdated 2026-10-15): after `revalidate` seconds the next request still gets stale page, regeneration runs in background, replaced on success; "If an error is thrown while attempting to revalidate data, the last successfully generated data will continue to be served from the cache. On the next subsequent request, Next.js will retry"; `revalidatePath` only invalidates and regeneration happens on the next request (no eager regeneration in App Router); with multiple instances the default filesystem cache is per-instance and on-demand revalidation only invalidates the receiving instance; background regeneration runs on the instance that got the triggering request and counts as extra compute on per-request-billing platforms; multiple fetches with different revalidate use the lowest; revalidate time 0 or no-store makes route dynamic; header `x-nextjs-cache` values HIT/STALE/MISS/REVALIDATED; ISR only on Node runtime. Docs recommend high revalidate (1 hour not 1 second). — [Next.js ISR guide](https://nextjs.org/docs/app/guides/incremental-static-regeneration)
- Caffeine `refreshAfterWrite` vs `expireAfterWrite`: refresh loads async, old value still returned meanwhile; refresh is lazy ("only actually initiated when the entry is queried"); if never queried after eligibility, it expires; example 5 min expire + 1 min refresh; "If an exception is thrown while refreshing then the old value is kept and the exception is logged" (swallowed, so invisible without log monitoring); `refresh(K)` dedupes in-flight; default refresh executor ForkJoinPool.commonPool(); refreshing does not reset the expiration timer when combined with expireAfterWrite. — [Caffeine Refresh wiki](https://github.com/ben-manes/caffeine/wiki/Refresh)
- Rails `race_condition_ttl`: expired value can be reused for N seconds while a new value generates; first process to find expiry bumps the expiration by N before regenerating; total lifetime expires_in + race_condition_ttl; "If the first process errors out ... another process can try to generate a new value after the extended time window has elapsed." A blog post notes it cannot solve a truly simultaneous dogpile. — [Rails Store API](https://api.rubyonrails.org/classes/ActiveSupport/Cache/Store.html), [DEV post](https://dev.to/lazypro/solving-dogpile-effect-55og) (secondary)
- Generic pattern: store soft-expiry and hard-expiry timestamps; serve stale between them while one caller refreshes; pair with singleflight and TTL jitter. — [Velobot wiki](https://velobot-wiki.pages.dev/article/software/cache-stampede-singleflight-swr-playbook/) (secondary)

### Inferences
- Next.js `stale` is a third clock (client router) unrelated to HTTP SWR; developers conflating it with CDN stale-while-revalidate is a likely source of confusion.
- Caffeine's silent refresh failure plus an unreachable origin means a value can be served up to expireAfterWrite regardless of the failure, with no signal except logs; there is no stale-if-error budget separate from expire.
- Per-instance ISR caches plus background regeneration mean N instances = N independent clocks and N origin refreshes.

### Gaps
- Django cache framework, Spring Cache abstraction, and Vercel Data Cache (`fetch` revalidate/tags semantics, stale behavior on regeneration failure): no primary-source docs fetched. Prior knowledge (not cited): Django's cache API has a single timeout and no native SWR; Spring's Cache abstraction defines no TTL (provider-specific). Verify before citing.

## 6. Documented incidents and failure modes (stale/grace masking or causing problems)

### Takeaway
I did not find a named, dated public postmortem where a stale-serving window caused or masked an outage. What exists are vendor/practitioner descriptions of failure modes and one concrete mailing-list bug.

### Cited Findings
- Squid 5.7 stale-if-error bug (Feb 2024): SIE header silently overridden by default refresh_pattern max-stale=0, producing 502s during an outage when stale content was expected. — [squid-users](https://ml-archives.squid-cache.org/squid-users/2024-February/026444.html)
- Varnish: background fetch returning 5xx can overwrite the graced object and the error is then served for its TTL (commonly 120s); grace hits count as cache hits so dashboards stay green while the origin is down; once grace expires on popular objects hit rate can fall from ~97% to near zero within minutes. — [Netdata](https://www.netdata.cloud/guides/varnish/varnish-grace-masking-backend-failure/) (secondary, undated)
- Vendor blog (secondary): a long SIE window plus a healthy edge hit ratio can keep user-visible error rate near zero during a multi-hour origin outage; recommends alerting on origin 5xx and revalidation failure counts, not edge status; a hard purge during an incident can destroy the fallback copy. — [BlazingCDN](https://blog.blazingcdn.com/en-us/cache-control-stale-while-revalidate-cdn-caching)
- CloudFront min-TTL gotcha: no-cache/no-store/private objects are cached and served on origin failure when min TTL > 0 (documented, requires `stale-if-error=0` to opt out). — [AWS](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Expiration.html)
- Fastly shielding: soft purge on a shield can propagate stale to edge as fresh. — [Fastly](https://www.fastly.com/documentation/guides/concepts/edge-state/cache/stale/)
- Chromium trial concern: SWR can leave stale subresources out of sync with other resources in the page (raised on blink-dev; not borne out by trial complaints). — [blink-dev](https://groups.google.com/a/chromium.org/g/blink-dev/c/rspPrQHfFkI/m/c5j3xJQRDAAJ)

### Inferences
- The recurring failure modes: (1) observability masking (stale hits count as hits); (2) error responses overwriting good stale entries; (3) config precedence surprises (Squid refresh_pattern, nginx directive vs header priority, CloudFront min TTL, CDN max TTL caps); (4) purge destroying fallback; (5) tier interactions (shield/edge/browser stale stacking); (6) best-effort eviction making grace non-guaranteed; (7) SIE masks long outages from users but also from alerting.

### Gaps
- No primary-source named production postmortems found (searches for postmortems returned vendor blogs and docs). Candidates not investigated: HN threads, GitHub issues on Next.js ISR stale pages, Fastly/Cloudflare public incident reports mentioning serve-stale.
- Cloudflare, CloudFront request coalescing during SWR; Django/Spring/Vercel Data Cache; ATS; Safari support; per-CDN origin timeout/reset/4xx behavior beyond table above.
