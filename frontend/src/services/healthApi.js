import axios from 'axios'
import {
  EXPRESS_LIVENESS_TIMEOUT_MS,
  MARKET_READINESS_TIMEOUT_MS,
  getApiBaseUrl,
} from './apiRetry.js'

const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
})

/**
 * Queries Express gateway liveness without waiting on upstream market-service.
 * @returns {Promise<{ payload: object, latencyMs: number }>}
 */
export async function fetchExpressLive({
  timeoutMs = EXPRESS_LIVENESS_TIMEOUT_MS,
  signal,
} = {}) {
  const startedAt = performance.now()
  const response = await apiClient.get('/api/health/live', {
    timeout: timeoutMs,
    signal,
    headers: { 'Cache-Control': 'no-cache' },
  })
  const latencyMs = Math.max(1, Math.round(performance.now() - startedAt))
  return {
    payload: response.data,
    latencyMs,
  }
}

/**
 * Queries the dedicated market-service readiness endpoint through Express.
 * @returns {Promise<{ payload: object, latencyMs: number }>}
 */
export async function fetchMarketServiceHealth({
  timeoutMs = MARKET_READINESS_TIMEOUT_MS,
  signal,
} = {}) {
  const startedAt = performance.now()
  const response = await apiClient.get('/api/health/market', {
    timeout: timeoutMs,
    signal,
    headers: { 'Cache-Control': 'no-cache' },
  })
  const latencyMs = Math.max(1, Math.round(performance.now() - startedAt))
  return {
    payload: response.data,
    latencyMs,
  }
}

/**
 * Queries the combined backend health-check endpoint and records round-trip latency.
 * @returns {Promise<{ payload: object, latencyMs: number }>}
 */
export async function fetchBackendHealth({
  timeoutMs = MARKET_READINESS_TIMEOUT_MS,
  signal,
} = {}) {
  const startedAt = performance.now()
  const response = await apiClient.get('/api/health', {
    timeout: timeoutMs,
    signal,
    headers: { 'Cache-Control': 'no-cache' },
  })
  const latencyMs = Math.max(1, Math.round(performance.now() - startedAt))
  return {
    payload: response.data,
    latencyMs,
  }
}
