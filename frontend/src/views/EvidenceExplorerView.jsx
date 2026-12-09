import { useState } from 'react'
import { ExternalLink, FileSearch, Filter, Search } from 'lucide-react'
import { SkeletonPanel } from '../components/ui/SkeletonPanel'
import { SourceCitationBar } from '../components/ui/SourceCitationBar'

const DOC_FILTERS = ['All Sources', 'Company Profile', 'Historical Price & Volume', 'Market News']

export function EvidenceExplorerView({ symbol, bundle }) {
  const [query, setQuery] = useState('')
  const [sourceFilter, setSourceFilter] = useState('All Sources')
  const [selectedId, setSelectedId] = useState('')

  const { loading, evidence } = bundle
  const items = evidence?.items || []

  const filteredItems = items.filter((item) => {
    const matchesSource =
      sourceFilter === 'All Sources' || item.sourceType === sourceFilter
    const q = query.trim().toLowerCase()
    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.excerpt.toLowerCase().includes(q) ||
      item.evidenceId.toLowerCase().includes(q)
    return matchesSource && matchesQuery
  })

  const activeItem =
    filteredItems.find((item) => item.evidenceId === selectedId) ||
    filteredItems[0] ||
    null

  return (
    <div className="space-y-6">
      <div className="border-b border-[#1F242D] pb-5">
        <p className="font-mono text-[11px] tracking-wider text-[#10B981] uppercase">
          Workspace 04 · Grounded Retrieval for Gemini Agents
        </p>
        <h1 className="mt-1 text-[20px] font-semibold tracking-tight text-[#ECEFF4]">
          Evidence Explorer &amp; Citation Inspector ({symbol})
        </h1>
        <p className="mt-1 max-w-2xl text-[13px] text-[#9AA4B2]">
          Live retrieved market summaries, company profile statements, and news passages formatted with immutable IDs, source URLs, and retrieval timestamps for Phase 3 Gemini grounding.
        </p>
      </div>

      {evidence?.metadata && <SourceCitationBar metadata={evidence.metadata} />}

      {/* Search & filter controls */}
      <div className="flex flex-col gap-3 rounded-md border border-[#1F242D] bg-[#11141A] p-3.5 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 md:max-w-md">
          <label htmlFor="evidence-query" className="visually-hidden">
            Search retrieved evidence items
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#667085]"
            aria-hidden="true"
          />
          <input
            id="evidence-query"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter evidence ID, headline, or excerpt..."
            className="h-9 w-full rounded border border-[#1F242D] bg-[#0E1116] pr-3 pl-8 text-[12px] text-[#ECEFF4] placeholder-[#667085] focus:border-[#10B981] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Evidence source filter">
          <Filter className="mr-1 h-3.5 w-3.5 text-[#667085]" aria-hidden="true" />
          {DOC_FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setSourceFilter(filter)}
              className={`rounded border px-2.5 py-1 text-[11px] transition-colors ${
                sourceFilter === filter
                  ? 'border-[#10B981]/60 bg-[#161A22] text-[#ECEFF4]'
                  : 'border-[#1F242D] bg-[#0E1116] text-[#9AA4B2] hover:text-[#ECEFF4]'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {loading && !evidence ? (
        <SkeletonPanel rows={5} />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <section
            aria-labelledby="doc-index-heading"
            className="rounded-md border border-[#1F242D] bg-[#11141A] lg:col-span-5"
          >
            <div className="flex items-center justify-between border-b border-[#1F242D] px-4 py-3">
              <h2 id="doc-index-heading" className="text-[13px] font-semibold text-[#ECEFF4]">
                Retrieved Evidence Index
              </h2>
              <span className="font-mono text-[11px] text-[#667085]">
                {filteredItems.length} ITEMS
              </span>
            </div>

            {filteredItems.length === 0 ? (
              <div className="p-6 text-center">
                <FileSearch className="mx-auto h-5 w-5 text-[#667085]" aria-hidden="true" />
                <p className="mt-2 text-[12px] text-[#9AA4B2]">
                  No retrieved evidence matches the current filter.
                </p>
              </div>
            ) : (
              <ul className="max-h-112 divide-y divide-[#1F242D] overflow-y-auto">
                {filteredItems.map((item) => {
                  const isSelected = activeItem?.evidenceId === item.evidenceId
                  return (
                    <li key={item.evidenceId}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(item.evidenceId)}
                        className={`w-full px-4 py-3 text-left transition-colors ${
                          isSelected ? 'bg-[#161A22]' : 'hover:bg-[#13171F]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                          <span className="text-[#10B981]">{item.evidenceId}</span>
                          <span className="text-[#667085] uppercase">{item.sourceType}</span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[12px] font-medium text-[#ECEFF4]">
                          {item.title}
                        </p>
                        <p className="mt-1 font-mono text-[10px] text-[#667085]">
                          {item.publisher}
                        </p>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <section
            aria-labelledby="passage-inspector-heading"
            className="rounded-md border border-[#1F242D] bg-[#11141A] lg:col-span-7"
          >
            <div className="flex items-center justify-between border-b border-[#1F242D] px-4 py-3">
              <h2 id="passage-inspector-heading" className="text-[13px] font-semibold text-[#ECEFF4]">
                Passage-Level Citation &amp; Gemini Payload
              </h2>
              <span className="font-mono text-[11px] text-[#10B981]">
                {evidence?.geminiReadiness?.status || 'STANDBY'}
              </span>
            </div>

            {activeItem ? (
              <div className="space-y-4 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F242D] pb-3">
                  <div>
                    <span className="font-mono text-[11px] text-[#10B981]">
                      {activeItem.evidenceId} · {activeItem.sourceType}
                    </span>
                    <h3 className="mt-1 text-[14px] font-semibold text-[#ECEFF4]">
                      {activeItem.title}
                    </h3>
                  </div>
                  {activeItem.sourceUrl && (
                    <a
                      href={activeItem.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded border border-[#2C3340] bg-[#0E1116] px-2.5 py-1 font-mono text-[11px] text-[#ECEFF4] hover:border-[#10B981]"
                    >
                      <span>Open Source URL</span>
                      <ExternalLink className="h-3 w-3 text-[#10B981]" aria-hidden="true" />
                    </a>
                  )}
                </div>

                <div>
                  <p className="font-mono text-[10px] tracking-wider text-[#667085] uppercase">
                    Retrieved Passage / Grounded Excerpt
                  </p>
                  <p className="mt-1.5 rounded border border-[#1F242D] bg-[#0E1116] p-3.5 text-[12px] leading-relaxed text-[#ECEFF4]">
                    {activeItem.excerpt}
                  </p>
                </div>

                <dl className="grid grid-cols-1 gap-3 text-[11px] sm:grid-cols-3">
                  <div className="rounded border border-[#1F242D] bg-[#0E1116] p-2.5">
                    <dt className="font-mono text-[#667085] uppercase">Publisher</dt>
                    <dd className="mt-1 text-[#ECEFF4]">{activeItem.publisher}</dd>
                  </div>
                  <div className="rounded border border-[#1F242D] bg-[#0E1116] p-2.5">
                    <dt className="font-mono text-[#667085] uppercase">Published</dt>
                    <dd className="mt-1 font-mono text-[#9AA4B2] tabular-nums">
                      {activeItem.publishedAt || 'N/A'}
                    </dd>
                  </div>
                  <div className="rounded border border-[#1F242D] bg-[#0E1116] p-2.5">
                    <dt className="font-mono text-[#667085] uppercase">Retrieved</dt>
                    <dd className="mt-1 font-mono text-[#9AA4B2] tabular-nums">
                      {activeItem.retrievedAt}
                    </dd>
                  </div>
                </dl>
              </div>
            ) : (
              <div className="p-6 text-[12px] text-[#9AA4B2]">
                Select an evidence item from the left index to inspect its citation metadata.
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
