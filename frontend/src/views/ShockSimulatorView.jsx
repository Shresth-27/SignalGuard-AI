import { useMemo, useState } from 'react'
import {
  Activity,
  Play,
  RotateCcw,
  ShieldAlert,
  TrendingDown,
  SlidersHorizontal,
  Wallet,
  AlertTriangle,
  BarChart3,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  Cell,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts'
import { toast } from 'sonner'
import { SourceCitationBar } from '../components/ui/SourceCitationBar'

const BASELINE = {
  marketShock: 0,
  rateShockBps: 0,
  oilShock: 0,
  liquidityHaircutPct: 0,
  volatilityMultiplier: 1,
  horizonDays: 30,
  capital: 100000,
}

const PRESETS = {
  neutral: {
    label: 'Neutral',
    ...BASELINE,
  },
  market_crash: {
    label: 'Market Crash',
    ...BASELINE,
    marketShock: -20,
    liquidityHaircutPct: 15,
    volatilityMultiplier: 2.5,
  },
  rate_spike: {
    label: 'Rate Shock',
    ...BASELINE,
    rateShockBps: 150,
    volatilityMultiplier: 1.6,
  },
  liquidity_crunch: {
    label: 'Liquidity Crunch',
    ...BASELINE,
    liquidityHaircutPct: 35,
    volatilityMultiplier: 2.2,
    horizonDays: 14,
  },
  oil_shock: {
    label: 'Oil Shock',
    ...BASELINE,
    oilShock: 30,
    volatilityMultiplier: 1.5,
  },
  volatility_shock: {
    label: 'Volatility Shock',
    ...BASELINE,
    volatilityMultiplier: 3,
  },
}

const PANEL =
  'rounded-md border border-[#1F242D] bg-[#11141A]'

const BUTTON =
  'inline-flex items-center justify-center gap-2 rounded border border-[#2C3340] bg-[#0E1116] px-3 py-2 text-[12px] text-[#ECEFF4] transition-colors hover:border-[#10B981]'

const MONEY = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
})

const CHART_TOOLTIP = {
  backgroundColor: '#11141A',
  border: '1px solid #2C3340',
  borderRadius: '6px',
  color: '#ECEFF4',
  fontSize: '12px',
}

function formatPct(value) {
  return Number.isFinite(value)
    ? `${value > 0 ? '+' : ''}${value.toFixed(2)}%`
    : 'N/A'
}

function getHistoricalRows(history) {
  const candidates = [
    history?.bars,
    history?.data?.bars,
    history,
    history?.data,
    history?.prices,
    history?.history,
    history?.candles,
    history?.records,
    history?.rows,
    history?.data?.prices,
    history?.data?.history,
    history?.data?.candles,
    history?.data?.records,
  ]

  return candidates.find(
    (rows) => Array.isArray(rows) && rows.length > 0
  ) || []
}

function calculateHistoricalStats(history) {
  const rows = getHistoricalRows(history)

  const prices = rows
    .map((row) => {
      const close =
        row.close ??
        row.Close ??
        row.adjClose ??
        row.adj_close ??
        row.price

      return {
        close: Number(close),
        date: row.date ?? row.timestamp ?? '',
      }
    })
    .filter((row) =>
      Number.isFinite(row.close) && row.close > 0
    )

  if (prices.length < 11) {
    return null
  }

  const returns = []

  for (let i = 1; i < prices.length; i++) {
    returns.push(
      (prices[i].close / prices[i - 1].close - 1) * 100
    )
  }

  const mean =
    returns.reduce((sum, value) => sum + value, 0) /
    returns.length

  const variance =
    returns.reduce(
      (sum, value) => sum + (value - mean) ** 2,
      0
    ) /
    (returns.length - 1)

  const dailyVolatility = Math.sqrt(variance)

  return {
    observations: returns.length,
    latestClose: prices[prices.length - 1].close,
    dailyVolatility,
    annualizedVolatility:
      dailyVolatility * Math.sqrt(252),
  }
}

