import { useState } from 'react'
import { ExternalLink, RefreshCw, Search } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { SkeletonPanel } from '../components/ui/SkeletonPanel'
import { SourceCitationBar } from '../components/ui/SourceCitationBar'
import { searchMarketSymbols } from '../services/marketApi'

const QUICK_NSE_SYMBOLS = ['RELIANCE.NS', 'TCS.NS', 'INFY.NS', 'HDFCBANK.NS']
const PERIOD_OPTIONS = [
  { id: '5d', label: '5D' },
  { id: '1mo', label: '1M' },
  { id: '3mo', label: '3M' },
  { id: '6mo', label: '6M' },
  { id: '1y', label: '1Y' },
]

function formatInr(value) {
  if (value === null || value === undefined) return 'N/A'
  return `₹${Number(value).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function formatCompactNumber(value) {
  if (value === null || value === undefined) return 'N/A'
  const num = Number(value)
  if (num >= 1e12) return `₹${(num / 1e12).toFixed(2)}T`
  if (num >= 1e9) return `₹${(num / 1e9).toFixed(2)}B`
  if (num >= 1e7) return `${(num / 1e7).toFixed(2)}Cr`
  return num.toLocaleString('en-IN')
}

function formatVolume(value) {
  if (value === null || value === undefined) return 'N/A'
  return Number(value).toLocaleString('en-IN')
}

export function CompanyResearchView({
  symbol,
  period,
  bundle,
  onSelectSymbol,
  onChangeTimeframe,
  onRefresh,
  onNavigate,
}) {
  const [searchInput, setSearchInput] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')

  const {
    loading,
    error,
    info,
    history,
    news,
    cached,
    cachedAt,
    refreshing,
  } = bundle ?? {}
  const summary = history?.summary || {}
  const bars = history?.bars || []
  const articles = news?.articles || []

  const handleSearchSubmit = async (e) => {
    e.preventDefault()
    const cleaned = searchInput.trim()
    if (!cleaned) return
    setSearching(true)
    setSearchError('')
    try {
      const res = await searchMarketSymbols(cleaned, true)
      setSearchResults(res.results || [])
      if ((res.results || []).length === 0) {
        setSearchError(`No NSE/BSE matches found for "${cleaned}". You can also enter an exact symbol like TATAMOTORS.NS.`)
      }
    } catch (err) {
      setSearchError(err.message)
      setSearchResults([])
    } finally {
      setSearching(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-[#1F242D] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-[11px] tracking-wider text-[#10B981] uppercase">
            Workspace 01 · Indian Equity Research Desk
          </p>
          <h1 className="mt-1 text-[20px] font-semibold tracking-tight text-[#ECEFF4]">
            {info?.longName || info?.shortName || symbol}
          </h1>
          <p className="mt-1 max-w-2xl text-[13px] text-[#9AA4B2]">
            {info
              ? `${info.symbol} · ${info.exchange || 'NSE/BSE'} · ${info.sector || 'Sector N/A'} (${info.currency || 'INR'})`
              : 'Search NSE (.NS) or BSE (.BO) equities via Yahoo Finance for delayed historical prices, volume, company metadata, and cited news.'}
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex w-full items-center gap-2 lg:w-96">
          <label htmlFor="entity-lookup" className="visually-hidden">
            Search Indian stock or ticker symbol
          </label>
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#667085]"
              aria-hidden="true"
            />
            <input
              id="entity-lookup"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search Indian equity (e.g. TCS, INFY, SBIN)..."
              className="h-9 w-full rounded border border-[#1F242D] bg-[#0E1116] pr-3 pl-8 text-[12px] text-[#ECEFF4] placeholder-[#667085] transition-colors focus:border-[#10B981] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="h-9 shrink-0 rounded border border-[#2C3340] bg-[#161A22] px-3 text-[12px] font-medium text-[#ECEFF4] hover:border-[#10B981] disabled:opacity-60"
          >
            {searching ? 'Searching...' : 'Search'}
          </button>
        </form>
      </div>

      {/* Quick ticker chips & timeframe controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Quick NSE symbols">
          <span className="mr-1 font-mono text-[10px] text-[#667085] uppercase">NSE Quick Load:</span>
          {QUICK_NSE_SYMBOLS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => onSelectSymbol(item)}
              className={`rounded border px-2 py-1 font-mono text-[11px] transition-colors ${symbol === item
                ? 'border-[#10B981]/60 bg-[#161A22] text-[#10B981]'
                : 'border-[#1F242D] bg-[#11141A] text-[#9AA4B2] hover:text-[#ECEFF4]'
                }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded border border-[#1F242D] bg-[#0E1116] p-0.5" role="group" aria-label="Historical period">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeTimeframe(opt.id, '1d')}
                className={`rounded px-2.5 py-1 font-mono text-[11px] transition-colors ${period === opt.id
                  ? 'bg-[#161A22] text-[#ECEFF4]'
                  : 'text-[#9AA4B2] hover:text-[#ECEFF4]'
                  }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Refresh active symbol data"
            className="inline-flex h-8 items-center gap-1.5 rounded border border-[#1F242D] bg-[#11141A] px-2.5 text-[11px] text-[#ECEFF4] hover:border-[#2C3340] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#10B981] ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {cached && history && (
        <div
          role="status"
          className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3.5"
        >
          <p className="text-[12px] font-semibold text-amber-400">
            Cached Data
          </p>

          <p className="mt-1 text-[11px] text-[#9AA4B2]">
            Showing previously saved market data.
            This is not real-time market data.
          </p>

          {cachedAt && (
            <p className="mt-1 font-mono text-[11px] text-[#9AA4B2]">
              Last saved: {new Date(cachedAt).toLocaleString('en-IN')}
            </p>
          )}
        </div>
      )}

      {refreshing && !cached && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-md border border-[#1F242D] bg-[#11141A] p-3 text-[12px] text-[#9AA4B2]"
        >
          <RefreshCw className="h-4 w-4 animate-spin text-[#10B981]" />
          Refreshing market data...
        </div>
      )}

      {/* Live Search Results Panel */}
      {(searchResults.length > 0 || searchError) && (
        <section
          aria-label="Market search results"
          className="rounded-md border border-[#2C3340] bg-[#11141A] p-3.5"
        >
          <div className="flex items-center justify-between border-b border-[#1F242D] pb-2">
            <span className="font-mono text-[11px] text-[#9AA4B2] uppercase">
              Yahoo Finance Indian Equity Search Results
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchResults([])
                setSearchError('')
              }}
              className="font-mono text-[11px] text-[#667085] hover:text-[#ECEFF4]"
            >
              Clear
            </button>
          </div>
          {searchError ? (
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-amber-400">
              <span>{searchError}</span>
              {searchInput.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    const candidate = searchInput.trim().toUpperCase()
                    onSelectSymbol(candidate.includes('.') ? candidate : `${candidate}.NS`)
                    setSearchResults([])
                    setSearchError('')
                  }}
                  className="rounded border border-[#2C3340] bg-[#161A22] px-2.5 py-1 font-mono text-[11px] text-[#ECEFF4]"
                >
                  Try {searchInput.trim().toUpperCase().includes('.') ? searchInput.trim().toUpperCase() : `${searchInput.trim().toUpperCase()}.NS`}
                </button>
              )}
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-[#1F242D]">
              {searchResults.map((item) => (
                <li key={item.symbol} className="flex items-center justify-between gap-3 py-2">
                  <div>
                    <span className="font-mono text-[12px] font-semibold text-[#10B981]">
                      {item.symbol}
                    </span>
                    <span className="ml-2.5 text-[12px] text-[#ECEFF4]">{item.name}</span>
                    <span className="ml-2 font-mono text-[10px] text-[#667085]">{item.exchange}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSymbol(item.symbol)
                      setSearchResults([])
                    }}
                    className="rounded border border-[#2C3340] bg-[#0E1116] px-2.5 py-1 text-[11px] text-[#ECEFF4] hover:border-[#10B981]"
                  >
                    Load Equity
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {history?.metadata && (
        <SourceCitationBar
          metadata={history.metadata}
          latestBarTimestamp={history.latestBarTimestamp}
        />
      )}

      {error && (
        <div
          role="alert"
          className="rounded-md border border-rose-500/40 bg-rose-500/10 p-4 text-[12px] text-rose-200"
        >
          <p className="font-mono text-[11px] font-semibold uppercase">
            {error.code || 'DATA_UNAVAILABLE'}
          </p>
          <p className="mt-1">{error.message}</p>
        </div>
      )}

      {loading && !history ? (
        <SkeletonPanel rows={5} />
      ) : history ? (
        <>
          {/* Metrics Strip */}
          <div className="grid grid-cols-1 divide-y divide-[#1F242D] rounded-md border border-[#1F242D] bg-[#11141A] sm:grid-cols-2 lg:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="p-4">
              <p className="font-mono text-[10px] text-[#667085] uppercase">
                Latest Close (Delayed)
              </p>
              <p className="mt-1.5 font-mono text-[17px] font-semibold text-[#ECEFF4] tabular-nums">
                {formatInr(summary.latestClose)}
              </p>
              <p
                className={`mt-0.5 font-mono text-[11px] tabular-nums ${(summary.dayChangePct ?? 0) >= 0 ? 'text-[#10B981]' : 'text-rose-400'
                  }`}
              >
                {summary.dayChangePct !== null
                  ? `${summary.dayChangePct >= 0 ? '+' : ''}${summary.dayChangePct}% vs prev close`
                  : 'Single bar'}
              </p>
            </div>

            <div className="p-4">
              <p className="font-mono text-[10px] text-[#667085] uppercase">
                Period Return ({period.toUpperCase()})
              </p>
              <p
                className={`mt-1.5 font-mono text-[17px] font-semibold tabular-nums ${(summary.periodChangePct ?? 0) >= 0 ? 'text-[#10B981]' : 'text-rose-400'
                  }`}
              >
                {summary.periodChangePct !== null
                  ? `${summary.periodChangePct >= 0 ? '+' : ''}${summary.periodChangePct}%`
                  : 'N/A'}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-[#9AA4B2] tabular-nums">
                Range: {formatInr(summary.periodLow)} – {formatInr(summary.periodHigh)}
              </p>
            </div>

            <div className="p-4">
              <p className="font-mono text-[10px] text-[#667085] uppercase">
                Latest Session Volume
              </p>
              <p className="mt-1.5 font-mono text-[17px] font-semibold text-[#ECEFF4] tabular-nums">
                {formatVolume(summary.latestVolume)}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-[#9AA4B2] tabular-nums">
                20-Bar Avg: {formatVolume(summary.avgVolume20Bars)}
              </p>
            </div>

            <div className="p-4">
              <p className="font-mono text-[10px] text-[#667085] uppercase">
                52-Week Range
              </p>
              <p className="mt-1.5 font-mono text-[15px] font-semibold text-[#ECEFF4] tabular-nums">
                {info ? `${formatInr(info.fiftyTwoWeekLow)} – ${formatInr(info.fiftyTwoWeekHigh)}` : 'N/A'}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-[#9AA4B2] tabular-nums">
                Mkt Cap: {formatCompactNumber(info?.marketCap)}
              </p>
            </div>
          </div>

          {/* Price & Volume Charts */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <section
              aria-labelledby="price-chart-heading"
              className="rounded-md border border-[#1F242D] bg-[#11141A] xl:col-span-7"
            >
              <div className="flex items-center justify-between border-b border-[#1F242D] px-4 py-3">
                <h2 id="price-chart-heading" className="text-[13px] font-semibold text-[#ECEFF4]">
                  Historical Closing Price ({symbol})
                </h2>
                <span className="font-mono text-[11px] text-[#667085] tabular-nums">
                  {bars.length} BARS · INR
                </span>
              </div>

              <div className="h-68 w-full p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={bars} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
                    <CartesianGrid stroke="#1F242D" strokeDasharray="3 3" />
                    <XAxis
                      dataKey="label"
                      stroke="#667085"
                      tick={{ fill: '#667085', fontSize: 10 }}
                      minTickGap={24}
                    />
                    <YAxis
                      stroke="#667085"
                      domain={['auto', 'auto']}
                      tick={{ fill: '#667085', fontSize: 10 }}
                      width={58}
                    />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: '#0E1116',
                        borderColor: '#2C3340',
                        borderRadius: '4px',
                        fontSize: '11px',
                        color: '#ECEFF4',
                      }}
                      formatter={(val) => [formatInr(val), 'Close']}
                    />
                    <Area
                      type="monotone"
                      dataKey="close"
                      stroke="#10B981"
                      strokeWidth={1.75}
                      fill="#10B981"
                      fillOpacity={0.12}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section
              aria-labelledby="volume-chart-heading"
              className="rounded-md border border-[#1F242D] bg-[#11141A] xl:col-span-5"
            >
              <div className="flex items-center justify-between border-b border-[#1F242D] px-4 py-3">
                <h2 id="volume-chart-heading" className="text-[13px] font-semibold text-[#ECEFF4]">
                  Trading Volume Series
                </h2>
                <span className="font-mono text-[11px] text-[#9AA4B2] tabular-nums">
                  Z: {summary.volumeZScore ?? 'N/A'}
                </span>
              </div>

              <div className="h-68 w-full p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bars} margin={{ top: 8, right: 10, left: 4, bottom: 4 }}>
                    <CartesianGrid stroke="#1F242D" strokeDasharray="3 3" />
                    <XAxis
                      dataKey="label"
                      stroke="#667085"
                      tick={{ fill: '#667085', fontSize: 10 }}
                      minTickGap={24}
                    />
                    <YAxis
                      stroke="#667085"
                      tick={{ fill: '#667085', fontSize: 10 }}
                      width={56}
                      tickFormatter={(v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v)}
                    />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: '#0E1116',
                        borderColor: '#2C3340',
                        borderRadius: '4px',
                        fontSize: '11px',
                        color: '#ECEFF4',
                      }}
                      formatter={(val) => [formatVolume(val), 'Volume']}
                    />
                    <Bar dataKey="volume" fill="#34D399" fillOpacity={0.7} radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Company Profile + Recent News */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <section
              aria-labelledby="company-profile-heading"
              className="rounded-md border border-[#1F242D] bg-[#11141A] p-4 xl:col-span-5"
            >
              <div className="flex items-center justify-between border-b border-[#1F242D] pb-3">
                <h2 id="company-profile-heading" className="text-[13px] font-semibold text-[#ECEFF4]">
                  Company Fundamentals &amp; Profile
                </h2>
                {info?.website && (
                  <a
                    href={info.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-[#10B981] hover:underline"
                  >
                    <span>Website</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>

              <dl className="mt-3 space-y-2 text-[12px]">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#667085]">Sector / Industry</dt>
                  <dd className="text-right text-[#ECEFF4]">
                    {info?.sector || 'N/A'} · {info?.industry || 'N/A'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#667085]">Trailing P/E</dt>
                  <dd className="font-mono text-[#ECEFF4] tabular-nums">
                    {info?.trailingPE ? info.trailingPE.toFixed(2) : 'N/A'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#667085]">Observed Volatility (Ann.)</dt>
                  <dd className="font-mono text-[#ECEFF4] tabular-nums">
                    {summary.annualizedVolatilityPct !== null
                      ? `${summary.annualizedVolatilityPct}%`
                      : 'N/A'}
                  </dd>
                </div>
              </dl>

              {info?.longBusinessSummary && (
                <p className="mt-3 border-t border-[#1F242D] pt-3 text-[12px] leading-relaxed text-[#9AA4B2]">
                  {info.longBusinessSummary.slice(0, 420)}
                  {info.longBusinessSummary.length > 420 ? '...' : ''}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2 border-t border-[#1F242D] pt-3">
                <button
                  type="button"
                  onClick={() => onNavigate('debate')}
                  className="rounded border border-[#2C3340] bg-[#161A22] px-3 py-1.5 text-[11px] font-medium text-[#ECEFF4] hover:border-[#10B981]"
                >
                  Open Judge Event Input
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('evidence')}
                  className="rounded border border-[#1F242D] bg-[#0E1116] px-3 py-1.5 text-[11px] text-[#9AA4B2] hover:text-[#ECEFF4]"
                >
                  Inspect Evidence Packet
                </button>
              </div>
            </section>

            <section
              aria-labelledby="market-news-heading"
              className="rounded-md border border-[#1F242D] bg-[#11141A] xl:col-span-7"
            >
              <div className="flex items-center justify-between border-b border-[#1F242D] px-4 py-3">
                <h2 id="market-news-heading" className="text-[13px] font-semibold text-[#ECEFF4]">
                  Cited Market News ({symbol})
                </h2>
                <span className="font-mono text-[11px] text-[#667085]">
                  {articles.length} ARTICLES
                </span>
              </div>

              {articles.length === 0 ? (
                <div className="p-5 text-[12px] text-[#9AA4B2]">
                  No recent Yahoo Finance news articles returned for {symbol}.
                </div>
              ) : (
                <ul className="divide-y divide-[#1F242D]">
                  {articles.map((article) => (
                    <li key={article.id} className="px-4 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium text-[#ECEFF4]">
                            {article.title}
                          </p>
                          <p className="mt-1 font-mono text-[10px] text-[#667085]">
                            {article.publisher} · Published: {article.publishedAt || 'Unknown'} · Retrieved: {article.retrievedAt}
                          </p>
                        </div>
                        {article.sourceUrl && (
                          <a
                            href={article.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Open source article: ${article.title}`}
                            className="inline-flex shrink-0 items-center gap-1 rounded border border-[#1F242D] bg-[#0E1116] px-2 py-1 font-mono text-[10px] text-[#9AA4B2] hover:border-[#10B981] hover:text-[#ECEFF4]"
                          >
                            <span>Source</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      ) : null}
    </div>
  )
}
