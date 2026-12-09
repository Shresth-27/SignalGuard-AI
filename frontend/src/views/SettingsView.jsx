import { useState } from 'react'
import { RefreshCw, Server, ShieldCheck } from 'lucide-react'
import { SkeletonPanel } from '../components/ui/SkeletonPanel'

export function SettingsView({ healthState, onRefreshHealth }) {
  const [showRawJson, setShowRawJson] = useState(false)
  const { status, latencyMs, payload, errorMessage, isRefreshing } = healthState

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-[#1F242D] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] tracking-wider text-[#10B981] uppercase">
            Workspace 08 · Diagnostics &amp; Governance
          </p>
          <h1 className="mt-1 text-[20px] font-semibold tracking-tight text-[#ECEFF4]">
            Settings &amp; Project Information
          </h1>
          <p className="mt-1 max-w-2xl text-[13px] text-[#9AA4B2]">
            Live backend connectivity diagnostics, environment contract, AI coding assistant disclosure, and research-only compliance notices.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefreshHealth}
          disabled={isRefreshing}
          className="inline-flex h-9 w-fit items-center gap-2 rounded border border-[#2C3340] bg-[#161A22] px-3.5 text-[12px] font-medium text-[#ECEFF4] transition-colors hover:border-[#10B981] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 text-[#10B981] ${isRefreshing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{isRefreshing ? 'Verifying...' : 'Verify Backend Health'}</span>
        </button>
      </div>

      {/* Live backend health section */}
      {isRefreshing && !payload ? (
        <SkeletonPanel rows={4} />
      ) : (
        <section
          aria-labelledby="diagnostics-heading"
          className="rounded-md border border-[#1F242D] bg-[#11141A]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F242D] px-4 py-3">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
              <h2 id="diagnostics-heading" className="text-[13px] font-semibold text-[#ECEFF4]">
                Express Backend Connectivity (<code className="font-mono text-[#10B981]">/api/health</code>)
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setShowRawJson((prev) => !prev)}
              aria-expanded={showRawJson}
              className="rounded border border-[#1F242D] bg-[#0E1116] px-2.5 py-1 font-mono text-[11px] text-[#9AA4B2] hover:border-[#2C3340] hover:text-[#ECEFF4]"
            >
              {showRawJson ? 'Hide Payload' : 'Inspect JSON'}
            </button>
          </div>

          <div className="p-4">
            {status === 'error' ? (
              <div className="rounded border border-rose-500/40 bg-rose-500/10 p-3 text-[12px] text-rose-300">
                Backend unreachable: {errorMessage}
              </div>
            ) : (
              <dl className="grid grid-cols-1 gap-4 text-[12px] sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded border border-[#1F242D] bg-[#0E1116] p-3">
                  <dt className="font-mono text-[10px] text-[#667085] uppercase">Status</dt>
                  <dd className="mt-1 font-mono text-[13px] font-medium text-[#10B981]">
                    {payload?.status === 'ok' ? 'Connected (HTTP 200)' : 'Checking...'}
                  </dd>
                </div>
                <div className="rounded border border-[#1F242D] bg-[#0E1116] p-3">
                  <dt className="font-mono text-[10px] text-[#667085] uppercase">Round-Trip Latency</dt>
                  <dd className="mt-1 font-mono text-[13px] text-[#ECEFF4] tabular-nums">
                    {latencyMs !== null ? `${latencyMs} ms` : '--'}
                  </dd>
                </div>
                <div className="rounded border border-[#1F242D] bg-[#0E1116] p-3">
                  <dt className="font-mono text-[10px] text-[#667085] uppercase">Runtime / Port</dt>
                  <dd className="mt-1 font-mono text-[13px] text-[#ECEFF4] tabular-nums">
                    {payload ? `${payload.nodeVersion} · :${payload.port}` : '--'}
                  </dd>
                </div>
                <div className="rounded border border-[#1F242D] bg-[#0E1116] p-3">
                  <dt className="font-mono text-[10px] text-[#667085] uppercase">Last Verified</dt>
                  <dd className="mt-1 truncate font-mono text-[11px] text-[#9AA4B2] tabular-nums">
                    {payload?.timestamp || '--'}
                  </dd>
                </div>
              </dl>
            )}

            {showRawJson && payload && (
              <pre className="mt-4 overflow-x-auto rounded border border-[#1F242D] bg-[#0A0C0F] p-3 font-mono text-[11px] text-[#9AA4B2]">
                {JSON.stringify(payload, null, 2)}
              </pre>
            )}
          </div>
        </section>
      )}

      {/* Project info & disclosures */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section
          aria-labelledby="project-meta-heading"
          className="rounded-md border border-[#1F242D] bg-[#11141A] p-4"
        >
          <h2 id="project-meta-heading" className="text-[13px] font-semibold text-[#ECEFF4]">
            Project &amp; AI Assistant Disclosure
          </h2>
          <dl className="mt-3 space-y-2.5 border-t border-[#1F242D] pt-3 text-[12px]">
            <div className="flex justify-between gap-4">
              <dt className="text-[#667085]">Platform</dt>
              <dd className="font-medium text-[#ECEFF4]">SignalGuard AI</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#667085]">Team</dt>
              <dd className="font-medium text-[#ECEFF4]">DEVNEXUS</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#667085]">Hackathon</dt>
              <dd className="font-medium text-[#ECEFF4]">PromptWaves</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#667085]">Frontend / Backend Ports</dt>
              <dd className="font-mono text-[#ECEFF4]">5173 / 5000</dd>
            </div>
            <div className="border-t border-[#1F242D] pt-2.5 text-[#9AA4B2]">
              <p className="font-mono text-[10px] text-[#667085] uppercase">
                AI Coding Assistant Disclosure
              </p>
              <p className="mt-1 leading-relaxed">
                This application foundation and interface were developed with engineering assistance from <strong className="font-medium text-[#ECEFF4]">ChatGPT</strong> and <strong className="font-medium text-[#ECEFF4]">Google Antigravity</strong>, reviewed and maintained by Team DEVNEXUS.
              </p>
            </div>
          </dl>
        </section>

        <section
          aria-labelledby="risk-disclosure-heading"
          className="rounded-md border border-[#1F242D] bg-[#11141A] p-4"
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
            <h2 id="risk-disclosure-heading" className="text-[13px] font-semibold text-[#ECEFF4]">
              Educational &amp; Research-Only Risk Disclosure
            </h2>
          </div>
          <div className="mt-3 space-y-2.5 border-t border-[#1F242D] pt-3 text-[12px] leading-relaxed text-[#9AA4B2]">
            <p>
              SignalGuard AI is an academic and hackathon research prototype built solely for evaluating multi-agent financial reasoning workflows.
            </p>
            <p>
              Nothing in this interface constitutes financial, investment, legal, or tax advice. The platform does not connect to live brokerage accounts, does not execute real-money trades, and intentionally withholds synthetic market data or fabricated forecasts until official datasets are verified.
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
