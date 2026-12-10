import { useEffect, useState } from 'react'
import {
  RotateCcw,
  ShieldCheck,
  Wallet,
  TrendingUp,
  PieChart,
  Plus,
  Trash2,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react'
import { toast } from 'sonner'

const INITIAL_CAPITAL = 100000
const STORAGE_KEY = 'signalguard-paper-portfolio-v1'

const DEFAULT_GUARDRAILS = {
  maxPositionPct: 10,
  maxDrawdownStopPct: 8,
  minConfidencePct: 70,
  cashReserveFloorPct: 25,
}

const COLORS = [
  '#10B981',
  '#38BDF8',
  '#F59E0B',
  '#818CF8',
  '#F472B6',
  '#94A3B8',
]

const money = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(value)

const panel =
  'rounded-md border border-[#1F242D] bg-[#11141A]'

const inputClass =
  'h-10 w-full rounded border border-[#2C3340] bg-[#0E1116] px-3 text-[12px] text-[#ECEFF4] focus:border-[#10B981] focus:outline-none'

const buttonClass =
  'inline-flex items-center justify-center gap-2 rounded border border-[#2C3340] bg-[#161A22] px-3 py-2 text-[12px] text-[#ECEFF4] transition-colors hover:border-[#10B981]'

function loadPortfolio() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))

    if (
      saved &&
      Array.isArray(saved.positions) &&
      Number.isFinite(saved.cash) &&
      saved.cash >= 0 &&
      saved.positions.every(
        (p) =>
          typeof p.symbol === 'string' &&
          Number.isFinite(p.quantity) &&
          p.quantity > 0 &&
          Number.isFinite(p.entryPrice) &&
          p.entryPrice > 0 &&
          Number.isFinite(p.currentPrice) &&
          p.currentPrice > 0
      )
    ) {
      return saved
    }
  } catch {
    // Invalid storage: restore initial state.
  }

  return {
    cash: INITIAL_CAPITAL,
    positions: [],
    guardrails: DEFAULT_GUARDRAILS,
  }
}

function MetricCard({ label, value, detail, icon: Icon, color }) {
  return (
    <div className={`${panel} p-4`}>
      <div className="flex items-center justify-between">
        <p className="font-mono text-[10px] uppercase tracking-wider text-[#667085]">
          {label}
        </p>
        <Icon className="h-4 w-4 text-[#10B981]" />
      </div>

      <p
        className="mt-3 font-mono text-xl font-semibold tabular-nums"
        style={{ color: color || '#ECEFF4' }}
      >
        {value}
      </p>

      <p className="mt-1 text-[11px] text-[#9AA4B2]">
        {detail}
      </p>
    </div>
  )
}

