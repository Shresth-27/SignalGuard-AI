import { useState } from 'react'
import { Activity, Play, RotateCcw } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts'
import { toast } from 'sonner'
import { Tooltip } from '../components/ui/Tooltip'

const PRESETS = {
  rate_spike: {
    label: 'Rate Shock (+150 bps)',
    rateShockBps: 150,
    liquidityHaircutPct: 18,
    volatilityMultiplier: 1.6,
    horizonDays: 30,
  },
  liquidity_crunch: {
    label: 'Liquidity Crunch',
    rateShockBps: 75,
    liquidityHaircutPct: 35,
    volatilityMultiplier: 2.2,
    horizonDays: 14,
  },
  custom: {
    label: 'Baseline Neutral',
    rateShockBps: 0,
    liquidityHaircutPct: 0,
    volatilityMultiplier: 1.0,
    horizonDays: 30,
  },
}

export function ShockSimulatorView() {
  const [presetKey, setPresetKey] = useState('rate_spike')
  const [params, setParams] = useState(PRESETS.rate_spike)

  const applyPreset = (key) => {
    setPresetKey(key)
    setParams(PRESETS[key])
  }

  const handleBlockedRun = () => {
    toast.info('Simulation gated: official baseline dataset is required before computing shock impact.')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-[#1F242D] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-[11px] tracking-wider text-[#10B981] uppercase">
            Workspace 07 · Stress Testing Workbench
          </p>
          <h1 className="mt-1 text-[20px] font-semibold tracking-tight text-[#ECEFF4]">
            Live Market Shock Simulator
          </h1>
          <p className="mt-1 max-w-2xl text-[13px] text-[#9AA4B2]">
            Configure macroeconomic and liquidity shock parameters. Impact trajectories remain uncomputed until verified baseline dataset series are loaded.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {Object.entries(PRESETS).map(([key, preset]) => (
            <button
              key={key}
              type="button"
              onClick={() => applyPreset(key)}
              className={`rounded border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                presetKey === key
                  ? 'border-[#10B981]/60 bg-[#161A22] text-[#ECEFF4]'
                  : 'border-[#1F242D] bg-[#0E1116] text-[#9AA4B2] hover:text-[#ECEFF4]'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Parameter workbench */}
        <section
          aria-labelledby="shock-params-heading"
          className="rounded-md border border-[#1F242D] bg-[#11141A] p-4 xl:col-span-4"
        >
          <div className="flex items-center justify-between border-b border-[#1F242D] pb-3">
            <h2 id="shock-params-heading" className="text-[13px] font-semibold text-[#ECEFF4]">
              Scenario Parameter Inputs
            </h2>
            <button
              type="button"
              onClick={() => applyPreset('custom')}
              aria-label="Reset scenario parameters"
              className="inline-flex items-center gap-1 text-[11px] text-[#9AA4B2] hover:text-[#ECEFF4]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Zero</span>
            </button>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <div className="flex items-center justify-between text-[12px]">
                <label htmlFor="rate-shock-input" className="text-[#ECEFF4]">
                  Parallel Rate Shift
                </label>
                <span className="font-mono text-[#10B981] tabular-nums">
                  {params.rateShockBps >= 0 ? `+${params.rateShockBps}` : params.rateShockBps} bps
                </span>
              </div>
              <input
                id="rate-shock-input"
                type="range"
                min={-200}
                max={300}
                step={25}
                value={params.rateShockBps}
                onChange={(e) => {
                  setPresetKey('custom')
                  setParams((p) => ({ ...p, rateShockBps: Number(e.target.value) }))
                }}
                className="mt-2 w-full accent-[#10B981]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[12px]">
                <label htmlFor="liq-haircut-input" className="text-[#ECEFF4]">
                  Liquidity Depth Haircut
                </label>
                <span className="font-mono text-[#10B981] tabular-nums">
                  {params.liquidityHaircutPct}%
                </span>
              </div>
              <input
                id="liq-haircut-input"
                type="range"
                min={0}
                max={60}
                step={5}
                value={params.liquidityHaircutPct}
                onChange={(e) => {
                  setPresetKey('custom')
                  setParams((p) => ({ ...p, liquidityHaircutPct: Number(e.target.value) }))
                }}
                className="mt-2 w-full accent-[#10B981]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[12px]">
                <label htmlFor="vol-mult-input" className="text-[#ECEFF4]">
                  Volatility Regime Multiplier
                </label>
                <span className="font-mono text-[#10B981] tabular-nums">
                  {params.volatilityMultiplier.toFixed(1)}x
                </span>
              </div>
              <input
                id="vol-mult-input"
                type="range"
                min={0.5}
                max={3.5}
                step={0.1}
                value={params.volatilityMultiplier}
                onChange={(e) => {
                  setPresetKey('custom')
                  setParams((p) => ({ ...p, volatilityMultiplier: Number(e.target.value) }))
                }}
                className="mt-2 w-full accent-[#10B981]"
              />
            </div>

            <div className="border-t border-[#1F242D] pt-3">
              <Tooltip content="Requires official market baseline in dataset/ before computing impacts">
                <button
                  type="button"
                  onClick={handleBlockedRun}
                  className="flex h-9 w-full items-center justify-center gap-2 rounded border border-[#2C3340] bg-[#161A22] px-3 text-[12px] font-medium text-[#ECEFF4] transition-colors hover:border-amber-500/60"
                >
                  <Play className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  <span>Run Stress Simulation (Baseline Required)</span>
                </button>
              </Tooltip>
            </div>
          </div>
        </section>

        {/* Empty simulation output chart */}
        <section
          aria-labelledby="shock-output-heading"
          className="rounded-md border border-[#1F242D] bg-[#11141A] xl:col-span-8"
        >
          <div className="flex items-center justify-between border-b border-[#1F242D] px-4 py-3">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
              <h2 id="shock-output-heading" className="text-[13px] font-semibold text-[#ECEFF4]">
                Stress Response Distribution Frame
              </h2>
            </div>
            <span className="font-mono text-[11px] text-[#667085]">
              HORIZON {params.horizonDays}D · STANDBY
            </span>
          </div>

          <div className="relative h-72 w-full p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[]} margin={{ top: 12, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid stroke="#1F242D" strokeDasharray="3 3" />
                <XAxis dataKey="factor" stroke="#667085" tick={{ fill: '#667085', fontSize: 11 }} />
                <YAxis stroke="#667085" domain={[-50, 50]} tick={{ fill: '#667085', fontSize: 11 }} />
                <Bar dataKey="impact" fill="#10B981" />
              </BarChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
              <div className="max-w-md rounded-md border border-[#2C3340] bg-[#0E1116]/95 px-5 py-4 text-center">
                <p className="font-mono text-[11px] tracking-wider text-amber-400 uppercase">
                  Awaiting Baseline Market Series
                </p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-[#9AA4B2]">
                  Configured scenario ({params.rateShockBps >= 0 ? `+${params.rateShockBps}` : params.rateShockBps} bps rate shift, {params.liquidityHaircutPct}% liquidity haircut, {params.volatilityMultiplier.toFixed(1)}x vol) will compute sensitivity bars once official market data arrives.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
