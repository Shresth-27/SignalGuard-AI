import { useMemo, useState } from 'react'
import {
  ShieldAlert,
  Activity,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  AlertTriangle,
  Eye,
} from 'lucide-react'

import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  ReferenceLine,
} from 'recharts'

import { Dialog } from '../components/ui/Dialog'
import { SkeletonPanel } from '../components/ui/SkeletonPanel'
import { SourceCitationBar } from '../components/ui/SourceCitationBar'

const PERIODS = [
  { id: '1mo', label: '1M' },
  { id: '3mo', label: '3M' },
  { id: '6mo', label: '6M' },
  { id: '1y', label: '1Y' },
]

const FILTERS = [
  'All Alerts',
  'Volume Anomaly',
  'Price Spike',
  'Price Drop',
]

function mean(values) {
  return values.reduce((a, b) => a + b, 0) / values.length
}

function deviation(values) {
  const avg = mean(values)

  return Math.sqrt(
    mean(values.map((v) => (v - avg) ** 2))
  )
}

function scanMarket(bars) {
  const alerts = []
  const chart = []

  for (let i = 1; i < bars.length; i++) {
    const current = bars[i]
    const previous = bars[i - 1]

    const close = Number(current.close)
    const previousClose = Number(previous.close)

    if (
      !Number.isFinite(close) ||
      !Number.isFinite(previousClose) ||
      previousClose <= 0
    ) continue

    const change =
      ((close - previousClose) / previousClose) * 100

    const volumes = bars
      .slice(Math.max(0, i - 20), i)
      .filter((bar) => bar.volume != null)
      .map((bar) => Number(bar.volume))
      .filter((v) => Number.isFinite(v) && v >= 0)

    const volume = Number(current.volume)

    const avgVolume =
      volumes.length >= 10 ? mean(volumes) : 0

    const std =
      volumes.length >= 10 ? deviation(volumes) : 0

    const zScore =
      std > 0 && current.volume != null &&
      Number.isFinite(volume)
        ? (volume - avgVolume) / std
        : null

    const volumeRatio =
      avgVolume > 0 && current.volume != null &&
      Number.isFinite(volume)
        ? volume / avgVolume
        : null

    const volumeAlert =
      zScore !== null &&
      zScore >= 3 &&
      volumeRatio >= 2

    const priceAlert = Math.abs(change) >= 5

    const score =
      (volumeAlert ? 40 : 0) +
      (priceAlert ? 40 : 0) +
      (Math.abs(change) >= 10 ? 20 : 0)

    const date =
      current.label ||
      current.date ||
      current.timestamp ||
      `Session ${i}`

    chart.push({
      date,
      change: Number(change.toFixed(2)),
      zScore:
        zScore === null
          ? null
          : Number(zScore.toFixed(2)),
      score,
    })

    if (volumeAlert || priceAlert) {
      const types = []

      if (volumeAlert) types.push('Volume Anomaly')

      if (priceAlert) {
        types.push(
          change > 0 ? 'Price Spike' : 'Price Drop'
        )
      }

      alerts.push({
        id: `${date}-${i}`,
        date,
        types,
        change,
        volumeRatio,
        zScore,
        score,
        severity:
          score >= 80
            ? 'High'
            : score >= 60
              ? 'Medium'
              : 'Low',
      })
    }
  }

  return {
    alerts: alerts.reverse(),
    chart,
  }
}

