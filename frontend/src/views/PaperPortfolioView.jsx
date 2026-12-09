import { useState } from 'react'
import { RotateCcw, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { EmptyStatePanel } from '../components/ui/EmptyStatePanel'

const DEFAULT_GUARDRAILS = {
  maxPositionPct: 10,
  maxDrawdownStopPct: 8,
  minConfidencePct: 70,
  cashReserveFloorPct: 25,
}

export function PaperPortfolioView() {
  const [guardrails, setGuardrails] = useState(DEFAULT_GUARDRAILS)

  const handleReset = () => {
    setGuardrails(DEFAULT_GUARDRAILS)
    toast.success('Paper risk guardrails restored to baseline defaults')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-[#1F242D] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-[11px] tracking-wider text-[#10B981] uppercase">
            Workspace 06 · Non-Execution Risk Sandbox
          </p>
          <h1 className="mt-1 text-[20px] font-semibold tracking-tight text-[#ECEFF4]">
            Risk-Managed Paper Portfolio Workspace
          </h1>
          <p className="mt-1 max-w-2xl text-[13px] text-[#9AA4B2]">
            Hypothetical position-sizing guardrail configuration for academic evaluation. Real-money order routing and brokerage APIs are permanently disabled.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex h-9 w-fit items-center gap-2 rounded border border-[#2C3340] bg-[#11141A] px-3 text-[12px] font-medium text-[#ECEFF4] transition-colors hover:border-[#10B981]"
        >
          <RotateCcw className="h-3.5 w-3.5 text-[#9AA4B2]" aria-hidden="true" />
          <span>Reset Guardrails</span>
        </button>
      </div>

      {/* Explicit non-trading compliance strip */}
      <div className="flex items-start gap-3 rounded-md border border-[#10B981]/30 bg-[#10B981]/5 px-4 py-3 text-[12px] text-[#ECEFF4]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
        <p className="leading-relaxed text-[#9AA4B2]">
          <strong className="font-medium text-[#ECEFF4]">Paper Research Constraint:</strong>{' '}
          This workspace models risk limits only. No real-money trading, brokerage credentials, or live capital allocation exists in SignalGuard AI.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Interactive risk constraints */}
        <section
          aria-labelledby="guardrails-heading"
          className="rounded-md border border-[#1F242D] bg-[#11141A] p-4 xl:col-span-5"
        >
          <div className="border-b border-[#1F242D] pb-3">
            <h2 id="guardrails-heading" className="text-[13px] font-semibold text-[#ECEFF4]">
              Paper Risk Guardrail Parameters
            </h2>
            <p className="mt-0.5 text-[11px] text-[#9AA4B2]">
              Adjust local constraint thresholds used to evaluate future paper allocations.
            </p>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <div className="flex items-center justify-between text-[12px]">
                <label htmlFor="max-pos-range" className="text-[#ECEFF4]">
                  Max Single-Position Weight
                </label>
                <span className="font-mono text-[#10B981] tabular-nums">
                  {guardrails.maxPositionPct}%
                </span>
              </div>
              <input
                id="max-pos-range"
                type="range"
                min={2}
                max={25}
                value={guardrails.maxPositionPct}
                onChange={(e) =>
                  setGuardrails((prev) => ({
                    ...prev,
                    maxPositionPct: Number(e.target.value),
                  }))
                }
                className="mt-2 w-full accent-[#10B981]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[12px]">
                <label htmlFor="max-dd-range" className="text-[#ECEFF4]">
                  Drawdown Circuit Breaker
                </label>
                <span className="font-mono text-[#10B981] tabular-nums">
                  {guardrails.maxDrawdownStopPct}%
                </span>
              </div>
              <input
                id="max-dd-range"
                type="range"
                min={2}
                max={20}
                value={guardrails.maxDrawdownStopPct}
                onChange={(e) =>
                  setGuardrails((prev) => ({
                    ...prev,
                    maxDrawdownStopPct: Number(e.target.value),
                  }))
                }
                className="mt-2 w-full accent-[#10B981]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[12px]">
                <label htmlFor="min-conf-range" className="text-[#ECEFF4]">
                  Minimum Judge Consensus Gate
                </label>
                <span className="font-mono text-[#10B981] tabular-nums">
                  {guardrails.minConfidencePct}%
                </span>
              </div>
              <input
                id="min-conf-range"
                type="range"
                min={50}
                max={95}
                value={guardrails.minConfidencePct}
                onChange={(e) =>
                  setGuardrails((prev) => ({
                    ...prev,
                    minConfidencePct: Number(e.target.value),
                  }))
                }
                className="mt-2 w-full accent-[#10B981]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[12px]">
                <label htmlFor="cash-floor-range" className="text-[#ECEFF4]">
                  Unallocated Cash Reserve Floor
                </label>
                <span className="font-mono text-[#10B981] tabular-nums">
                  {guardrails.cashReserveFloorPct}%
                </span>
              </div>
              <input
                id="cash-floor-range"
                type="range"
                min={5}
                max={60}
                value={guardrails.cashReserveFloorPct}
                onChange={(e) =>
                  setGuardrails((prev) => ({
                    ...prev,
                    cashReserveFloorPct: Number(e.target.value),
                  }))
                }
                className="mt-2 w-full accent-[#10B981]"
              />
            </div>
          </div>
        </section>

        {/* Empty positions ledger */}
        <section
          aria-labelledby="paper-ledger-heading"
          className="rounded-md border border-[#1F242D] bg-[#11141A] xl:col-span-7"
        >
          <div className="flex items-center justify-between border-b border-[#1F242D] px-4 py-3">
            <h2 id="paper-ledger-heading" className="text-[13px] font-semibold text-[#ECEFF4]">
              Paper Allocation Ledger
            </h2>
            <span className="font-mono text-[11px] text-[#667085]">
              0 POSITIONS · NO PnL FABRICATED
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[12px]">
              <thead>
                <tr className="border-b border-[#1F242D] bg-[#0E1116] font-mono text-[11px] text-[#667085] uppercase">
                  <th scope="col" className="px-4 py-2.5 font-medium">Issuer</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Paper Weight</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Risk Gate</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-[#9AA4B2]">
                    No paper allocations active. Guardrails ({guardrails.maxPositionPct}% cap,{' '}
                    {guardrails.cashReserveFloorPct}% cash floor) will bind once verified dataset signals run.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <EmptyStatePanel
        code="PAPER_LEDGER_EMPTY"
        title="Portfolio state awaiting verified research runs"
        description="Holdings, exposure metrics, and paper return curves are intentionally empty until the official hackathon dataset is provided."
      />
    </div>
  )
}
