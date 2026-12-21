
import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'

import {
    saveMarketCache,
    readMarketCache,
    clearMarketCache,
} from '../src/services/marketCache.js'

const PREFIX = 'signalguard_market_v1:'
const KEY = `${PREFIX}RELIANCE.NS:1mo:1d`

const sampleData = {
    history: {
        bars: [{ close: 100, volume: 5000 }],
    },
    info: { symbol: 'RELIANCE.NS' },
    news: { articles: [] },
}

beforeEach(() => {
    const storage = new Map()

    Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: {
            get length() {
                return storage.size
            },
            key: (index) => [...storage.keys()][index] ?? null,
            getItem: (key) => storage.get(key) ?? null,
            setItem: (key, value) => storage.set(key, String(value)),
            removeItem: (key) => storage.delete(key),
            clear: () => storage.clear(),
        },
    })
})

test('Market cache saves and retrieves valid data', () => {
    assert.equal(
        saveMarketCache('RELIANCE.NS', '1mo', '1d', sampleData),
        true
    )

    const result = readMarketCache('RELIANCE.NS', '1mo', '1d')

    assert.equal(result.cached, true)
    assert.deepEqual(result.history, sampleData.history)
    assert.deepEqual(result.info, sampleData.info)
    assert.deepEqual(result.news, sampleData.news)
    assert.ok(Number.isFinite(result.cachedAt))
})

test('Missing cache returns null', () => {
    assert.equal(
        readMarketCache('INFY.NS', '6mo', '1d'),
        null
    )
})

test('Empty market history is not cached', () => {
    assert.equal(
        saveMarketCache('RELIANCE.NS', '1mo', '1d', {
            history: { bars: [] },
        }),
        false
    )
})

test('Expired cache is removed after 24 hours', () => {
    saveMarketCache('RELIANCE.NS', '1mo', '1d', sampleData)

    const entry = JSON.parse(localStorage.getItem(KEY))

    entry.savedAt = Date.now() - 25 * 60 * 60 * 1000

    localStorage.setItem(KEY, JSON.stringify(entry))

    assert.equal(
        readMarketCache('RELIANCE.NS', '1mo', '1d'),
        null
    )

    assert.equal(localStorage.getItem(KEY), null)
})

test('Symbols, periods and intervals use separate caches', () => {
    saveMarketCache('RELIANCE.NS', '1mo', '1d', sampleData)

    assert.equal(
        readMarketCache('TCS.NS', '1mo', '1d'),
        null
    )

    assert.equal(
        readMarketCache('RELIANCE.NS', '1y', '1d'),
        null
    )

    assert.equal(
        readMarketCache('RELIANCE.NS', '1mo', '1h'),
        null
    )
})

test('Corrupted cache is handled safely', () => {
    localStorage.setItem(KEY, 'invalid-json')

    assert.equal(
        readMarketCache('RELIANCE.NS', '1mo', '1d'),
        null
    )
})

test('Clear cache preserves unrelated localStorage data', () => {
    saveMarketCache('RELIANCE.NS', '1mo', '1d', sampleData)
    saveMarketCache('TCS.NS', '1y', '1d', sampleData)

    localStorage.setItem('user-preferences', 'dark')

    clearMarketCache()

    assert.equal(localStorage.length, 1)
    assert.equal(
        localStorage.getItem('user-preferences'),
        'dark'
    )
})

test('Unavailable storage is handled safely', () => {
    localStorage.setItem = () => {
        throw new Error('Storage unavailable')
    }

    localStorage.getItem = () => {
        throw new Error('Storage unavailable')
    }

    assert.equal(
        saveMarketCache('RELIANCE.NS', '1mo', '1d', sampleData),
        false
    )

    assert.equal(
        readMarketCache('RELIANCE.NS', '1mo', '1d'),
        null
    )
})
