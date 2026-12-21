const CACHE_PREFIX = 'signalguard_market_v1:'
const MAX_CACHE_AGE = 24 * 60 * 60 * 1000

function getCacheKey(symbol, period, interval) {
    return `${CACHE_PREFIX}${symbol}:${period}:${interval}`
}

export function saveMarketCache(
    symbol,
    period,
    interval,
    data
) {
    try {
        if (!data?.history?.bars?.length) return false

        const entry = {
            symbol,
            period,
            interval,
            savedAt: Date.now(),
            data: {
                history: data.history,
                info: data.info ?? null,
                news: data.news ?? null,
                volume: data.volume ?? null,
            },
        }

        localStorage.setItem(
            getCacheKey(symbol, period, interval),
            JSON.stringify(entry)
        )

        return true
    } catch {
        return false
    }
}

export function readMarketCache(
    symbol,
    period,
    interval
) {
    try {
        const key = getCacheKey(symbol, period, interval)
        const raw = localStorage.getItem(key)

        if (!raw) return null

        const entry = JSON.parse(raw)
        const age = Date.now() - entry.savedAt

        if (
            !Number.isFinite(age) ||
            age < 0 ||
            age > MAX_CACHE_AGE ||
            !entry.data?.history?.bars?.length
        ) {
            localStorage.removeItem(key)
            return null
        }

        return {
            ...entry.data,
            cached: true,
            cachedAt: entry.savedAt,
            cacheAgeMs: age,
        }
    } catch {
        return null
    }
}

export function clearMarketCache() {
    try {
        for (let i = localStorage.length - 1; i >= 0; i--) {
            const key = localStorage.key(i)

            if (key?.startsWith(CACHE_PREFIX)) {
                localStorage.removeItem(key)
            }
        }
    } catch {
        // Storage unavailable
    }
}