function MetricCard({ title, value, subtitle, Icon, color }) {
  return (
    <div className="rounded-md border border-[#1F242D] bg-[#11141A] p-4">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[10px] uppercase tracking-wider text-[#667085]">
          {title}
        </p>
        <Icon className={`h-4 w-4 ${color}`} />
      </div>

      <p className={`mt-3 text-2xl font-semibold ${color}`}>
        {value}
      </p>

      <p className="mt-1 text-[11px] text-[#9AA4B2]">
        {subtitle}
      </p>
    </div>
  )
}

export function ManipulationCenterView({
  symbol,
  period,
  bundle,
  onRefresh,
  onChangeTimeframe,
}) {
  const [filter, setFilter] = useState('All Alerts')
  const [severity, setSeverity] = useState('All')
  const [selectedAlert, setSelectedAlert] = useState(null)

  const history = bundle?.history
  const loading = bundle?.loading
  const bars = history?.bars

  const { alerts, chart } = useMemo(
    () => scanMarket(bars || []),
    [bars]
  )

  const volumeCount = alerts.filter(
    (a) => a.types.includes('Volume Anomaly')
  ).length

  const spikeCount = alerts.filter(
    (a) => a.types.includes('Price Spike')
  ).length

  const dropCount = alerts.filter(
    (a) => a.types.includes('Price Drop')
  ).length

  const maxScore = chart.length
    ? Math.max(...chart.map((a) => a.score))
    : null

  const filteredAlerts = alerts.filter(
    (a) =>
      (filter === 'All Alerts' ||
        a.types.includes(filter)) &&
      (severity === 'All' ||
        a.severity === severity)
  )

  return (
    <div className="space-y-6">

      {/* Header */}

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1F242D] pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#10B981]">
            Workspace 05 · Market Signal Intelligence
          </p>

          <h1 className="mt-1 text-xl font-semibold text-[#ECEFF4]">
            Manipulation Detection &amp; Verification Center
          </h1>

          <p className="mt-1 text-[13px] text-[#9AA4B2]">
            Statistical anomaly screening for {symbol}.
            Unusual activity does not establish market manipulation.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setSelectedAlert(null)
            onRefresh?.()
          }}
          disabled={loading}
          className="flex items-center gap-2 rounded border border-[#2C3340] bg-[#11141A] px-3 py-2 text-xs text-[#ECEFF4] hover:border-[#10B981] disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 text-[#10B981] ${
              loading ? 'animate-spin' : ''
            }`}
          />
          {loading ? 'Scanning...' : 'Refresh Scanner'}
        </button>
      </div>

      {history?.metadata && (
        <SourceCitationBar
          metadata={history.metadata}
          latestBarTimestamp={history.latestBarTimestamp}
        />
      )}

      {/* Timeframe */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono text-[11px] text-[#9AA4B2]">
          HISTORICAL SCAN · {chart.length} OBSERVATIONS
        </span>

        <div className="flex gap-1 rounded border border-[#1F242D] bg-[#0E1116] p-1">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSelectedAlert(null)
                onChangeTimeframe?.(p.id, '1d')
              }}
              className={`rounded px-3 py-1.5 font-mono text-xs transition-colors ${
                period === p.id
                  ? 'bg-[#10B981]/15 text-[#10B981]'
                  : 'text-[#9AA4B2] hover:bg-[#161A22]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <SkeletonPanel rows={5} />
      ) : !chart.length ? (
        <div className="rounded-md border border-[#1F242D] bg-[#11141A] p-8 text-center text-sm text-[#9AA4B2]">
          Insufficient historical data. Refresh the scanner
          or select another timeframe.
        </div>
      ) : (
        <>

          {/* Summary cards */}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

            <MetricCard
              title="Volume Anomalies"
              value={volumeCount}
              subtitle="Unusual volume observations"
              Icon={Activity}
              color="text-amber-400"
            />

            <MetricCard
              title="Price Spikes"
              value={spikeCount}
              subtitle="Daily increases of 5% or more"
              Icon={TrendingUp}
              color="text-[#10B981]"
            />

            <MetricCard
              title="Price Drops"
              value={dropCount}
              subtitle="Daily declines of 5% or more"
              Icon={TrendingDown}
              color="text-rose-400"
            />

            <MetricCard
              title="Peak Anomaly Score"
              value={`${maxScore}/100`}
              subtitle="Rule-based severity, not probability"
              Icon={ShieldAlert}
              color="text-amber-400"
            />

          </div>

          {/* Price anomaly chart */}

          <section className="rounded-md border border-[#1F242D] bg-[#11141A]">
            <div className="flex items-center justify-between border-b border-[#1F242D] px-4 py-3">
              <h2 className="text-sm font-semibold text-[#ECEFF4]">
                Daily Price Anomaly Analysis
              </h2>

              <span className="font-mono text-[10px] text-[#10B981]">
                HISTORICAL DATA
              </span>
            </div>

            <div className="h-72 p-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart}>
                  <CartesianGrid
                    stroke="#1F242D"
                    strokeDasharray="3 3"
                  />

                  <XAxis
                    dataKey="date"
                    tick={{ fill: '#667085', fontSize: 10 }}
                    minTickGap={30}
                  />

                  <YAxis
                    tick={{ fill: '#667085', fontSize: 10 }}
                    tickFormatter={(v) => `${v}%`}
                  />

                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0E1116',
                      borderColor: '#2C3340',
                      color: '#ECEFF4',
                      fontSize: 12,
                    }}
                    formatter={(v) => [`${v}%`, 'Daily Return']}
                  />

                  <ReferenceLine y={5} stroke="#F59E0B" strokeDasharray="4 4" />
                  <ReferenceLine y={-5} stroke="#F59E0B" strokeDasharray="4 4" />
                  <ReferenceLine y={0} stroke="#667085" />

                  <Bar dataKey="change" radius={[2, 2, 0, 0]}>
                    {chart.map((item, index) => (
                      <Cell
                        key={index}
                        fill={
                          item.change >= 0
                            ? '#10B981'
                            : '#F43F5E'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Volume chart */}

          <section className="rounded-md border border-[#1F242D] bg-[#11141A]">
            <div className="border-b border-[#1F242D] px-4 py-3">
              <h2 className="text-sm font-semibold text-[#ECEFF4]">
                Volume Z-Score Distribution
              </h2>

              <p className="mt-1 text-[11px] text-[#9AA4B2]">
                Compared with up to 20 previous sessions.
                Minimum 10 valid volume observations required.
              </p>
            </div>

            <div className="h-64 p-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart}>
                  <CartesianGrid
                    stroke="#1F242D"
                    strokeDasharray="3 3"
                  />

                  <XAxis
                    dataKey="date"
                    tick={{ fill: '#667085', fontSize: 10 }}
                    minTickGap={30}
                  />

                  <YAxis
                    tick={{ fill: '#667085', fontSize: 10 }}
                  />

                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0E1116',
                      borderColor: '#2C3340',
                      color: '#ECEFF4',
                    }}
                  />

                  <ReferenceLine
                    y={3}
                    stroke="#F59E0B"
                    strokeDasharray="4 4"
                  />

                  <Bar dataKey="zScore" name="Volume Z-Score">
                    {chart.map((item, index) => (
                      <Cell
                        key={index}
                        fill={
                          item.zScore >= 3
                            ? '#F59E0B'
                            : '#10B981'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Alert history */}

          <section className="rounded-md border border-[#1F242D] bg-[#11141A]">

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1F242D] px-4 py-3">

              <h2 className="text-sm font-semibold text-[#ECEFF4]">
                Detected Anomaly History
              </h2>

              <span className="font-mono text-[11px] text-[#10B981]">
                {filteredAlerts.length} / {alerts.length} ALERTS
              </span>

            </div>

            <div className="flex flex-wrap items-center gap-2 border-b border-[#1F242D] p-3">

              {FILTERS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFilter(item)}
                  className={`rounded border px-3 py-1.5 text-[11px] ${
                    filter === item
                      ? 'border-[#10B981] bg-[#10B981]/10 text-[#10B981]'
                      : 'border-[#2C3340] text-[#9AA4B2] hover:text-white'
                  }`}
                >
                  {item}
                </button>
              ))}

              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="rounded border border-[#2C3340] bg-[#0E1116] px-3 py-1.5 text-xs text-[#ECEFF4]"
              >
                <option value="All">All Severities</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>

            </div>

            <div className="overflow-x-auto">

              <table className="w-full text-left text-xs">

                <thead className="bg-[#0E1116] font-mono text-[10px] uppercase text-[#667085]">
                  <tr>
                    {[
                      'Date',
                      'Anomaly',
                      'Price Change',
                      'Volume Ratio',
                      'Severity',
                      'Score',
                      'Details',
                    ].map((heading) => (
                      <th key={heading} className="px-4 py-3">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#1F242D]">

                  {filteredAlerts.map((alert) => (
                    <tr
                      key={alert.id}
                      className="hover:bg-[#161A22]"
                    >
                      <td className="px-4 py-3 text-[#9AA4B2]">
                        {alert.date}
                      </td>

                      <td className="px-4 py-3 text-[#ECEFF4]">
                        {alert.types.join(' + ')}
                      </td>

                      <td className={`px-4 py-3 font-mono ${
                        alert.change >= 0
                          ? 'text-[#10B981]'
                          : 'text-rose-400'
                      }`}>
                        {alert.change.toFixed(2)}%
                      </td>

                      <td className="px-4 py-3 font-mono text-[#ECEFF4]">
                        {alert.volumeRatio === null
                          ? 'N/A'
                          : `${alert.volumeRatio.toFixed(2)}x`}
                      </td>

                      <td className={`px-4 py-3 ${
                        alert.severity === 'High'
                          ? 'text-rose-400'
                          : 'text-amber-400'
                      }`}>
                        {alert.severity}
                      </td>

                      <td className="px-4 py-3 font-mono text-[#ECEFF4]">
                        {alert.score}/100
                      </td>

                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setSelectedAlert(alert)}
                          className="flex items-center gap-1.5 rounded border border-[#2C3340] px-2 py-1 text-[#ECEFF4] hover:border-[#10B981]"
                        >
                          <Eye className="h-3 w-3" />
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}

                </tbody>
              </table>

              {!filteredAlerts.length && (
                <div className="p-8 text-center text-xs text-[#9AA4B2]">
                  No anomalies match the selected filters.
                  This does not establish that the market is free
                  from manipulation.
                </div>
              )}

            </div>
          </section>

        </>
      )}

      {/* Verification limitations */}

      <section className="rounded-md border border-[#1F242D] bg-[#11141A] p-4">

        <h2 className="text-sm font-semibold text-[#ECEFF4]">
          Verification Capabilities
        </h2>

        <div className="mt-4 divide-y divide-[#1F242D]">

          {[
            ['Price Anomaly Screening', 'Implemented'],
            ['Volume Anomaly Screening', 'Implemented'],
            ['Statistical Severity Scoring', 'Implemented'],
            ['Narrative-Filing Consistency', 'Additional data required'],
            ['Wash Trading Verification', 'Tick-level data required'],
            ['Document SHA-256 Verification', 'Not implemented'],
          ].map(([name, status]) => (
            <div
              key={name}
              className="flex flex-wrap justify-between gap-2 py-3 text-xs"
            >
              <span className="text-[#ECEFF4]">{name}</span>

              <span className={
                status === 'Implemented'
                  ? 'text-[#10B981]'
                  : 'text-amber-400'
              }>
                {status}
              </span>
            </div>
          ))}

        </div>
      </section>

      {/* Disclaimer */}

      <div className="flex items-start gap-3 rounded-md border border-amber-500/20 bg-amber-500/5 p-4">

        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />

        <p className="text-xs leading-relaxed text-[#9AA4B2]">
          Anomaly alerts are derived from delayed historical
          market observations using predefined statistical
          thresholds. They are not proof of fraud, insider
          trading or market manipulation. Corporate actions,
          earnings announcements and ordinary market events
          may produce similar patterns.
        </p>

      </div>

      {/* Alert inspector */}

      <Dialog
        open={Boolean(selectedAlert)}
        onClose={() => setSelectedAlert(null)}
        title="Anomaly Evidence Inspector"
        subtitle={selectedAlert?.date}
      >

        {selectedAlert && (
          <div className="space-y-4 text-xs text-[#9AA4B2]">

            <div className="rounded border border-[#1F242D] bg-[#0E1116] p-4">

              <p className="text-sm font-semibold text-[#ECEFF4]">
                {selectedAlert.types.join(' + ')}
              </p>

              <p className="mt-2">
                Symbol: {symbol}
              </p>

              <p className="mt-2">
                Daily return: {selectedAlert.change.toFixed(2)}%
              </p>

              <p className="mt-2">
                Volume Z-Score:{' '}
                {selectedAlert.zScore === null
                  ? 'N/A'
                  : selectedAlert.zScore.toFixed(2)}
              </p>

              <p className="mt-2">
                Volume ratio:{' '}
                {selectedAlert.volumeRatio === null
                  ? 'N/A'
                  : `${selectedAlert.volumeRatio.toFixed(2)}x`}
              </p>

              <p className="mt-2">
                Severity: {selectedAlert.severity}
              </p>

              <p className="mt-2">
                Rule-based score: {selectedAlert.score}/100
              </p>

            </div>

            <p>
              Source: Yahoo Finance historical market records.
              This observation requires additional independent
              evidence before any manipulation claim can be made.
            </p>

            <button
              type="button"
              onClick={() => setSelectedAlert(null)}
              className="rounded border border-[#2C3340] px-4 py-2 text-[#ECEFF4] hover:border-[#10B981]"
            >
              Close Inspector
            </button>

          </div>
        )}

      </Dialog>

    </div>
  )
}