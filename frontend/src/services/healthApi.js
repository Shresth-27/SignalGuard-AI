import axios from 'axios'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || ''

const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 5000,
})

/**
 * Queries the backend health-check endpoint and records round-trip latency.
 * @returns {Promise<{ payload: object, latencyMs: number }>}
 */
export async function fetchBackendHealth() {
  const startedAt = performance.now()
  const response = await apiClient.get('/api/health')
  const latencyMs = Math.max(1, Math.round(performance.now() - startedAt))
  return {
    payload: response.data,
    latencyMs,
  }
}
