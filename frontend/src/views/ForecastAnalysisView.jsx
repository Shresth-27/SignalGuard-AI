import { useMemo, useState } from 'react'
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

const HORIZONS = [7, 30, 90]
const SIMULATION_COUNT = 2000

const TOOLTIP_STYLE = {
  backgroundColor: '#0E1116',
  borderColor: '#2C3340',
  borderRadius: '4px',
  fontSize: '11px',
  color: '#ECEFF4',
}

function formatPct(value) {
  return Number.isFinite(value)
    ? `${value.toFixed(2)}%`
    : 'N/A'
}

function percentile(sorted, p) {
  const index = (sorted.length - 1) * p
  const lower = Math.floor(index)
  const upper = Math.ceil(index)

  return sorted[lower] +
    (sorted[upper] - sorted[lower]) * (index - lower)
}

function seededRandom(seed) {
  let state = seed >>> 0

  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}

function simulateHistoricalReturns(returns, horizon) {
  if (returns.length < 30) return null

  const random = seededRandom(2026 + horizon)
  const outcomes = []

  for (let i = 0; i < SIMULATION_COUNT; i++) {
    let growth = 1

    for (let day = 0; day < horizon; day++) {
      const index = Math.floor(random() * returns.length)
      growth *= 1 + returns[index] / 100
    }

    const outcome = (growth - 1) * 100

    if (Number.isFinite(outcome)) {
      outcomes.push(outcome)
    }
  }

  if (!outcomes.length) return null

  outcomes.sort((a, b) => a - b)

  const min = outcomes[0]
  const max = outcomes[outcomes.length - 1]
  const binCount = 16
  const width = Math.max((max - min) / binCount, 0.01)

  const bins = Array.from({ length: binCount }, (_, i) => ({
    label: `${(min + i * width).toFixed(1)}%`,
    midpoint: min + (i + 0.5) * width,
    count: 0,
  }))

  for (const value of outcomes) {
    const index = Math.min(
      binCount - 1,
      Math.max(0, Math.floor((value - min) / width))
    )

    bins[index].count++
  }

  return {
    p10: percentile(outcomes, 0.1),
    p50: percentile(outcomes, 0.5),
    p90: percentile(outcomes, 0.9),
    count: outcomes.length,
    bins,
  }
}

function MetricCard({ label, value, detail, accent = 'text-[#ECEFF4]' }) {
  return (
    <div className="rounded-md border border-[#1F242D] bg-[#11141A] p-4 transition-colors hover:border-[#10B981]/40">
      <p className="font-mono text-[10px] uppercase tracking-wider text-[#667085]">
        {label}
      </p>

      <p className={`mt-2 text-[24px] font-semibold tabular-nums ${accent}`}>
        {value}
      </p>

      <p className="mt-1 text-[11px] text-[#9AA4B2]">
        {detail}
      </p>
    </div>
  )
}

