import { Clock, ExternalLink } from 'lucide-react'

export function SourceCitationBar({ metadata, latestBarTimestamp = null }) {
  if (!metadata) return null

  const marketState = metadata.marketStatus?.state || 'CLOSED'
  const isMarketOpen = marketState === 'OPEN'

  return (
    <div className="flex flex-col gap-2 rounded-md border border-[#1F242D] bg-[#0E1116] px-3.5 py-2.5 text-[11px] text-[#9AA4B2] lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="inline-flex items-center gap-1.5 font-mono text-[#ECEFF4]">
          <span
            className={`h-1.5 w-1.5 rounded-full ${isMarketOpen ? 'bg-[#10B981]' : 'bg-amber-500'}`}
            aria-hidden="true"
          />
          NSE/BSE {marketState}
        </span>

        <span className="text-[#2C3340]" aria-hidden="true">|</span>

        <span className="font-mono text-amber-400">
          Delayed Feed (Not Real-Time)
        </span>

        <span className="text-[#2C3340]" aria-hidden="true">|</span>

        <span>
          Source:{' '}
          {metadata.sourceUrl ? (
            <a
              href={metadata.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[#ECEFF4] underline-offset-4 hover:text-[#10B981] hover:underline"
            >
              <span>{metadata.provider || 'Yahoo Finance'}</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          ) : (
            <span className="text-[#ECEFF4]">{metadata.provider}</span>
          )}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-[#667085] tabular-nums">
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3 w-3" aria-hidden="true" />
          Retrieved: {metadata.retrievedAt}
        </span>
        {latestBarTimestamp && <span>Latest Bar: {latestBarTimestamp}</span>}
        {metadata.cached && <span className="text-[#10B981]">CACHE HIT</span>}
      </div>
    </div>
  )
}
