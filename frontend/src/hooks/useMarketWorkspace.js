import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  fetchCompanyInfo,
  fetchEvidencePacket,
  fetchMarketHistory,
  fetchMarketNews,
} from '../services/marketApi'

const INITIAL_SYMBOL = 'RELIANCE.NS'

/**
 * Manages shared Indian equity market state across all research workspaces.
 */
export function useMarketWorkspace() {
  const [symbol, setSymbol] = useState(INITIAL_SYMBOL)
  const [period, setPeriod] = useState('1mo')
  const [interval, setInterval] = useState('1d')
  const [bundle, setBundle] = useState({
    loading: true,
    error: null,
    info: null,
    history: null,
    news: null,
    evidence: null,
  })

  const loadSymbolData = useCallback(
    async (targetSymbol, targetPeriod, targetInterval, showToast = false) => {
      setBundle((prev) => ({ ...prev, loading: true, error: null }))
      try {
        const [infoRes, historyRes, newsRes, evidenceRes] = await Promise.all([
          fetchCompanyInfo(targetSymbol),
          fetchMarketHistory(targetSymbol, targetPeriod, targetInterval),
          fetchMarketNews(targetSymbol, 8),
          fetchEvidencePacket(targetSymbol),
        ])

        setBundle({
          loading: false,
          error: null,
          info: infoRes,
          history: historyRes,
          news: newsRes,
          evidence: evidenceRes,
        })
        if (showToast) {
          toast.success(`Loaded delayed market data for ${historyRes.symbol}`)
        }
      } catch (err) {
        setBundle((prev) => ({
          ...prev,
          loading: false,
          error: {
            message: err.message,
            code: err.code || 'MARKET_UNAVAILABLE',
            status: err.status || 0,
          },
        }))
        if (showToast) {
          toast.error(err.message)
        }
      }
    },
    []
  )

  useEffect(() => {
    let active = true
    Promise.all([
      fetchCompanyInfo(INITIAL_SYMBOL),
      fetchMarketHistory(INITIAL_SYMBOL, '1mo', '1d'),
      fetchMarketNews(INITIAL_SYMBOL, 8),
      fetchEvidencePacket(INITIAL_SYMBOL),
    ])
      .then(([infoRes, historyRes, newsRes, evidenceRes]) => {
        if (!active) return
        setBundle({
          loading: false,
          error: null,
          info: infoRes,
          history: historyRes,
          news: newsRes,
          evidence: evidenceRes,
        })
      })
      .catch((err) => {
        if (!active) return
        setBundle({
          loading: false,
          error: {
            message: err.message,
            code: err.code || 'MARKET_UNAVAILABLE',
            status: err.status || 0,
          },
          info: null,
          history: null,
          news: null,
          evidence: null,
        })
      })

    return () => {
      active = false
    }
  }, [])

  const selectSymbol = useCallback(
    (nextSymbol) => {
      const cleaned = String(nextSymbol || '').trim().toUpperCase()
      if (!cleaned) return
      setSymbol(cleaned)
      loadSymbolData(cleaned, period, interval, true)
    },
    [interval, loadSymbolData, period]
  )

  const changeTimeframe = useCallback(
    (nextPeriod, nextInterval = interval) => {
      setPeriod(nextPeriod)
      setInterval(nextInterval)
      loadSymbolData(symbol, nextPeriod, nextInterval, false)
    },
    [interval, loadSymbolData, symbol]
  )

  const refreshCurrent = useCallback(
    (showToast = true) => {
      loadSymbolData(symbol, period, interval, showToast)
    },
    [interval, loadSymbolData, period, symbol]
  )

  return {
    symbol,
    period,
    interval,
    bundle,
    selectSymbol,
    changeTimeframe,
    refreshCurrent,
  }
}