export function ForecastAnalysisView({
  symbol,
  period = '1mo',
  bundle,
  onChangeTimeframe,
}) {
  const [horizon, setHorizon] = useState(30)

  const loading = bundle?.loading
  const history = bundle?.history
  const summary = history?.summary || {}
  const emp = summary.empiricalReturns

  const isDaily = history?.interval === '1d'

  const matchesSelection =
    history?.symbol === symbol &&
    history?.period === period &&
    isDaily

  const barReturns = useMemo(() => {
    if (!matchesSelection) return []

    const bars = Array.isArray(history?.bars)
      ? history.bars
      : []

    const result = []

    for (let i = 1; i < bars.length; i++) {
      const previous = bars[i - 1]?.close
      const current = bars[i]?.close

      if (
        !Number.isFinite(previous) ||
        !Number.isFinite(current) ||
        previous <= 0 ||
        current <= 0
      ) {
        continue
      }

      result.push({
        label: bars[i].label || bars[i].timestamp,
        returnPct: ((current - previous) / previous) * 100,
      })
    }

    return result
  }, [history, matchesSelection])

  const simulation = useMemo(() => {
    return simulateHistoricalReturns(
      barReturns.map((bar) => bar.returnPct),
      horizon
    )
  }, [barReturns, horizon])

  return (
    <div className="space-y-6">

      {/* Workspace Header */}

      <div className="flex flex-col gap-4 border-b border-[#1F242D] pb-5 lg:flex-row lg:items-end lg:justify-between">

        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#10B981]">
            Workspace 03 · Quantitative Research
          </p>

          <h1 className="mt-1 text-[20px] font-semibold tracking-tight text-[#ECEFF4]">
            Historical Return &amp; Scenario Analysis ({symbol})
          </h1>

          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-[#9AA4B2]">
            Explore historical market behavior, realized volatility
            and hypothetical return distributions using statistical
            resampling of available market data.
          </p>
        </div>

        <div className="flex rounded border border-[#1F242D] bg-[#0E1116] p-0.5">
          {PERIODS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={period === opt.id}
              onClick={() => onChangeTimeframe?.(opt.id, '1d')}
              className={`rounded px-3 py-1.5 font-mono text-[11px] transition-colors ${
                period === opt.id
                  ? 'bg-[#161A22] text-[#10B981]'
                  : 'text-[#9AA4B2] hover:text-[#ECEFF4]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

      </div>

      {matchesSelection && history?.metadata && (
        <SourceCitationBar
          metadata={history.metadata}
          latestBarTimestamp={history.latestBarTimestamp}
        />
      )}

      {loading && !matchesSelection ? (
        <SkeletonPanel rows={5} />
      ) : !matchesSelection ? (
        <EmptyStatePanel
          code="DAILY_HISTORY_REQUIRED"
          title="Daily historical data required"
          description="Select a historical sample window to load matching daily market data."
        />
      ) : (
        <>

          {/* Historical Metrics */}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

            <MetricCard
              label="Historical observations"
              value={barReturns.length}
              detail="Valid bar-to-bar returns"
            />

            <MetricCard
              label="Annualized volatility"
              value={formatPct(summary.annualizedVolatilityPct)}
              detail="Observed historical dispersion"
              accent="text-amber-400"
            />

            <MetricCard
              label="Mean daily return"
              value={formatPct(emp?.meanPct)}
              detail="Historical arithmetic mean"
            />

            <MetricCard
              label="Period return"
              value={formatPct(summary.periodChangePct)}
              detail="Observed price change"
            />

          </div>

          {/* Historical Return Chart */}

          <section className="rounded-md border border-[#1F242D] bg-[#11141A]">

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F242D] px-4 py-3">

              <h2 className="text-[13px] font-semibold text-[#ECEFF4]">
                Observed Daily Return Series ({period.toUpperCase()})
              </h2>

              <span className="font-mono text-[10px] text-amber-400">
                HISTORICAL DATA
              </span>

            </div>

            <div className="h-72 w-full p-4">

              {barReturns.length > 0 ? (

                <ResponsiveContainer width="100%" height="100%">

                  <BarChart data={barReturns}>

                    <CartesianGrid
                      stroke="#1F242D"
                      strokeDasharray="3 3"
                    />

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
                      contentStyle={TOOLTIP_STYLE}
                      formatter={(v) => [
                        formatPct(v),
                        'Observed return',
                      ]}
                    />

                    <Bar dataKey="returnPct" radius={[2, 2, 0, 0]}>

                      {barReturns.map((entry, index) => (
                        <Cell
                          key={index}
                          fill={
                            entry.returnPct >= 0
                              ? '#10B981'
                              : '#F43F5E'
                          }
                          fillOpacity={0.8}
                        />
                      ))}

                    </Bar>

                  </BarChart>

                </ResponsiveContainer>

              ) : (

                <div className="flex h-full items-center justify-center text-[12px] text-[#9AA4B2]">
                  Insufficient historical observations.
                </div>

              )}

            </div>

          </section>

          {/* Statistical Simulation */}

          <section className="rounded-md border border-[#1F242D] bg-[#11141A]">

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1F242D] p-4">

              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#10B981]">
                  Statistical Research Engine
                </p>

                <h2 className="mt-1 text-[15px] font-semibold text-[#ECEFF4]">
                  Historical Bootstrap Simulation
                </h2>

                <p className="mt-1 text-[11px] text-[#9AA4B2]">
                  Hypothetical scenarios · Not AI predictions
                </p>
              </div>

              <div className="flex gap-1 rounded border border-[#1F242D] bg-[#0E1116] p-1">

                {HORIZONS.map((days) => (
                  <button
                    key={days}
                    type="button"
                    aria-pressed={horizon === days}
                    onClick={() => setHorizon(days)}
                    className={`rounded px-3 py-1.5 font-mono text-[11px] transition-colors ${
                      horizon === days
                        ? 'bg-[#10B981]/15 text-[#10B981]'
                        : 'text-[#9AA4B2] hover:text-white'
                    }`}
                  >
                    {days} Sessions
                  </button>
                ))}

              </div>

            </div>

            {simulation ? (

              <div className="space-y-4 p-4">

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

                  <MetricCard
                    label="P10 simulated return"
                    value={formatPct(simulation.p10)}
                    detail="10th percentile of simulated outcomes"
                  />

                  <MetricCard
                    label="P50 simulated return"
                    value={formatPct(simulation.p50)}
                    detail="Median simulated outcome"
                  />

                  <MetricCard
                    label="P90 simulated return"
                    value={formatPct(simulation.p90)}
                    detail="90th percentile of simulated outcomes"
                  />

                </div>

                <div className="rounded border border-[#1F242D] bg-[#0E1116] p-4">

                  <div className="mb-4 flex flex-wrap justify-between gap-2">

                    <h3 className="text-[12px] font-semibold text-[#ECEFF4]">
                      Simulated Outcome Distribution
                    </h3>

                    <span className="font-mono text-[10px] text-[#10B981]">
                      {simulation.count.toLocaleString()} SCENARIOS
                    </span>

                  </div>

                  <div className="h-64">

                    <ResponsiveContainer width="100%" height="100%">

                      <BarChart data={simulation.bins}>

                        <CartesianGrid
                          stroke="#1F242D"
                          strokeDasharray="3 3"
                        />

                        <XAxis
                          dataKey="label"
                          tick={{ fill: '#667085', fontSize: 10 }}
                          minTickGap={15}
                        />

                        <YAxis
                          allowDecimals={false}
                          tick={{ fill: '#667085', fontSize: 10 }}
                        />

                        <RechartsTooltip
                          contentStyle={TOOLTIP_STYLE}
                          labelFormatter={(label) =>
                            `Bin lower bound: ${label}`
                          }
                          formatter={(value) => [
                            value,
                            'Simulated outcomes',
                          ]}
                        />

                        <Bar dataKey="count" radius={[3, 3, 0, 0]}>

                          {simulation.bins.map((entry, index) => (
                            <Cell
                              key={index}
                              fill="#10B981"
                              fillOpacity={0.75}
                            />
                          ))}

                        </Bar>

                      </BarChart>

                    </ResponsiveContainer>

                  </div>

                </div>

              </div>

            ) : (

              <div className="p-4">

                <EmptyStatePanel
                  code="INSUFFICIENT_SAMPLE"
                  title="More historical observations required"
                  description="Simulation requires at least 30 valid daily returns. Select a 3M, 6M or 1Y historical window."
                />

              </div>

            )}

          </section>

          {/* Historical Statistics */}

          <section className="rounded-md border border-[#1F242D] bg-[#11141A]">

            <div className="border-b border-[#1F242D] p-4">

              <h2 className="text-[13px] font-semibold text-[#ECEFF4]">
                Empirical Statistics &amp; Model Evaluation
              </h2>

            </div>

            <div className="overflow-x-auto">

              <table className="w-full border-collapse text-left text-[12px]">

                <thead>
                  <tr className="border-b border-[#1F242D] bg-[#0E1116] font-mono text-[10px] uppercase text-[#667085]">
                    <th className="p-3">Metric</th>
                    <th className="p-3">Value</th>
                    <th className="p-3">Classification</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#1F242D]">

                  {[
                    ['Historical P10', formatPct(emp?.p10Pct)],
                    ['Historical P50', formatPct(emp?.p50Pct)],
                    ['Historical P90', formatPct(emp?.p90Pct)],
                    ['Daily standard deviation', formatPct(emp?.stdPct)],
                    ['Annualized volatility', formatPct(summary.annualizedVolatilityPct)],
                  ].map(([label, value]) => (

                    <tr key={label}>

                      <td className="p-3 text-[#ECEFF4]">
                        {label}
                      </td>

                      <td className="p-3 font-mono text-[#ECEFF4]">
                        {value}
                      </td>

                      <td className="p-3 font-mono text-[10px] text-[#10B981]">
                        OBSERVED
                      </td>

                    </tr>

                  ))}

                  <tr>
                    <td className="p-3 text-[#ECEFF4]">
                      Brier Score
                    </td>
                    <td className="p-3 text-[#667085]">
                      N/A
                    </td>
                    <td className="p-3 text-amber-400">
                      Recorded forecasts and outcomes required
                    </td>
                  </tr>

                  <tr>
                    <td className="p-3 text-[#ECEFF4]">
                      Gnani AI forecast calibration
                    </td>
                    <td className="p-3 text-[#667085]">
                      N/A
                    </td>
                    <td className="p-3 text-amber-400">
                      Not implemented
                    </td>
                  </tr>

                </tbody>

              </table>

            </div>

          </section>

          {/* Methodology */}

          <section className="rounded-md border border-[#1F242D] bg-[#11141A] p-4">

            <h2 className="text-[13px] font-semibold text-[#ECEFF4]">
              Methodology &amp; Research Limitations
            </h2>

            <div className="mt-3 space-y-3 text-[12px] leading-relaxed text-[#9AA4B2]">

              <p>
                <strong className="text-[#ECEFF4]">
                  Historical bootstrap:
                </strong>{' '}
                Randomly resamples observed daily returns with
                replacement and compounds them over the selected
                number of trading sessions.
              </p>

              <p>
                <strong className="text-[#ECEFF4]">
                  Reproducibility:
                </strong>{' '}
                A fixed random seed generates repeatable results
                for the same historical sample and horizon.
              </p>

              <p>
                <strong className="text-[#ECEFF4]">
                  Data limitations:
                </strong>{' '}
                Yahoo Finance data is delayed. Unadjusted prices,
                corporate actions, missing observations and
                incomplete trading sessions may distort returns.
              </p>

              <p>
                <strong className="text-[#ECEFF4]">
                  Model limitations:
                </strong>{' '}
                Independent resampling does not capture changing
                market regimes, volatility clustering, news events
                or future economic conditions.
              </p>

              <p>
                <strong className="text-[#ECEFF4]">
                  Brier evaluation:
                </strong>{' '}
                The mean squared difference between recorded event
                probabilities and actual binary outcomes. No score
                is reported until suitable evaluation data exists.
              </p>

            </div>

            <div className="mt-4 rounded border border-amber-500/20 bg-amber-500/5 p-3 text-[11px] leading-relaxed text-amber-400">
              Educational statistical simulation only. Simulated
              percentiles are not calibrated future probabilities,
              guaranteed returns, price targets or investment
              recommendations.
            </div>

          </section>

        </>
      )}

    </div>
  )
}