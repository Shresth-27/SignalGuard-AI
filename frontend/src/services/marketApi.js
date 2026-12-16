import axios from 'axios'
import {
  AGENT_DEBATE_TIMEOUT_MS,
  ANALYSIS_STATUS_TIMEOUT_MS,
  MARKET_REQUEST_TIMEOUT_MS,
  getApiBaseUrl,
  isAbortOrCancelError,
  retryWithBackoff,
} from './apiRetry.js'

const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: MARKET_REQUEST_TIMEOUT_MS,
})

function extractApiError(error) {
  if (isAbortOrCancelError(error)) {
    const cancelErr = new Error(error.message || 'Request cancelled')
    cancelErr.name = error.name || 'CanceledError'
    cancelErr.code = error.code || 'ERR_CANCELED'
    cancelErr.isCanceled = true
    return cancelErr
  }

  const message =
    error?.response?.data?.message ||
    error?.message ||
    'Market data request failed'
  const code = error?.response?.data?.code || error?.code || 'REQUEST_FAILED'
  const status = error?.response?.status || 0
  const err = new Error(message)
  err.code = code
  err.status = status
  return err
}

function getWithBoundedRetry(url, config = {}, retryOptions = {}) {
  const { signal, timeout = MARKET_REQUEST_TIMEOUT_MS, ...restConfig } = config
  const { maxAttempts = 2, baseDelayMs = 900, maxDelayMs = 3000 } = retryOptions

  return retryWithBackoff(
    ({ timeoutMs, signal: attemptSignal }) =>
      apiClient
        .get(url, {
          ...restConfig,
          timeout: timeoutMs,
          signal: attemptSignal,
        })
        .then((res) => res.data),
    {
      maxAttempts,
      baseDelayMs,
      maxDelayMs,
      perAttemptTimeoutMs: timeout,
      signal,
    }
  )
}

export async function searchMarketSymbols(query, indianOnly = true, options = {}) {
  try {
    return await getWithBoundedRetry('/api/market/search', {
      params: { q: query, indian_only: indianOnly, limit: 10 },
      signal: options.signal,
    })
  } catch (error) {
    throw extractApiError(error)
  }
}

export async function fetchMarketHistory(
  symbol,
  period = '1mo',
  interval = '1d',
  options = {}
) {
  try {
    return await getWithBoundedRetry('/api/market/history', {
      params: { symbol, period, interval },
      signal: options.signal,
    })
  } catch (error) {
    throw extractApiError(error)
  }
}

export async function fetchMarketVolume(
  symbol,
  period = '1mo',
  interval = '1d',
  options = {}
) {
  try {
    return await getWithBoundedRetry('/api/market/volume', {
      params: { symbol, period, interval },
      signal: options.signal,
    })
  } catch (error) {
    throw extractApiError(error)
  }
}

export async function fetchCompanyInfo(symbol, options = {}) {
  try {
    return await getWithBoundedRetry('/api/market/info', {
      params: { symbol },
      signal: options.signal,
    })
  } catch (error) {
    throw extractApiError(error)
  }
}

export async function fetchMarketNews(symbol, limit = 8, options = {}) {
  try {
    return await getWithBoundedRetry('/api/market/news', {
      params: { symbol, limit },
      signal: options.signal,
    })
  } catch (error) {
    throw extractApiError(error)
  }
}

export async function fetchEvidencePacket(symbol, options = {}) {
  try {
    return await getWithBoundedRetry('/api/evidence/retrieve', {
      params: { symbol },
      signal: options.signal,
    })
  } catch (error) {
    throw extractApiError(error)
  }
}

export async function submitJudgeEventContext(payload, options = {}) {
  try {
    const response = await apiClient.post('/api/analysis/event-context', payload, {
      timeout: MARKET_REQUEST_TIMEOUT_MS,
      signal: options.signal,
    })
    return response.data
  } catch (error) {
    throw extractApiError(error)
  }
}

// Gnani AI configuration status (no AI credits consumed)
export async function fetchAnalysisStatus(options = {}) {
  try {
    const timeout = options.timeoutMs || ANALYSIS_STATUS_TIMEOUT_MS
    return await getWithBoundedRetry(
      '/api/analysis/status',
      {
        timeout,
        signal: options.signal,
        headers: { 'Cache-Control': 'no-cache' },
      },
      { maxAttempts: options.maxAttempts ?? 2, baseDelayMs: 500, maxDelayMs: 1500 }
    )
  } catch (error) {
    throw extractApiError(error)
  }
}

// Multi-agent research debate (non-retried, fails fast on GNANI_NOT_CONFIGURED)
export async function runAgentDebate(payload, options = {}) {
  try {
    const response = await apiClient.post('/api/analysis/debate', payload, {
      timeout: AGENT_DEBATE_TIMEOUT_MS,
      signal: options.signal,
    })
    return response.data
  } catch (error) {
    throw extractApiError(error)
  }
}
