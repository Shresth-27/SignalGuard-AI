import axios from 'axios'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || ''

const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 18000,
})

function extractApiError(error) {
  const message =
    error?.response?.data?.message ||
    error?.message ||
    'Market data request failed'
  const code = error?.response?.data?.code || 'REQUEST_FAILED'
  const status = error?.response?.status || 0
  const err = new Error(message)
  err.code = code
  err.status = status
  return err
}

export async function searchMarketSymbols(query, indianOnly = true) {
  try {
    const response = await apiClient.get('/api/market/search', {
      params: { q: query, indian_only: indianOnly, limit: 10 },
    })
    return response.data
  } catch (error) {
    throw extractApiError(error)
  }
}

export async function fetchMarketHistory(symbol, period = '1mo', interval = '1d') {
  try {
    const response = await apiClient.get('/api/market/history', {
      params: { symbol, period, interval },
    })
    return response.data
  } catch (error) {
    throw extractApiError(error)
  }
}

export async function fetchMarketVolume(symbol, period = '1mo', interval = '1d') {
  try {
    const response = await apiClient.get('/api/market/volume', {
      params: { symbol, period, interval },
    })
    return response.data
  } catch (error) {
    throw extractApiError(error)
  }
}

export async function fetchCompanyInfo(symbol) {
  try {
    const response = await apiClient.get('/api/market/info', {
      params: { symbol },
    })
    return response.data
  } catch (error) {
    throw extractApiError(error)
  }
}

export async function fetchMarketNews(symbol, limit = 8) {
  try {
    const response = await apiClient.get('/api/market/news', {
      params: { symbol, limit },
    })
    return response.data
  } catch (error) {
    throw extractApiError(error)
  }
}

export async function fetchEvidencePacket(symbol) {
  try {
    const response = await apiClient.get('/api/evidence/retrieve', {
      params: { symbol },
    })
    return response.data
  } catch (error) {
    throw extractApiError(error)
  }
}

export async function submitJudgeEventContext(payload) {
  try {
    const response = await apiClient.post('/api/analysis/event-context', payload)
    return response.data
  } catch (error) {
    throw extractApiError(error)
  }
}

// Gemini AI configuration status
export async function fetchAnalysisStatus() {
  try {
    const response = await apiClient.get('/api/analysis/status')
    return response.data
  } catch (error) {
    throw extractApiError(error)
  }
}

// Multi-agent research debate
export async function runAgentDebate(payload) {
  try {
    const response = await apiClient.post(
      '/api/analysis/debate',
      payload,
      { timeout: 120000 }
    )
    return response.data
  } catch (error) {
    throw extractApiError(error)
  }
}