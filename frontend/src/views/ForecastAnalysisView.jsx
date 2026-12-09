import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { EmptyStatePanel } from '../components/ui/EmptyStatePanel'
import { SkeletonPanel } from '../components/ui/SkeletonPanel'
import { SourceCitationBar } from '../components/ui/SourceCitationBar'

const PERIODS = [
  { id: '1mo', label: '1M' },
  { id: '3mo', label: '3M' },
  { id: '6mo', label: '6M' },
  { id: '1y', label: '1Y' },
]

export function ForecastAnalysisView({ symbol, period, bundle, onChangeTimeframe }) {
  const { loading, history } = bundle
  const bars = history?.bars || []
  const summary = history?.summary || {}
  const emp = summary.empiricalReturns

  const barReturns = bars.slice(1).map((bar, index) => {
    const prevClose = bars[index]?.close
    const pct = prevClose > 0 ? Number((((bar.close - prevClose) / prevClose) * 100).toFixed(2)) : 0
    return {
      label: bar.label,
      returnPct: pct,
    }
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-[#1F242D] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-[11px] tracking-wider text-[#10B981] uppercase">
            Workspace 03 · Empirical Historical Dispersion
          </p>
          <h1 className="mt-1 text-[20px] font-semibold tracking-tight text-[#ECEFF4]">
            Probability &amp; Historical Return Distribution ({symbol})
          </h1>
          <p className="mt-1 max-w-2xl text-[13px] text-[#9AA4B2]">
            Observed bar-to-bar percentage return dispersion and realized volatility computed strictly from retrieved Yahoo Finance bars. Future forecast probabilities remain unpopulated until Phase 3 model calibration.
          </p>
        </div>

        <div className="flex rounded border border-[#1F242D] bg-[#0E1116] p-0.5" role="group" aria-label="Historical sample window">
          {PERIODS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeTimeframe(opt.id, '1d')}
              className={`rounded px-2.5 py-1 font-mono text-[11px] transition-colors ${
                period === opt.id
                  ? 'bg-[#161A22] text-[#ECEFF4]'
                  : 'text-[#9AA4B2] hover:text-[#ECEFF4]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {history?.metadata && (
        <SourceCitationBar
          metadata={history.metadata}
          latestBarTimestamp={history.latestBarTimestamp}
        />
      )}

      {loading && !history ? (
        <SkeletonPanel rows={5} />
      ) : (
        <>
          <section
            aria-labelledby="empirical-chart-heading"
            className="rounded-md border border-[#1F242D] bg-[#11141A]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F242D] px-4 py-3">
              <h2 id="empirical-chart-heading" className="text-[13px] font-semibold text-[#ECEFF4]">
                Observed Daily Return Series ({period.toUpperCase()})
              </h2>
              <span className="font-mono text-[11px] text-amber-400">
                HISTORICAL OBSERVED · NOT A FORWARD FORECAST
              </span>
            </div>

            <div className="h-72 w-full p-4">
              {barReturns.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barReturns} margin={{ top: 12, right: 16, left: 0, bottom: 8 }}>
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
                      tickFormatter={(v) => `${v}%`}
                    />
                    <ReferenceLine y={0} stroke="#2C3340" />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: '#0E1116',
                        borderColor: '#2C3340',
                        borderRadius: '4px',
                        fontSize: '11px',
                        color: '#ECEFF4',
                      }}
                      formatter={(val) => [`${val}%`, 'Session Return']}
                    />
                    <Bar dataKey="returnPct" radius={[2, 2, 0, 0]}>
                      {barReturns.map((entry, idx) => (
                        <Cell
                          key={`${entry.label}-${idx}`}
                          fill={entry.returnPct >= 0 ? '#10B981' : '#F43F5E'}
                          fillOpacity={0.75}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-[12px] text-[#9AA4B2]">
                  Insufficient bars to compute return series.
                </div>
              )}
            </div>
          </section>

          <section aria-labelledby="quant-metrics-heading" className="rounded-md border border-[#1F242D] bg-[#11141A]">
            <div className="border-b border-[#1F242D] px-4 py-3">
              <h2 id="quant-metrics-heading" className="text-[13px] font-semibold text-[#ECEFF4]">
                Observed Percentile Summary &amp; Phase 3 Calibration Slots
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[12px]">
                <thead>
                  <tr className="border-b border-[#1F242D] bg-[#0E1116] font-mono text-[11px] text-[#667085] uppercase">
                    <th scope="col" className="px-4 py-2.5 font-medium">Metric</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Sample</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Observed Value</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Classification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F242D]">
                  <tr>
                    <td className="px-4 py-3 font-medium text-[#ECEFF4]">Historical P10 / P50 / P90 Daily Return</td>
                    <td className="px-4 py-3 font-mono text-[#9AA4B2] tabular-nums">
                      {emp ? `${emp.sampleSize} bars` : '--'}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#ECEFF4] tabular-nums">
                      {emp ? `${emp.p10Pct}% / ${emp.p50Pct}% / ${emp.p90Pct}%` : 'N/A'}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#10B981]">Observed Empirical</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-[#ECEFF4]">Annualized Realized Volatility</td>
                    <td className="px-4 py-3 font-mono text-[#9AA4B2] tabular-nums">{period.toUpperCase()}</td>
                    <td className="px-4 py-3 font-mono text-[#ECEFF4] tabular-nums">
                      {summary.annualizedVolatilityPct !== null
                        ? `${summary.annualizedVolatilityPct}%`
                        : 'N/A'}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#10B981]">Observed Empirical</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-[#ECEFF4]">AI Forward Forecast &amp; Brier Calibration</td>
                    <td className="px-4 py-3 font-mono text-[#9AA4B2]">Phase 3</td>
                    <td className="px-4 py-3 font-mono text-[#667085] tabular-nums">--</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-amber-400">Awaiting Gemini Engine</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <EmptyStatePanel
            code="PHASE_3_CALIBRATION_PENDING"
            title="Forward AI predictions are disabled until Gemini synthesis is integrated"
            description="All metrics above are strictly empirical statistics computed from historical Yahoo Finance bars. SignalGuard AI never fabricates forward price targets or synthetic forecast probabilities."
          />
        </>
      )}
    </div>
  )
}
