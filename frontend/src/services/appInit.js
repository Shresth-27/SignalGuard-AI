import {
  ANALYSIS_STATUS_TIMEOUT_MS,
  EXPRESS_LIVENESS_TIMEOUT_MS,
  INITIALIZATION_DEADLINE_MS,
  MARKET_READINESS_TIMEOUT_MS,
  isAbortOrCancelError,
  retryWithBackoff,
} from './apiRetry.js'

/**
 * Coordinates Express gateway liveness, Python market-service readiness,
 * and Gnani AI configuration into independent status checks within a single
 * bounded initialization deadline.
 */
export async function initializeBackendServices({
  fetchExpressLive,
  fetchMarketReadiness,
  fetchAiStatus,
  signal,
  deadlineMs = INITIALIZATION_DEADLINE_MS,
  expressMaxAttempts = 5,
  marketMaxAttempts = 5,
  expressTimeoutMs = EXPRESS_LIVENESS_TIMEOUT_MS,
  marketTimeoutMs = MARKET_READINESS_TIMEOUT_MS,
  aiTimeoutMs = ANALYSIS_STATUS_TIMEOUT_MS,
  baseDelayMs = 800,
  maxDelayMs = 6000,
  onProgress = null,
  nowFn = () => Date.now(),
  sleepFn,
  randomFn,
}) {
  const deadlineAt = nowFn() + deadlineMs

  let expressResult
  try {
    expressResult = await retryWithBackoff(
      ({ timeoutMs, signal: attemptSignal }) =>
        fetchExpressLive({ timeoutMs, signal: attemptSignal }),
      {
        maxAttempts: expressMaxAttempts,
        baseDelayMs,
        maxDelayMs,
        perAttemptTimeoutMs: expressTimeoutMs,
        deadlineAt,
        signal,
        nowFn,
        sleepFn,
        randomFn,
        onRetry: ({ attempt, maxAttempts }) => {
          onProgress?.({
            phase: 'waking-express',
            health: {
              status: 'checking',
              stage: 'waking-express',
              attempt: attempt + 1,
              maxAttempts,
              latencyMs: null,
              payload: null,
              errorMessage: '',
            },
          })
        },
      }
    )
  } catch (error) {
    if (isAbortOrCancelError(error) && signal?.aborted) {
      return { aborted: true, readyForMarketData: false }
    }

    const message =
      error?.response?.data?.message ||
      error?.message ||
      'Express API gateway did not respond within the initialization window.'

    return {
      aborted: false,
      readyForMarketData: false,
      health: {
        status: 'error',
        stage: 'express-offline',
        latencyMs: null,
        payload: null,
        errorMessage: message,
      },
      ai: {
        status: 'unavailable',
        configured: false,
        provider: 'Gnani AI',
        model: 'evon-v3.5',
        errorMessage: 'Express API gateway unavailable.',
      },
    }
  }

  const expressPayload = expressResult?.payload || {}
  const expressLatencyMs = expressResult?.latencyMs ?? null

  onProgress?.({
    phase: 'checking-market',
    health: {
      status: 'checking',
      stage: 'checking-market',
      latencyMs: expressLatencyMs,
      payload: expressPayload,
      errorMessage: '',
    },
  })

  const marketPromise = retryWithBackoff(
    ({ timeoutMs, signal: attemptSignal }) =>
      fetchMarketReadiness({ timeoutMs, signal: attemptSignal }),
    {
      maxAttempts: marketMaxAttempts,
      baseDelayMs,
      maxDelayMs,
      perAttemptTimeoutMs: marketTimeoutMs,
      deadlineAt,
      signal,
      nowFn,
      sleepFn,
      randomFn,
      shouldRetryResult: (res) => res?.payload?.marketService?.status !== 'online',
      onRetry: ({ attempt, maxAttempts }) => {
        onProgress?.({
          phase: 'waking-market',
          health: {
            status: 'checking',
            stage: 'waking-market',
            attempt: attempt + 1,
            maxAttempts,
            latencyMs: expressLatencyMs,
            payload: expressPayload,
            errorMessage: '',
          },
        })
      },
    }
  )

  const aiPromise = retryWithBackoff(
    ({ timeoutMs, signal: attemptSignal }) =>
      fetchAiStatus({ timeoutMs, signal: attemptSignal }),
    {
      maxAttempts: 2,
      baseDelayMs: 500,
      maxDelayMs: 1500,
      perAttemptTimeoutMs: aiTimeoutMs,
      deadlineAt,
      signal,
      nowFn,
      sleepFn,
      randomFn,
    }
  )

  const [marketOutcome, aiOutcome] = await Promise.allSettled([marketPromise, aiPromise])

  if (signal?.aborted) {
    return { aborted: true, readyForMarketData: false }
  }

  let aiState
  if (aiOutcome.status === 'fulfilled') {
    const aiData = aiOutcome.value || {}
    const configured = aiData.configured === true
    aiState = {
      status: configured ? 'configured' : 'not-configured',
      configured,
      provider: aiData.provider || 'Gnani AI',
      model: aiData.model || 'evon-v3.5',
      agents: aiData.agents || [],
      payload: aiData,
      errorMessage: configured ? '' : 'AI Service Not Configured',
    }
  } else {
    aiState = {
      status: 'unavailable',
      configured: false,
      provider: 'Gnani AI',
      model: 'evon-v3.5',
      agents: [],
      payload: null,
      errorMessage: aiOutcome.reason?.message || 'Unable to verify AI configuration',
    }
  }

  let marketServicePayload = {
    status: 'offline',
    message: 'Python market-data service not reachable',
  }
  let marketLatencyMs = expressLatencyMs

  if (marketOutcome.status === 'fulfilled') {
    marketServicePayload = marketOutcome.value?.payload?.marketService || marketServicePayload
    marketLatencyMs = marketOutcome.value?.latencyMs ?? expressLatencyMs
  } else {
    marketServicePayload = {
      status: 'offline',
      message:
        marketOutcome.reason?.message ||
        'Python market-data service did not respond in time.',
    }
  }

  const marketOnline = marketServicePayload?.status === 'online'
  const combinedPayload = {
    ...expressPayload,
    marketService: marketServicePayload,
  }

  const healthState = {
    status: 'connected',
    stage: marketOnline ? 'ready' : 'market-offline',
    latencyMs: marketLatencyMs,
    payload: combinedPayload,
    errorMessage: marketOnline
      ? ''
      : marketServicePayload?.message || 'Python market-data service offline.',
  }

  return {
    aborted: false,
    readyForMarketData: marketOnline,
    health: healthState,
    ai: aiState,
  }
}
