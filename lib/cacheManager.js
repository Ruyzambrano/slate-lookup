const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export async function fetchWithCache(rawCacheKey, fetcherFn, { forceRefresh = false, ttlMs = DEFAULT_TTL_MS } = {}) {
  const cacheKey = rawCacheKey.trim().toLowerCase();

  if (!forceRefresh) {
    const cached = await chrome.storage.local.get(cacheKey);
    if (cached[cacheKey]) {
      const { data, timestamp } = cached[cacheKey];
      if (Date.now() - timestamp < ttlMs) {
        return { data, fromCache: true, error: null };
      }
    }
  }

  try {
    const freshData = await fetcherFn();

    await chrome.storage.local.set({
      [cacheKey]: { data: freshData, timestamp: Date.now() }
    });

    return { data: freshData, fromCache: false, error: null };
  } catch (err) {
    return {
      data: null,
      fromCache: false,
      error: {
        status: err.status || 500,
        message: err.status === 429
          ? 'Companies House API rate limit hit (600 req / 5 min). Please wait a moment.'
          : err.message || 'Failed to fetch company data.'
      }
    };
  }
}