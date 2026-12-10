import { useMemo, useState } from 'react'
import {
  ExternalLink,
  FileSearch,
  Filter,
  Search,
  Database,
  FileText,
  Newspaper,
  BarChart3,
  RefreshCw,
  Copy,
  Check,
  X,
  ShieldCheck,
} from 'lucide-react'
import { SkeletonPanel } from '../components/ui/SkeletonPanel'
import { SourceCitationBar } from '../components/ui/SourceCitationBar'

const DOC_FILTERS = [
  'All Sources',
  'Company Profile',
  'Historical Price & Volume',
  'Market News',
]

function safeText(value) {
  return String(value ?? '')
}

function safeUrl(value) {
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol)
      ? url.href
      : null
  } catch {
    return null
  }
}

function formatDate(value) {
  if (!value) return 'N/A'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return safeText(value)
  }

  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  }) + ' IST'
}

export function EvidenceExplorerView({
  symbol,
  bundle,
  onRefresh,
}) {
  const [query, setQuery] = useState('')
  const [sourceFilter, setSourceFilter] = useState('All Sources')
  const [selectedId, setSelectedId] = useState('')
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [refreshError, setRefreshError] = useState('')

  const loading = bundle?.loading || false
  const evidence = bundle?.evidence

  const items = useMemo(
    () => Array.isArray(evidence?.items) ? evidence.items : [],
    [evidence]
  )

  const counts = useMemo(() => ({
    total: items.length,
    profile: items.filter(
      item => item.sourceType === 'Company Profile'
    ).length,
    historical: items.filter(
      item => item.sourceType === 'Historical Price & Volume'
    ).length,
    news: items.filter(
      item => item.sourceType === 'Market News'
    ).length,
  }), [items])

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase()

    return items.filter(item => {
      const matchesSource =
        sourceFilter === 'All Sources' ||
        item.sourceType === sourceFilter

      const searchableText = [
        item.title,
        item.excerpt,
        item.evidenceId,
        item.publisher,
        item.sourceType,
      ].map(safeText).join(' ').toLowerCase()

      return matchesSource && (!q || searchableText.includes(q))
    })
  }, [items, query, sourceFilter])

  const activeItem =
    filteredItems.find(item => item.evidenceId === selectedId) ||
    filteredItems[0] ||
    null

  const sourceUrl = safeUrl(activeItem?.sourceUrl)

  const metrics = [
    {
      label: 'Total Evidence',
      value: counts.total,
      icon: Database,
    },
    {
      label: 'Company Profile',
      value: counts.profile,
      icon: FileText,
    },
    {
      label: 'Historical Records',
      value: counts.historical,
      icon: BarChart3,
    },
    {
      label: 'Market News',
      value: counts.news,
      icon: Newspaper,
    },
  ]

  async function handleCopy() {
    if (!activeItem) return

    setCopyError('')
    setCopied(false)

    try {
      await navigator.clipboard.writeText(
        JSON.stringify(activeItem, null, 2)
      )

      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopyError('Clipboard access unavailable.')
    }
  }

  async function handleRefresh() {
    if (!onRefresh) return

    setRefreshing(true)
    setRefreshError('')

    try {
      await onRefresh(true)
    } catch {
      setRefreshError('Evidence refresh failed. Please try again.')
    } finally {
      setRefreshing(false)
    }
  }

  function resetFilters() {
    setQuery('')
    setSourceFilter('All Sources')
    setSelectedId('')
  }

  return (
    <div className="space-y-6">

      {/* Workspace header */}

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1F242D] pb-5">
        <div>
          <p className="font-mono text-[11px] tracking-wider text-[#10B981] uppercase">
            Workspace 04 · Evidence Intelligence
          </p>

          <h1 className="mt-1 text-[20px] font-semibold tracking-tight text-[#ECEFF4]">
            Evidence Explorer & Citation Inspector ({symbol || 'No Symbol'})
          </h1>

          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-[#9AA4B2]">
            Inspect retrieved company information, historical market
            records and news evidence with traceable source references
            and retrieval timestamps.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading || refreshing || !onRefresh}
          className="inline-flex items-center gap-2 rounded border border-[#2C3340] bg-[#11141A] px-3 py-2 text-[12px] text-[#ECEFF4] transition-colors hover:border-[#10B981] disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 text-[#10B981] ${
              loading || refreshing ? 'animate-spin' : ''
            }`}
          />
          {loading || refreshing ? 'Retrieving...' : 'Refresh Evidence'}
        </button>
      </div>

      {refreshError && (
        <p role="alert" className="text-[12px] text-rose-400">
          {refreshError}
        </p>
      )}

      {evidence?.metadata && (
        <SourceCitationBar metadata={evidence.metadata} />
      )}

      {/* Dynamic evidence metrics */}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map(metric => {
          const Icon = metric.icon

          return (
            <div
              key={metric.label}
              className="rounded-md border border-[#1F242D] bg-[#11141A] p-4 transition-colors hover:border-[#10B981]/40"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#9AA4B2]">
                  {metric.label}
                </span>

                <Icon className="h-4 w-4 text-[#10B981]" />
              </div>

              <p className="mt-3 font-mono text-2xl font-semibold tabular-nums text-[#ECEFF4]">
                {loading && !evidence ? '--' : metric.value}
              </p>

              <p className="mt-1 text-[10px] text-[#667085]">
                Retrieved records
              </p>
            </div>
          )
        })}
      </div>

      {/* Search and category filters */}

      <div className="flex flex-col gap-3 rounded-md border border-[#1F242D] bg-[#11141A] p-3.5 xl:flex-row xl:items-center xl:justify-between">

        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#667085]" />

          <input
            type="search"
            aria-label="Search retrieved evidence"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Search evidence ID, title, publisher..."
            className="h-10 w-full rounded border border-[#1F242D] bg-[#0E1116] pr-3 pl-9 text-[12px] text-[#ECEFF4] placeholder-[#667085] focus:border-[#10B981] focus:outline-none"
          />
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Evidence category"
        >
          <Filter className="mr-1 h-4 w-4 text-[#667085]" />

          {DOC_FILTERS.map(filter => (
            <button
              key={filter}
              type="button"
              aria-pressed={sourceFilter === filter}
              onClick={() => setSourceFilter(filter)}
              className={`rounded border px-3 py-1.5 text-[11px] transition-colors ${
                sourceFilter === filter
                  ? 'border-[#10B981]/60 bg-[#10B981]/10 text-[#10B981]'
                  : 'border-[#1F242D] bg-[#0E1116] text-[#9AA4B2] hover:text-[#ECEFF4]'
              }`}
            >
              {filter}
            </button>
          ))}

          <button
            type="button"
            onClick={resetFilters}
            title="Reset filters"
            aria-label="Reset filters"
            className="rounded border border-[#1F242D] p-1.5 text-[#9AA4B2] hover:text-[#ECEFF4]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {loading && !evidence ? (
        <SkeletonPanel rows={5} />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">

          {/* Evidence index */}

          <section className="rounded-md border border-[#1F242D] bg-[#11141A] lg:col-span-5">

            <div className="flex items-center justify-between border-b border-[#1F242D] px-4 py-3">
              <h2 className="text-[13px] font-semibold text-[#ECEFF4]">
                Retrieved Evidence Index
              </h2>

              <span className="font-mono text-[11px] text-[#10B981]">
                {filteredItems.length} / {items.length} ITEMS
              </span>
            </div>

            {filteredItems.length === 0 ? (
              <div className="p-8 text-center">
                <FileSearch className="mx-auto h-7 w-7 text-[#667085]" />

                <p className="mt-3 text-[13px] text-[#ECEFF4]">
                  {items.length === 0
                    ? 'No evidence available'
                    : 'No matching evidence'}
                </p>

                <p className="mt-1 text-[11px] text-[#9AA4B2]">
                  {items.length === 0
                    ? 'Refresh evidence or select another company.'
                    : 'Try another keyword or reset the filters.'}
                </p>

                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-3 text-[12px] text-[#10B981]"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <ul className="max-h-140 divide-y divide-[#1F242D] overflow-y-auto">

                {filteredItems.map(item => {
                  const isSelected =
                    activeItem?.evidenceId === item.evidenceId

                  return (
                    <li key={item.evidenceId}>
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          setSelectedId(item.evidenceId)
                          setCopied(false)
                          setCopyError('')
                        }}
                        className={`w-full border-l-2 px-4 py-4 text-left transition-colors ${
                          isSelected
                            ? 'border-[#10B981] bg-[#161A22]'
                            : 'border-transparent hover:bg-[#13171F]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                          <span className="text-[#10B981]">
                            {item.evidenceId}
                          </span>

                          <span className="uppercase text-[#667085]">
                            {item.sourceType}
                          </span>
                        </div>

                        <p className="mt-2 line-clamp-2 text-[13px] font-medium text-[#ECEFF4]">
                          {item.title || 'Untitled evidence'}
                        </p>

                        <p className="mt-2 font-mono text-[10px] text-[#9AA4B2]">
                          {item.publisher || 'Unknown publisher'}
                        </p>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          {/* Citation inspector */}

          <section className="min-w-0 rounded-md border border-[#1F242D] bg-[#11141A] lg:col-span-7">

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F242D] px-4 py-3">
              <h2 className="text-[13px] font-semibold text-[#ECEFF4]">
                Citation Inspector
              </h2>

              <span className="font-mono text-[10px] text-[#10B981]">
                {evidence?.geminiReadiness?.status || 'STANDBY'}
              </span>
            </div>

            {activeItem ? (
              <div className="space-y-5 p-4">

                <div className="border-b border-[#1F242D] pb-4">
                  <span className="font-mono text-[11px] text-[#10B981]">
                    {activeItem.evidenceId} · {activeItem.sourceType}
                  </span>

                  <h3 className="mt-2 text-[16px] font-semibold leading-relaxed text-[#ECEFF4]">
                    {activeItem.title}
                  </h3>

                  <div className="mt-3 flex flex-wrap gap-2">

                    {sourceUrl && (
                      <a
                        href={sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded border border-[#2C3340] bg-[#0E1116] px-3 py-2 text-[11px] text-[#ECEFF4] hover:border-[#10B981]"
                      >
                        <ExternalLink className="h-3.5 w-3.5 text-[#10B981]" />
                        Open Original Source
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-2 rounded border border-[#2C3340] bg-[#0E1116] px-3 py-2 text-[11px] text-[#ECEFF4] hover:border-[#10B981]"
                    >
                      {copied
                        ? <Check className="h-3.5 w-3.5 text-[#10B981]" />
                        : <Copy className="h-3.5 w-3.5" />
                      }

                      {copied ? 'Copied' : 'Copy Evidence JSON'}
                    </button>
                  </div>

                  {copyError && (
                    <p role="alert" className="mt-2 text-[11px] text-rose-400">
                      {copyError}
                    </p>
                  )}
                </div>

                {/* Retrieved excerpt */}

                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#667085]">
                    Retrieved Evidence / Excerpt
                  </p>

                  <p className="mt-2 whitespace-pre-wrap wrap-break-word rounded border border-[#1F242D] bg-[#0E1116] p-4 text-[13px] leading-relaxed text-[#ECEFF4]">
                    {activeItem.excerpt || 'No excerpt available.'}
                  </p>
                </div>

                {/* Citation metadata */}

                <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    {
                      label: 'Publisher',
                      value: activeItem.publisher || 'N/A',
                    },
                    {
                      label: 'Published',
                      value: formatDate(activeItem.publishedAt),
                    },
                    {
                      label: 'Retrieved',
                      value: formatDate(activeItem.retrievedAt),
                    },
                  ].map(field => (
                    <div
                      key={field.label}
                      className="rounded border border-[#1F242D] bg-[#0E1116] p-3"
                    >
                      <dt className="font-mono text-[10px] uppercase text-[#667085]">
                        {field.label}
                      </dt>

                      <dd className="mt-2 wrap-break-word text-[11px] text-[#ECEFF4]">
                        {field.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="rounded border border-[#1F242D] bg-[#0E1116] p-3">
                  <p className="font-mono text-[10px] uppercase text-[#667085]">
                    Source URL
                  </p>

                  <p className="mt-2 break-all font-mono text-[11px] text-[#10B981]">
                    {sourceUrl || 'Source URL unavailable'}
                  </p>
                </div>

                {/* Evidence payload */}

                <details className="rounded border border-[#1F242D] bg-[#0E1116]">
                  <summary className="cursor-pointer px-4 py-3 font-mono text-[11px] text-[#9AA4B2] hover:text-[#ECEFF4]">
                    Inspect Raw Evidence JSON
                  </summary>

                  <pre className="max-h-64 overflow-auto border-t border-[#1F242D] p-4 text-[11px] leading-relaxed text-[#10B981]">
                    {JSON.stringify(activeItem, null, 2)}
                  </pre>
                </details>

                <div className="flex items-start gap-3 rounded border border-[#1F242D] bg-[#0E1116] p-3">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />

                  <div>
                    <p className="text-[12px] font-medium text-[#ECEFF4]">
                      Evidence Transparency
                    </p>

                    <p className="mt-1 text-[11px] leading-relaxed text-[#9AA4B2]">
                      Evidence is displayed from retrieved provider records.
                      Source availability does not guarantee factual accuracy.
                      Market data may be delayed and is provided for
                      educational research only.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-[12px] text-[#9AA4B2]">
                Select an available evidence record to inspect its source,
                excerpt and citation metadata.
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}