function GuardrailSlider({
  label,
  value,
  min,
  max,
  onChange,
  description,
}) {
  return (
    <div>
      <div className="flex justify-between text-[12px]">
        <span className="text-[#ECEFF4]">{label}</span>
        <span className="font-mono text-[#10B981]">
          {value}%
        </span>
      </div>

      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 w-full accent-[#10B981]"
      />

      <p className="mt-1 text-[10px] text-[#667085]">
        {description}
      </p>
    </div>
  )
}

export function PaperPortfolioView({
  symbol,
  bundle,
  onRefresh,
}) {
  const [initial] = useState(loadPortfolio)

  const [cash, setCash] = useState(initial.cash)
  const [positions, setPositions] = useState(initial.positions)

  const [guardrails, setGuardrails] = useState({
    ...DEFAULT_GUARDRAILS,
    ...initial.guardrails,
  })

  const [quantity, setQuantity] = useState('1')
  const [entryPrice, setEntryPrice] = useState('')
  const [scenarioPrice, setScenarioPrice] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ cash, positions, guardrails })
      )
    } catch {
      toast.error('Portfolio could not be saved locally')
    }
  }, [cash, positions, guardrails])

  const invested = positions.reduce(
    (sum, p) => sum + p.quantity * p.entryPrice,
    0
  )

  const marketValue = positions.reduce(
    (sum, p) => sum + p.quantity * p.currentPrice,
    0
  )

  const equity = cash + marketValue
  const pnl = equity - INITIAL_CAPITAL

  const returnPct =
    (pnl / INITIAL_CAPITAL) * 100

  const cashPct =
    equity > 0 ? (cash / equity) * 100 : 0

  const capitalLossPct =
    Math.max(0, -returnPct)

  const cashGate =
    cashPct >= guardrails.cashReserveFloorPct

  const lossGate =
    capitalLossPct < guardrails.maxDrawdownStopPct

  const issuerValues = positions.reduce((result, p) => {
    result[p.symbol] =
      (result[p.symbol] || 0) +
      p.quantity * p.currentPrice

    return result
  }, {})

  const allocations = Object.entries(issuerValues).map(
    ([name, value], index) => ({
      name,
      value,
      color: COLORS[index % COLORS.length],
    })
  )

  allocations.push({
    name: 'Virtual Cash',
    value: cash,
    color: '#344054',
  })

  let angle = 0

  const segments = allocations.map((item) => {
    const start = angle

    angle += equity > 0
      ? (item.value / equity) * 360
      : 0

    return `${item.color} ${start}deg ${angle}deg`
  })

  const gradient =
    equity > 0
      ? `conic-gradient(${segments.join(', ')})`
      : '#344054'

  function updateGuardrail(key, value) {
    setGuardrails((previous) => ({
      ...previous,
      [key]: value,
    }))
  }

  function handleAddPosition(event) {
    event.preventDefault()

    const qty = Number(quantity)
    const price = Number(entryPrice)

    if (
      !symbol ||
      !Number.isSafeInteger(qty) ||
      qty <= 0 ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      toast.error('Enter a valid quantity and scenario price')
      return
    }

    const cost = qty * price

    if (cost > cash) {
      toast.error('Insufficient virtual cash')
      return
    }

    if (!lossGate) {
      toast.error('Capital loss threshold has been reached')
      return
    }

    const existingValue = issuerValues[symbol] || 0

    const positionWeight =
      ((existingValue + cost) / equity) * 100

    if (positionWeight > guardrails.maxPositionPct) {
      toast.error('Hypothetical position exceeds weight limit')
      return
    }

    const remainingCashPct =
      ((cash - cost) / equity) * 100

    if (remainingCashPct < guardrails.cashReserveFloorPct) {
      toast.error('Cash reserve floor would be breached')
      return
    }

    const position = {
      id: crypto.randomUUID(),
      symbol,
      quantity: qty,
      entryPrice: price,
      currentPrice: price,
      createdAt: new Date().toISOString(),
    }

    setPositions((previous) => [...previous, position])
    setCash((previous) => previous - cost)
    setEntryPrice('')

    toast.success('Hypothetical allocation recorded')
  }

  function handleScenarioUpdate(event) {
    event.preventDefault()

    const price = Number(scenarioPrice)

    if (
      !selectedId ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      toast.error('Select a position and enter a valid price')
      return
    }

    const selected = positions.find(
      (p) => p.id === selectedId
    )

    if (!selected) return

    setPositions((previous) =>
      previous.map((p) =>
        p.symbol === selected.symbol
          ? { ...p, currentPrice: price }
          : p
      )
    )

    setScenarioPrice('')
    toast.success('Hypothetical scenario updated')
  }

  function handleRemove(position) {
    setCash(
      (previous) =>
        previous + position.quantity * position.currentPrice
    )

    setPositions((previous) =>
      previous.filter((p) => p.id !== position.id)
    )

    if (selectedId === position.id) {
      setSelectedId('')
    }

    toast.success('Hypothetical position closed')
  }

  function handleReset() {
    setCash(INITIAL_CAPITAL)
    setPositions([])
    setGuardrails(DEFAULT_GUARDRAILS)
    setSelectedId('')
    setQuantity('1')
    setEntryPrice('')
    setScenarioPrice('')
    setConfirmReset(false)

    toast.success('Paper portfolio reset')
  }

  return (
    <div className="space-y-6">

      {/* Workspace header */}

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1F242D] pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#10B981]">
            Workspace 06 · Portfolio Intelligence
          </p>

          <h1 className="mt-1 text-xl font-semibold text-[#ECEFF4]">
            Risk-Managed Paper Portfolio
          </h1>

          <p className="mt-1 text-[13px] text-[#9AA4B2]">
            Hypothetical capital allocation and scenario-based risk evaluation.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onRefresh?.()}
            className={buttonClass}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Research
          </button>

          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className={buttonClass}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Portfolio
          </button>
        </div>
      </div>

      {/* Research disclosure */}

      <div className="flex items-start gap-3 rounded border border-[#10B981]/30 bg-[#10B981]/5 p-4">
        <ShieldCheck className="h-5 w-5 shrink-0 text-[#10B981]" />

        <div className="text-[12px] leading-relaxed text-[#9AA4B2]">
          <strong className="text-[#ECEFF4]">
            Educational Simulation Only
          </strong>

          <p className="mt-1">
            All capital and positions are hypothetical.
            Scenario prices are manually entered, not live execution prices.
            No brokerage or real-money transactions are supported.
          </p>
        </div>
      </div>

      {/* Portfolio metrics */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Portfolio Value"
          value={money(equity)}
          detail="Cash + hypothetical holdings"
          icon={Wallet}
        />

        <MetricCard
          label="Available Virtual Cash"
          value={money(cash)}
          detail={`${cashPct.toFixed(2)}% cash allocation`}
          icon={Wallet}
        />

        <MetricCard
          label="Hypothetical P&L"
          value={money(pnl)}
          detail={`${returnPct.toFixed(2)}% total return`}
          icon={TrendingUp}
          color={pnl >= 0 ? '#10B981' : '#F87171'}
        />

        <MetricCard
          label="Allocated Capital"
          value={money(invested)}
          detail={`${positions.length} hypothetical positions`}
          icon={PieChart}
        />
      </div>

      {/* Allocation form and chart */}

      <div className="grid gap-5 lg:grid-cols-2">

        <section className={`${panel} p-4`}>
          <h2 className="text-[14px] font-semibold text-[#ECEFF4]">
            Hypothetical Allocation
          </h2>

          <p className="mt-1 text-[11px] text-[#9AA4B2]">
            Select an issuer in Company Research first.
          </p>

          <form
            onSubmit={handleAddPosition}
            className="mt-4 space-y-4"
          >
            <div>
              <label className="text-[11px] text-[#9AA4B2]">
                Selected Research Symbol
              </label>

              <div className="mt-1 rounded border border-[#2C3340] bg-[#0E1116] p-3 font-mono text-[13px] text-[#10B981]">
                {symbol || 'No symbol selected'}
              </div>

              <p className="mt-1 text-[10px] text-[#667085]">
                {bundle?.loading
                  ? 'Research data loading...'
                  : 'Scenario prices must be entered manually.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-[11px] text-[#9AA4B2]">
                Quantity

                <input
                  type="number"
                  min="1"
                  step="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className={inputClass}
                  required
                />
              </label>

              <label className="space-y-1 text-[11px] text-[#9AA4B2]">
                Hypothetical Entry Price

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="Example: 1000"
                  value={entryPrice}
                  onChange={(e) => setEntryPrice(e.target.value)}
                  className={inputClass}
                  required
                />
              </label>
            </div>

            <div className="flex justify-between rounded border border-[#1F242D] bg-[#0E1116] p-3 text-[12px]">
              <span className="text-[#9AA4B2]">
                Scenario Allocation Cost
              </span>

              <span className="font-mono text-[#ECEFF4]">
                {money(
                  (Number(quantity) || 0) *
                  (Number(entryPrice) || 0)
                )}
              </span>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded bg-[#10B981] py-2.5 text-[12px] font-semibold text-[#07130F] transition-colors hover:bg-[#34D399]"
            >
              <Plus className="h-4 w-4" />
              Add Hypothetical Position
            </button>
          </form>
        </section>

        <section className={`${panel} p-4`}>
          <h2 className="text-[14px] font-semibold text-[#ECEFF4]">
            Portfolio Allocation
          </h2>

          <div className="flex flex-wrap items-center justify-center gap-6 py-6">

            <div
              className="relative flex h-44 w-44 items-center justify-center rounded-full"
              style={{ background: gradient }}
              role="img"
              aria-label="Hypothetical portfolio allocation chart"
            >
              <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-[#11141A]">
                <span className="font-mono text-[10px] text-[#667085]">
                  TOTAL EQUITY
                </span>

                <span className="mt-1 font-mono text-[13px] text-[#ECEFF4]">
                  {money(equity)}
                </span>
              </div>
            </div>

            <div className="min-w-36 space-y-3">
              {allocations.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center gap-2 text-[11px]"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ background: item.color }}
                  />

                  <span className="flex-1 text-[#9AA4B2]">
                    {item.name}
                  </span>

                  <span className="font-mono text-[#ECEFF4]">
                    {equity > 0
                      ? ((item.value / equity) * 100).toFixed(1)
                      : '0.0'}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Risk management */}

      <div className="grid gap-5 lg:grid-cols-2">

        <section className={`${panel} p-4`}>
          <div className="flex justify-between border-b border-[#1F242D] pb-3">
            <h2 className="text-[13px] font-semibold text-[#ECEFF4]">
              Risk Guardrails
            </h2>

            <button
              type="button"
              onClick={() => {
                setGuardrails(DEFAULT_GUARDRAILS)
                toast.success('Guardrails restored')
              }}
              className="text-[11px] text-[#10B981]"
            >
              Restore Defaults
            </button>
          </div>

          <div className="mt-4 space-y-5">
            <GuardrailSlider
              label="Maximum Issuer Weight"
              min={2}
              max={25}
              value={guardrails.maxPositionPct}
              onChange={(value) =>
                updateGuardrail('maxPositionPct', value)
              }
              description="Maximum combined hypothetical exposure per issuer."
            />

            <GuardrailSlider
              label="Capital Loss Threshold"
              min={2}
              max={20}
              value={guardrails.maxDrawdownStopPct}
              onChange={(value) =>
                updateGuardrail('maxDrawdownStopPct', value)
              }
              description="Measured against initial virtual capital, not historical peak equity."
            />

            <GuardrailSlider
              label="Minimum Cash Reserve"
              min={5}
              max={60}
              value={guardrails.cashReserveFloorPct}
              onChange={(value) =>
                updateGuardrail('cashReserveFloorPct', value)
              }
              description="Minimum unallocated virtual cash percentage."
            />

            <div className="rounded border border-[#1F242D] bg-[#0E1116] p-3">
              <p className="text-[12px] text-[#ECEFF4]">
                Gemini Judge Consensus Gate
              </p>

              <p className="mt-1 font-mono text-[11px] text-amber-400">
                NOT EVALUATED
              </p>

              <p className="mt-1 text-[11px] text-[#667085]">
                Requires verified and calibrated AI confidence data.
              </p>
            </div>
          </div>
        </section>

        <section className={`${panel} p-4`}>
          <h2 className="text-[13px] font-semibold text-[#ECEFF4]">
            Risk Exposure Monitor
          </h2>

          <div className="mt-4 space-y-3">

            {[
              {
                label: 'Cash Reserve Gate',
                passed: cashGate,
                detail: `${cashPct.toFixed(2)}% available`,
              },
              {
                label: 'Capital Loss Gate',
                passed: lossGate,
                detail: `${capitalLossPct.toFixed(2)}% capital loss`,
              },
              {
                label: 'Issuer Concentration Gate',
                passed: Object.values(issuerValues).every(
                  (value) =>
                    equity > 0 &&
                    (value / equity) * 100 <=
                      guardrails.maxPositionPct
                ),
                detail: `${guardrails.maxPositionPct}% maximum issuer weight`,
              },
            ].map((gate) => (
              <div
                key={gate.label}
                className="flex items-center justify-between rounded border border-[#1F242D] bg-[#0E1116] p-3"
              >
                <div>
                  <p className="text-[12px] text-[#ECEFF4]">
                    {gate.label}
                  </p>

                  <p className="mt-1 text-[10px] text-[#667085]">
                    {gate.detail}
                  </p>
                </div>

                <span
                  className={`font-mono text-[11px] ${
                    gate.passed
                      ? 'text-[#10B981]'
                      : 'text-red-400'
                  }`}
                >
                  {gate.passed ? 'PASS' : 'BREACHED'}
                </span>
              </div>
            ))}

            <div className="flex gap-2 rounded border border-amber-500/20 bg-amber-500/5 p-3 text-[11px] text-[#9AA4B2]">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />

              Passing a simulated risk threshold does not establish investment safety.
            </div>
          </div>
        </section>
      </div>

      {/* Scenario price editor */}

      <section className={`${panel} p-4`}>
        <h2 className="text-[13px] font-semibold text-[#ECEFF4]">
          Scenario Price Revaluation
        </h2>

        <p className="mt-1 text-[11px] text-[#9AA4B2]">
          Change a hypothetical price to observe portfolio sensitivity.
        </p>

        <form
          onSubmit={handleScenarioUpdate}
          className="mt-4 grid gap-3 md:grid-cols-3"
        >
          <select
            aria-label="Select hypothetical position"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className={inputClass}
            required
          >
            <option value="">Select Position</option>

            {positions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.symbol} — {p.quantity} units
              </option>
            ))}
          </select>

          <input
            aria-label="Hypothetical scenario price"
            type="number"
            min="0.01"
            step="0.01"
            value={scenarioPrice}
            onChange={(e) => setScenarioPrice(e.target.value)}
            placeholder="New hypothetical price"
            className={inputClass}
            required
          />

          <button
            type="submit"
            disabled={!positions.length}
            className={`${buttonClass} disabled:opacity-40`}
          >
            Apply Scenario
          </button>
        </form>
      </section>

      {/* Portfolio ledger */}

      <section className={panel}>
        <div className="flex justify-between border-b border-[#1F242D] p-4">
          <h2 className="text-[13px] font-semibold text-[#ECEFF4]">
            Paper Allocation Ledger
          </h2>

          <span className="font-mono text-[11px] text-[#10B981]">
            {positions.length} POSITIONS
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-left text-[12px]">

            <thead className="bg-[#0E1116] font-mono text-[10px] uppercase text-[#667085]">
              <tr>
                {[
                  'Symbol',
                  'Quantity',
                  'Entry Price',
                  'Scenario Price',
                  'Value',
                  'P&L',
                  'Action',
                ].map((heading) => (
                  <th key={heading} className="p-3">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-[#1F242D]">
              {positions.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="p-8 text-center text-[#667085]"
                  >
                    No hypothetical positions recorded.
                  </td>
                </tr>
              ) : (
                positions.map((position) => {
                  const value =
                    position.quantity * position.currentPrice

                  const profit =
                    value -
                    position.quantity * position.entryPrice

                  return (
                    <tr
                      key={position.id}
                      className="hover:bg-[#161A22]"
                    >
                      <td className="p-3 font-mono text-[#10B981]">
                        {position.symbol}
                      </td>

                      <td className="p-3 text-[#ECEFF4]">
                        {position.quantity}
                      </td>

                      <td className="p-3 text-[#9AA4B2]">
                        {money(position.entryPrice)}
                      </td>

                      <td className="p-3 text-[#9AA4B2]">
                        {money(position.currentPrice)}
                      </td>

                      <td className="p-3 text-[#ECEFF4]">
                        {money(value)}
                      </td>

                      <td
                        className={`p-3 font-mono ${
                          profit >= 0
                            ? 'text-[#10B981]'
                            : 'text-red-400'
                        }`}
                      >
                        {money(profit)}
                      </td>

                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() => handleRemove(position)}
                          className="flex items-center gap-1 text-[11px] text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Close
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Reset confirmation */}

      {confirmReset && (
        <div className="rounded border border-amber-500/30 bg-[#11141A] p-4">
          <h3 className="text-[14px] font-semibold text-[#ECEFF4]">
            Reset Hypothetical Portfolio?
          </h3>

          <p className="mt-2 text-[12px] text-[#9AA4B2]">
            All saved hypothetical positions will be removed and virtual capital will return to ₹1,00,000.
          </p>

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className={buttonClass}
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="rounded bg-red-500 px-4 py-2 text-[12px] font-semibold text-white hover:bg-red-400"
            >
              Confirm Reset
            </button>
          </div>
        </div>
      )}

      <p className="text-center font-mono text-[10px] text-[#667085]">
        SIGNALGUARD AI · DEVNEXUS · LOCAL EDUCATIONAL SANDBOX
      </p>
    </div>
  )
}