function calculateScenario(params, stats) {
  // Illustrative sensitivity assumptions.
  // These are NOT empirically fitted company coefficients.

  const marketImpact = params.marketShock

  const rateImpact =
    -(params.rateShockBps / 100) * 2

  const oilImpact =
    -params.oilShock * 0.15

  const liquidityImpact =
    -params.liquidityHaircutPct * 0.25

  const rawImpact =
    marketImpact +
    rateImpact +
    oilImpact +
    liquidityImpact

  const combinedImpact = Math.max(-100, rawImpact)

  const capital = Number(params.capital)

  const stressedCapital =
    capital * (1 + combinedImpact / 100)

  const capitalChange =
    stressedCapital - capital

  // Volatility changes uncertainty, not directional return.

  const baselineUncertainty = stats
    ? stats.dailyVolatility *
      Math.sqrt(params.horizonDays)
    : null

  const stressedUncertainty =
    baselineUncertainty === null
      ? null
      : baselineUncertainty *
        params.volatilityMultiplier

  const factors = [
    {
      factor: 'Market',
      impact: marketImpact,
    },
    {
      factor: 'Interest Rate',
      impact: rateImpact,
    },
    {
      factor: 'Oil Price',
      impact: oilImpact,
    },
    {
      factor: 'Liquidity',
      impact: liquidityImpact,
    },
  ]

  const severity =
    combinedImpact <= -20
      ? 'Severe'
      : combinedImpact <= -10
        ? 'Elevated'
        : combinedImpact < 0
          ? 'Moderate'
          : 'Neutral / Positive'

  return {
    params: { ...params },
    combinedImpact,
    stressedCapital,
    capitalChange,
    baselineUncertainty,
    stressedUncertainty,
    factors,
    severity,
    generatedAt: new Date().toISOString(),
  }
}

function SliderControl({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  suffix = '',
  description,
  onChange,
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="text-[12px] text-[#ECEFF4]"
        >
          {label}
        </label>

        <span className="font-mono text-[12px] text-[#10B981]">
          {value}{suffix}
        </span>
      </div>

      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) =>
          onChange(Number(event.target.value))
        }
        className="mt-2 w-full cursor-pointer accent-[#10B981]"
      />

      <div className="flex justify-between font-mono text-[10px] text-[#667085]">
        <span>{min}{suffix}</span>
        <span>{max}{suffix}</span>
      </div>

      {description && (
        <p className="mt-1 text-[10px] leading-relaxed text-[#667085]">
          {description}
        </p>
      )}
    </div>
  )
}

