# localStorage quota research — Wayfinder ticket #77

## Question

What are the per-origin localStorage quota/size limits in Chrome, Firefox, Safari, and Edge, and how much headroom remains for custom flashcard sets + progress given that `public/data/hsk.json` is 6,586 bytes (55 words) and current progress storage (`zhong_progress|...`) is minimal?

## Bottom line

**localStorage is effectively capped at ~5 MiB per origin in all four major browsers.** That cap is separate from (and far smaller than) the much larger per-origin quota applied to IndexedDB/Cache/OPFS. Headroom for custom sets + progress is therefore roughly **5 MiB minus current usage (~5.2 MB available)**, which is ample for typical custom flashcard sets; a single very large bulk import could approach it, so writes should be wrapped in try/catch and monitored via `navigator.storage.estimate()`.

## Per-browser localStorage limits (primary sources)

| Browser | Enforced localStorage limit (per origin) | What happens when exceeded | Source |
|---|---|---|---|
| Chrome / Edge (Chromium) | ~5 MiB usable (source constant `kPerStorageAreaQuota = 10 MiB`, charged at 2 bytes per UTF-16 code unit → ~5,242,880 characters) | `QuotaExceededError` on `setItem` | MDN Storage quotas [1]; Chromium source-level constants [2] |
| Firefox | 5 MiB (`dom.storage.default_quota = 5 × 1024 KiB`, UTF-16 code units) | `QuotaExceededError` on `setItem` | MDN Storage quotas [1]; OpenPWA [3] |
| Safari (WebKit) | 5 MB (`localStorageQuotaInBytes = 5 MB`, actual bytes; ~5.24 M ASCII chars, ~2.6 M once any string is non-Latin-1) | `QuotaExceededError` on `setItem` | MDN Storage quotas [1]; WebKit storage policy [4] |

Important nuance: MDN's "10 MiB maximum" means **5 MiB for localStorage + 5 MiB for sessionStorage**, each area getting its own full budget — they do not share one 5 MiB pool [1]. The much larger per-origin quotas often quoted (Chromium ~60% of disk, Firefox smaller of 10% of disk / 10 GiB per site group, Safari 17+ ~60% of disk for browser apps / ~15% for embedded WebViews) apply to IndexedDB/Cache/OPFS, **not** to localStorage. In Chrome and Safari localStorage usage does not even appear in `navigator.storage.estimate()` [2].

## Headroom calculation for this app

- localStorage quota per origin: **~5 MiB = 5,242,880 bytes**.
- `public/data/hsk.json` = **6,586 bytes** (55 words, ~120 bytes/word). This is a static asset served over the network; it consumes **0 bytes of localStorage**. It is only a scale reference: 55 words ≈ 6.6 KB.
- Current progress storage: key `zhong_progress|{wordId}|{skillType}`, value a `ProgressEntry` (~150–200 bytes JSON). For all 55 HSK words × 3 skills fully reviewed that is ~165 entries × ~180 bytes ≈ **~30 KB worst case**; real usage is far lower because most words are not reviewed in every skill.

**Available headroom ≈ 5,242,880 − current usage ≈ ~5.2 MB.** At ~120 bytes/word-equivalent, that is room on the order of **tens of thousands of custom flashcard entries** before hitting the localStorage cap. Custom sets + progress are comfortably within quota for typical use.

## Recommendations

1. Wrap every `localStorage.setItem` in `try/catch` for `QuotaExceededError`.
2. Use `navigator.storage.estimate()` to monitor origin usage/quota and surface a clear message when approaching the cap.
3. If custom sets need to exceed ~5 MiB, migrate that data off localStorage (IndexedDB via a storage-key-scoped quota, or server sync) rather than raising the localStorage cap, which cannot be raised per-site.

## Sources

[1] MDN, "Storage quotas and eviction criteria" — https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria  
[2] Frontend Master, "Offline First: The Durable Outbox" (source-level verification of Chrome/Firefox/Safari constants) — https://allahabadi.dev/frontend-system-design/state-data/offline-first/  
[3] OpenPWA, "localStorage and sessionStorage" — https://openpwa.net/reference/storage/localstorage/  
[4] WebKit, "Updates to Storage Policy" — https://webkit.org/blog/14403/updates-to-storage-policy/
