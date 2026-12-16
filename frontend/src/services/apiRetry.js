export const INITIALIZATION_DEADLINE_MS = 90000
export const EXPRESS_LIVENESS_TIMEOUT_MS = 12000
export const MARKET_PROBE_BACKEND_TIMEOUT_MS = 10000
export const MARKET_READINESS_TIMEOUT_MS = 15000
export const MARKET_BACKEND_REQUEST_TIMEOUT_MS = 40000
export const MARKET_REQUEST_TIMEOUT_MS = 48000
export const ANALYSIS_STATUS_TIMEOUT_MS = 12000
export const AGENT_DEBATE_TIMEOUT_MS = 180000

const RETRYABLE_HTTP_STATUSES = new Set([408, 502, 503, 504])
const NON_RETRYABLE_CODES = new Set(['GNANI_NOT_CONFIGURED', 'DEBATE_RATE_LIMIT'])

export function normalizeBaseUrl(rawUrl) {
  return String(rawUrl || '').trim().replace(/\/+$/, '')
}

export function getApiBaseUrl() {
  const raw =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.VITE_API_BASE_URL
      : ''
  return normalizeBaseUrl(raw)
}

export function isAbortOrCancelError(error) {
  if (!error) return false
  return (
    error.name === 'AbortError' ||
    error.name === 'CanceledError' ||
    error.code === 'ERR_CANCELED'
  )
}

export function isTransientApiError(error, callerSignal = null) {
  if (!error || callerSignal?.aborted) {
    return false
  }

  if (
    error.name === 'TimeoutError' ||
    error.code === 'ECONNABORTED' ||
    error.code === 'ETIMEDOUT' ||
    error?.cause?.code === 'ECONNABORTED'
  ) {
    return true
  }

  if (isAbortOrCancelError(error)) {
    return false
  }

  const responseCode = error?.response?.data?.code || error?.code
  if (NON_RETRYABLE_CODES.has(responseCode)) {
    return false
  }

  const status = error?.response?.status ?? error?.status
  if (typeof status === 'number' && status > 0) {
    return RETRYABLE_HTTP_STATUSES.has(status)
  }

  return true
}

export function createCombinedSignal(callerSignal, timeoutMs) {
  const controller = new AbortController()
  let timeoutId = null

  const onCallerAbort = () => {
    controller.abort(callerSignal?.reason)
  }

  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort(callerSignal.reason)
      return { signal: controller.signal, cleanup: () => {} }
    }
    callerSignal.addEventListener('abort', onCallerAbort, { once: true })
  }

  if (Number.isFinite(timeoutMs) && timeoutMs > 0) {
    timeoutId = setTimeout(() => {
      const timeoutError = new Error(`Request timed out after ${timeoutMs}ms`)
      timeoutError.name = 'TimeoutError'
      timeoutError.code = 'ECONNABORTED'
      controller.abort(timeoutError)
    }, timeoutMs)
  }

  const cleanup = () => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId)
    }
    if (callerSignal) {
      callerSignal.removeEventListener('abort', onCallerAbort)
    }
  }

  return { signal: controller.signal, cleanup }
}

export function sleepWithAbort(ms, signal) {
  if (ms <= 0) return Promise.resolve()
  if (signal?.aborted) {
    const err = new Error('Operation aborted')
    err.name = 'AbortError'
    return Promise.reject(err)
  }

  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer)
      const err = new Error('Operation aborted')
      err.name = 'AbortError'
      reject(err)
    }

    const timer = setTimeout(() => {
      if (signal) {
        signal.removeEventListener('abort', onAbort)
      }
      resolve()
    }, ms)

    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true })
    }
  })
}

export function computeBackoffDelay({
  attempt,
  baseDelayMs = 800,
  maxDelayMs = 6000,
  backoffFactor = 1.6,
  jitterRatio = 0.3,
  randomFn = Math.random,
}) {
  const raw = Math.min(maxDelayMs, baseDelayMs * backoffFactor ** Math.max(0, attempt - 1))
  const clampedJitter = Math.max(0, Math.min(1, jitterRatio))
  const minFactor = 1 - clampedJitter
  const factor = minFactor + randomFn() * clampedJitter
  return Math.max(0, Math.round(raw * factor))
}

/**
 * Executes an async operation with bounded retries, exponential backoff with jitter,
 * per-attempt timeouts capped by an overall deadline, and AbortSignal cancellation.
 */
export async function retryWithBackoff(fn, options = {}) {
  const {
    maxAttempts = 5,
    baseDelayMs = 800,
    maxDelayMs = 6000,
    backoffFactor = 1.6,
    jitterRatio = 0.3,
    perAttemptTimeoutMs = 15000,
    deadlineAt = null,
    signal = undefined,
    shouldRetryError = isTransientApiError,
    shouldRetryResult = null,
    onRetry = null,
    nowFn = () => Date.now(),
    sleepFn = sleepWithAbort,
    randomFn = Math.random,
  } = options

  let lastError = null
  let lastResult = null

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    if (signal?.aborted) {
      const abortErr = new Error('Request cancelled')
      abortErr.name = 'AbortError'
      throw abortErr
    }

    const remainingBeforeAttempt =
      deadlineAt !== null ? deadlineAt - nowFn() : perAttemptTimeoutMs

    if (deadlineAt !== null && remainingBeforeAttempt <= 0) {
      break
    }

    const attemptTimeoutMs =
      deadlineAt !== null
        ? Math.min(perAttemptTimeoutMs, remainingBeforeAttempt)
        : perAttemptTimeoutMs

    try {
      const result = await fn({
        attempt,
        maxAttempts,
        timeoutMs: attemptTimeoutMs,
        signal,
      })

      lastResult = result

      if (shouldRetryResult && shouldRetryResult(result)) {
        if (attempt >= maxAttempts) {
          return result
        }
        const remainingForDelay =
          deadlineAt !== null ? deadlineAt - nowFn() : maxDelayMs
        if (deadlineAt !== null && remainingForDelay <= 0) {
          return result
        }

        const plannedDelay = computeBackoffDelay({
          attempt,
          baseDelayMs,
          maxDelayMs,
          backoffFactor,
          jitterRatio,
          randomFn,
        })
        const delayMs =
          deadlineAt !== null
            ? Math.min(plannedDelay, remainingForDelay)
            : plannedDelay

        onRetry?.({ attempt, maxAttempts, delayMs, reason: 'not_ready', result })
        await sleepFn(delayMs, signal)
        continue
      }

      return result
    } catch (error) {
      if (isAbortOrCancelError(error) && signal?.aborted) {
        throw error
      }

      lastError = error

      if (attempt >= maxAttempts || !shouldRetryError(error, signal)) {
        throw error
      }

      const remainingForDelay =
        deadlineAt !== null ? deadlineAt - nowFn() : maxDelayMs
      if (deadlineAt !== null && remainingForDelay <= 0) {
        throw error
      }

      const plannedDelay = computeBackoffDelay({
        attempt,
        baseDelayMs,
        maxDelayMs,
        backoffFactor,
        jitterRatio,
        randomFn,
      })
      const delayMs =
        deadlineAt !== null
          ? Math.min(plannedDelay, remainingForDelay)
          : plannedDelay

      onRetry?.({ attempt, maxAttempts, delayMs, reason: 'error', error })
      await sleepFn(delayMs, signal)
    }
  }

  if (lastResult !== null) {
    return lastResult
  }

  const deadlineError = new Error('Initialization deadline exceeded while waiting for backend services.')
  deadlineError.code = 'INIT_DEADLINE_EXCEEDED'
  throw lastError || deadlineError
}