function MetricCard({
  label,
  value,
  description,
  icon: Icon,
  color = '#ECEFF4',
}) {
  return (
    <div className={`${PANEL} p-4`}>
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[10px] uppercase tracking-wider text-[#667085]">
          {label}
        </p>

        {Icon && (
          <Icon
            className="h-4 w-4"
            style={{ color }}
          />
        )}
      </div>

      <p
        className="mt-2 text-[23px] font-semibold tabular-nums"
        style={{ color }}
      >
        {value}
      </p>

      <p className="mt-1 text-[11px] text-[#9AA4B2]">
        {description}
      </p>
    </div>
  )
}

export function ShockSimulatorView({
  symbol = 'RELIANCE.NS',
  bundle,
  onRefresh,
}) {
  const [presetKey, setPresetKey] =
    useState('neutral')

  const [params, setParams] =
    useState({ ...BASELINE })

  const [result, setResult] =
    useState(null)

  const [resultSymbol, setResultSymbol] =
    useState(null)

  const history = bundle?.history

  const stats = useMemo(
    () => calculateHistoricalStats(history),
    [history]
  )

  const activeResult =
    resultSymbol === symbol ? result : null

  const isDirty =
    activeResult &&
    Object.keys(BASELINE).some(
      (key) =>
        activeResult.params[key] !== params[key]
    )

  const applyPreset = (key) => {
    const { label: _label, ...values } = PRESETS[key]

    setPresetKey(key)

    setParams((previous) => ({
      ...values,
      capital: previous.capital,
    }))
  }

  const updateParam = (key, value) => {
    setPresetKey('custom')

    setParams((previous) => ({
      ...previous,
      [key]: value,
    }))
  }

  const handleRun = () => {
    if (
      !Number.isFinite(params.capital) ||
      params.capital <= 0
    ) {
      toast.error(
        'Enter a valid hypothetical capital amount.'
      )
      return
    }

    const simulation =
      calculateScenario(params, stats)

    setResult(simulation)
    setResultSymbol(symbol)

    toast.success('Stress simulation completed')
  }

  const handleReset = () => {
    setPresetKey('neutral')
    setParams({ ...BASELINE })
    setResult(null)
    setResultSymbol(null)

    toast.success('Simulation reset')
  }

  const comparisonData = activeResult
    ? [
        {
          scenario: 'Capital',
          baseline: activeResult.params.capital,
          stressed: activeResult.stressedCapital,
        },
      ]
    : []

  const uncertaintyData =
    activeResult?.stressedUncertainty != null
      ? [
          {
            scenario: 'Baseline',
            uncertainty:
              activeResult.baselineUncertainty,
          },
          {
            scenario: 'Stressed',
            uncertainty:
              activeResult.stressedUncertainty,
          },
        ]
      : []

  const metadata =
    history?.metadata ||
    bundle?.evidence?.metadata

  return (
    <div className="space-y-6">

      {/* Workspace Header */}

      <div className="flex flex-col gap-4 border-b border-[#1F242D] pb-5 lg:flex-row lg:items-end lg:justify-between">

        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#10B981]">
            Workspace 07 · Stress Testing Workbench
          </p>

          <h1 className="mt-1 text-[20px] font-semibold tracking-tight text-[#ECEFF4]">
            Market Shock Simulator
          </h1>

          <p className="mt-1 max-w-2xl text-[13px] text-[#9AA4B2]">
            Explore hypothetical macroeconomic stress
            scenarios for {symbol}. Historical volatility
            provides context for uncertainty analysis.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">

          {onRefresh && (
            <button
              type="button"
              onClick={() => onRefresh()}
              disabled={bundle?.loading}
              className={BUTTON}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Refresh Baseline
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            className={BUTTON}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Simulation
          </button>

        </div>
      </div>

      {/* Model Disclosure */}

      <div className="flex items-start gap-3 rounded-md border border-amber-500/25 bg-amber-500/5 p-4">

        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />

        <div>
          <p className="text-[12px] font-semibold text-amber-400">
            Hypothetical Research Model
          </p>

          <p className="mt-1 text-[11px] leading-relaxed text-[#9AA4B2]">
            Directional sensitivities are illustrative
            assumptions, not calibrated company forecasts.
            No real-money execution or investment
            recommendations are provided.
          </p>
        </div>

      </div>

      {metadata && (
        <SourceCitationBar metadata={metadata} />
      )}

      {/* Historical Baseline */}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

        <MetricCard
          label="Selected Symbol"
          value={symbol}
          description="Research reference asset"
          icon={Activity}
          color="#10B981"
        />

        <MetricCard
          label="Reference Close"
          value={
            stats
              ? MONEY.format(stats.latestClose)
              : 'N/A'
          }
          description="Latest supplied historical close"
          icon={BarChart3}
        />

        <MetricCard
          label="Daily Volatility"
          value={
            stats
              ? `${stats.dailyVolatility.toFixed(2)}%`
              : 'N/A'
          }
          description="Historical daily return deviation"
          icon={Activity}
          color="#F59E0B"
        />

        <MetricCard
          label="Annualized Volatility"
          value={
            stats
              ? `${stats.annualizedVolatility.toFixed(2)}%`
              : 'N/A'
          }
          description={
            stats
              ? `${stats.observations} return observations`
              : 'Insufficient compatible history'
          }
          icon={ShieldAlert}
        />

      </div>

      {/* Scenario Presets */}

      <section className={`${PANEL} p-4`}>

        <div className="mb-3 flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[#10B981]" />

          <h2 className="text-[13px] font-semibold text-[#ECEFF4]">
            Stress Scenario Presets
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">

          {Object.entries(PRESETS).map(
            ([key, preset]) => (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(key)}
                aria-pressed={presetKey === key}
                className={`rounded border px-3 py-3 text-[12px] transition-all ${
                  presetKey === key
                    ? 'border-[#10B981]/60 bg-[#10B981]/10 text-[#10B981]'
                    : 'border-[#1F242D] bg-[#0E1116] text-[#9AA4B2] hover:border-[#10B981]/50 hover:text-[#ECEFF4]'
                }`}
              >
                {preset.label}
              </button>
            )
          )}

        </div>

        {presetKey === 'custom' && (
          <p className="mt-3 font-mono text-[10px] text-[#10B981]">
            CUSTOM SCENARIO ACTIVE
          </p>
        )}

      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">

        {/* Scenario Controls */}

        <section className={`${PANEL} p-4 xl:col-span-4`}>

          <div className="border-b border-[#1F242D] pb-3">

            <h2 className="text-[13px] font-semibold text-[#ECEFF4]">
              Scenario Parameter Inputs
            </h2>

            <p className="mt-1 text-[11px] text-[#9AA4B2]">
              Configure independent hypothetical shocks.
            </p>

          </div>

          <div className="mt-4 space-y-5">

            <SliderControl
              id="market-shock"
              label="Market Return Shock"
              value={params.marketShock}
              min={-50}
              max={30}
              suffix="%"
              onChange={(value) =>
                updateParam('marketShock', value)
              }
            />

            <SliderControl
              id="rate-shock"
              label="Interest Rate Shift"
              value={params.rateShockBps}
              min={-200}
              max={300}
              step={25}
              suffix=" bps"
              onChange={(value) =>
                updateParam('rateShockBps', value)
              }
            />

            <SliderControl
              id="oil-shock"
              label="Oil Price Shock"
              value={params.oilShock}
              min={-50}
              max={100}
              step={5}
              suffix="%"
              onChange={(value) =>
                updateParam('oilShock', value)
              }
            />

            <SliderControl
              id="liquidity-shock"
              label="Liquidity Haircut"
              value={params.liquidityHaircutPct}
              min={0}
              max={60}
              step={5}
              suffix="%"
              onChange={(value) =>
                updateParam(
                  'liquidityHaircutPct',
                  value
                )
              }
            />

            <SliderControl
              id="volatility-shock"
              label="Volatility Multiplier"
              value={params.volatilityMultiplier}
              min={0.5}
              max={3.5}
              step={0.1}
              suffix="x"
              description="Changes uncertainty, not directional return."
              onChange={(value) =>
                updateParam(
                  'volatilityMultiplier',
                  value
                )
              }
            />

            <SliderControl
              id="scenario-horizon"
              label="Uncertainty Horizon"
              value={params.horizonDays}
              min={7}
              max={90}
              suffix=" sessions"
              onChange={(value) =>
                updateParam('horizonDays', value)
              }
            />

            <div>

              <label
                htmlFor="scenario-capital"
                className="text-[12px] text-[#ECEFF4]"
              >
                Hypothetical Capital (INR)
              </label>

              <input
                id="scenario-capital"
                type="number"
                min={1}
                value={params.capital}
                onChange={(event) =>
                  updateParam(
                    'capital',
                    Number(event.target.value)
                  )
                }
                className="mt-2 h-10 w-full rounded border border-[#2C3340] bg-[#0E1116] px-3 font-mono text-[13px] text-[#ECEFF4] outline-none focus:border-[#10B981]"
              />

            </div>

            <button
              type="button"
              onClick={handleRun}
              className="flex h-11 w-full items-center justify-center gap-2 rounded bg-[#10B981] text-[12px] font-semibold text-[#071A13] transition-colors hover:bg-[#34D399]"
            >
              <Play className="h-4 w-4" />
              Run Stress Simulation
            </button>

          </div>

        </section>

        {/* Simulation Output */}

        <section className={`${PANEL} xl:col-span-8`}>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F242D] px-4 py-3">

            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#10B981]" />

              <h2 className="text-[13px] font-semibold text-[#ECEFF4]">
                Stress Simulation Results
              </h2>
            </div>

            <span className="font-mono text-[10px] text-[#10B981]">
              {activeResult
                ? 'SCENARIO COMPUTED'
                : 'READY TO SIMULATE'}
            </span>

          </div>

          {!activeResult ? (

            <div className="flex min-h-96 flex-col items-center justify-center p-6 text-center">

              <Activity className="h-9 w-9 text-[#10B981]" />

              <h3 className="mt-4 text-[15px] font-semibold text-[#ECEFF4]">
                Stress Testing Engine Ready
              </h3>

              <p className="mt-2 max-w-sm text-[12px] leading-relaxed text-[#9AA4B2]">
                Select a preset or configure your own
                scenario, then run the simulation to
                calculate hypothetical capital impact.
              </p>

            </div>

          ) : (

            <div className="space-y-5 p-4">

              {isDirty && (
                <div className="flex items-center gap-2 rounded border border-amber-500/30 bg-amber-500/5 p-3 text-[11px] text-amber-400">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Parameters changed. Run again to
                  update the displayed results.
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                <MetricCard
                  label="Combined Scenario Impact"
                  value={formatPct(
                    activeResult.combinedImpact
                  )}
                  description="Illustrative directional change"
                  icon={TrendingDown}
                  color={
                    activeResult.combinedImpact < 0
                      ? '#F87171'
                      : '#10B981'
                  }
                />

                <MetricCard
                  label="Stressed Capital"
                  value={MONEY.format(
                    activeResult.stressedCapital
                  )}
                  description="Hypothetical ending value"
                  icon={Wallet}
                />

                <MetricCard
                  label="Capital Change"
                  value={MONEY.format(
                    activeResult.capitalChange
                  )}
                  description="Difference from baseline"
                  icon={Activity}
                  color={
                    activeResult.capitalChange < 0
                      ? '#F87171'
                      : '#10B981'
                  }
                />

                <MetricCard
                  label="Scenario Severity"
                  value={activeResult.severity}
                  description="Illustrative rule-based category"
                  icon={ShieldAlert}
                  color={
                    activeResult.combinedImpact <= -10
                      ? '#F59E0B'
                      : '#10B981'
                  }
                />

              </div>

              {/* Capital Comparison */}

              <div className="rounded border border-[#1F242D] bg-[#0E1116] p-3">

                <h3 className="text-[12px] font-semibold text-[#ECEFF4]">
                  Baseline vs Stressed Capital
                </h3>

                <div className="mt-3 h-64">

                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >

                    <BarChart data={comparisonData}>

                      <CartesianGrid
                        stroke="#1F242D"
                        strokeDasharray="3 3"
                      />

                      <XAxis
                        dataKey="scenario"
                        tick={{ fill: '#9AA4B2', fontSize: 11 }}
                      />

                      <YAxis
                        width={75}
                        tick={{ fill: '#9AA4B2', fontSize: 10 }}
                        tickFormatter={(value) =>
                          `₹${Math.round(value).toLocaleString('en-IN')}`
                        }
                      />

                      <Tooltip
                        contentStyle={CHART_TOOLTIP}
                        formatter={(value) =>
                          MONEY.format(Number(value))
                        }
                      />

                      <Legend />

                      <Bar
                        dataKey="baseline"
                        name="Baseline"
                        fill="#10B981"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={100}
                      />

                      <Bar
                        dataKey="stressed"
                        name="Stressed"
                        fill="#F59E0B"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={100}
                      />

                    </BarChart>

                  </ResponsiveContainer>

                </div>

              </div>

              {/* Risk Factor Contributions */}

              <div className="rounded border border-[#1F242D] bg-[#0E1116] p-3">

                <h3 className="text-[12px] font-semibold text-[#ECEFF4]">
                  Individual Shock Contributions
                </h3>

                <p className="mt-1 text-[10px] text-[#667085]">
                  Percentage-point contributions before
                  the total-loss floor.
                </p>

                <div className="mt-3 h-64">

                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >

                    <BarChart
                      data={activeResult.factors}
                    >

                      <CartesianGrid
                        stroke="#1F242D"
                        strokeDasharray="3 3"
                      />

                      <XAxis
                        dataKey="factor"
                        tick={{ fill: '#9AA4B2', fontSize: 10 }}
                      />

                      <YAxis
                        tick={{ fill: '#9AA4B2', fontSize: 10 }}
                        tickFormatter={(value) => `${value}%`}
                      />

                      <ReferenceLine
                        y={0}
                        stroke="#667085"
                      />

                      <Tooltip
                        contentStyle={CHART_TOOLTIP}
                        formatter={(value) =>
                          formatPct(Number(value))
                        }
                      />

                      <Bar
                        dataKey="impact"
                        name="Factor impact"
                        radius={[3, 3, 0, 0]}
                      >

                        {activeResult.factors.map(
                          (factor) => (
                            <Cell
                              key={factor.factor}
                              fill={
                                factor.impact < 0
                                  ? '#F87171'
                                  : '#10B981'
                              }
                            />
                          )
                        )}

                      </Bar>

                    </BarChart>

                  </ResponsiveContainer>

                </div>

              </div>

              {/* Volatility Comparison */}

              <div className="rounded border border-[#1F242D] bg-[#0E1116] p-3">

                <h3 className="text-[12px] font-semibold text-[#ECEFF4]">
                  Historical Volatility Stress
                </h3>

                <p className="mt-1 text-[11px] text-[#9AA4B2]">
                  {activeResult.params.horizonDays} trading
                  sessions · Square-root-of-time approximation
                </p>

                {uncertaintyData.length > 0 ? (

                  <div className="mt-3 h-56">

                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >

                      <BarChart data={uncertaintyData}>

                        <CartesianGrid
                          stroke="#1F242D"
                          strokeDasharray="3 3"
                        />

                        <XAxis
                          dataKey="scenario"
                          tick={{ fill: '#9AA4B2', fontSize: 11 }}
                        />

                        <YAxis
                          tickFormatter={(value) => `${value}%`}
                          tick={{ fill: '#9AA4B2', fontSize: 10 }}
                        />

                        <Tooltip
                          contentStyle={CHART_TOOLTIP}
                          formatter={(value) =>
                            `${Number(value).toFixed(2)}%`
                          }
                        />

                        <Bar
                          dataKey="uncertainty"
                          name="Volatility"
                          radius={[4, 4, 0, 0]}
                          maxBarSize={100}
                        >

                          <Cell fill="#10B981" />
                          <Cell fill="#F59E0B" />

                        </Bar>

                      </BarChart>

                    </ResponsiveContainer>

                  </div>

                ) : (

                  <p className="mt-4 rounded border border-amber-500/20 p-3 text-[11px] text-amber-400">
                    Historical volatility unavailable.
                    At least 11 compatible historical
                    closing prices are required.
                  </p>

                )}

              </div>

              <p className="font-mono text-[10px] text-[#667085]">
                COMPUTED: {activeResult.generatedAt}
              </p>

            </div>

          )}

        </section>

      </div>

      {/* Scenario Comparison Matrix */}

      <section className={PANEL}>

        <div className="border-b border-[#1F242D] px-4 py-3">

          <h2 className="text-[13px] font-semibold text-[#ECEFF4]">
            Preset Scenario Comparison
          </h2>

          <p className="mt-1 text-[11px] text-[#9AA4B2]">
            Compare illustrative outcomes using the
            same hypothetical starting capital.
          </p>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full text-left text-[12px]">

            <thead className="border-b border-[#1F242D] bg-[#0E1116] font-mono text-[10px] uppercase text-[#667085]">

              <tr>
                <th className="px-4 py-3">Scenario</th>
                <th className="px-4 py-3">Impact</th>
                <th className="px-4 py-3">Capital</th>
                <th className="px-4 py-3">Volatility</th>
                <th className="px-4 py-3">Severity</th>
              </tr>

            </thead>

            <tbody className="divide-y divide-[#1F242D]">

              {Object.entries(PRESETS).map(
                ([key, preset]) => {

                  const scenario = calculateScenario(
                    {
                      ...preset,
                      capital: params.capital,
                    },
                    stats
                  )

                  return (

                    <tr
                      key={key}
                      className="transition-colors hover:bg-[#161A22]"
                    >

                      <td className="px-4 py-3">

                        <button
                          type="button"
                          onClick={() => applyPreset(key)}
                          className="text-left font-medium text-[#ECEFF4] hover:text-[#10B981]"
                        >
                          {preset.label}
                        </button>

                      </td>

                      <td
                        className={`px-4 py-3 font-mono ${
                          scenario.combinedImpact < 0
                            ? 'text-red-400'
                            : 'text-[#10B981]'
                        }`}
                      >
                        {formatPct(scenario.combinedImpact)}
                      </td>

                      <td className="px-4 py-3 font-mono text-[#ECEFF4]">
                        {MONEY.format(scenario.stressedCapital)}
                      </td>

                      <td className="px-4 py-3 font-mono text-[#9AA4B2]">
                        {preset.volatilityMultiplier}x
                      </td>

                      <td className="px-4 py-3 text-[#9AA4B2]">
                        {scenario.severity}
                      </td>

                    </tr>

                  )

                }
              )}

            </tbody>

          </table>

        </div>

      </section>

      {/* Methodology */}

      <section className={`${PANEL} p-4`}>

        <h2 className="flex items-center gap-2 text-[13px] font-semibold text-[#ECEFF4]">
          <ShieldAlert className="h-4 w-4 text-[#10B981]" />
          Model Methodology & Limitations
        </h2>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">

          {[
            [
              'Market Sensitivity',
              'Market shock is applied directly with an illustrative sensitivity of 1.0.',
            ],
            [
              'Interest Rate Sensitivity',
              'Each 100 bps increase contributes an assumed negative 2 percentage points.',
            ],
            [
              'Oil Price Sensitivity',
              'Oil price change is multiplied by an assumed coefficient of -0.15. Actual issuer sensitivity may differ.',
            ],
            [
              'Liquidity Sensitivity',
              'Liquidity haircut is multiplied by an illustrative coefficient of -0.25.',
            ],
            [
              'Volatility Scaling',
              'Historical daily volatility is multiplied by the square root of the selected trading sessions and the volatility multiplier.',
            ],
            [
              'Model Limitations',
              'Additive shocks ignore interactions, correlations and nonlinear market behavior. No probability or calibrated forecast is implied.',
            ],
          ].map(([title, description]) => (

            <div
              key={title}
              className="rounded border border-[#1F242D] bg-[#0E1116] p-3"
            >

              <p className="text-[12px] font-medium text-[#ECEFF4]">
                {title}
              </p>

              <p className="mt-1 text-[11px] leading-relaxed text-[#9AA4B2]">
                {description}
              </p>

            </div>

          ))}

        </div>

      </section>

      <p className="text-center font-mono text-[10px] tracking-wider text-[#667085]">
        SIGNALGUARD AI · DEVNEXUS · EDUCATIONAL STRESS TESTING ENGINE
      </p>

    </div>
  )
}