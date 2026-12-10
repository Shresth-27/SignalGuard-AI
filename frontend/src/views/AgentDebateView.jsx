import { useState } from 'react'
import { AlertTriangle, Gavel, Play, Shield, TrendingDown, TrendingUp } from 'lucide-react'
import { toast } from 'sonner'
import { SourceCitationBar } from '../components/ui/SourceCitationBar'
import {
  submitJudgeEventContext,
  fetchAnalysisStatus,
  runAgentDebate,
} from '../services/marketApi'

const AGENTS = [
  {
    id: 'bull',
    name: 'Bull Agent',
    role: 'Constructive Thesis Advocate',
    icon: TrendingUp,
    accent: 'text-[#10B981]',
    mandate:
      'Extracts verifiable growth catalysts, margin expansion drivers, and balance-sheet resilience strictly from retrieved market evidence.',
    rules: [
      'Every quantitative claim must reference an EV-* evidence ID and source URL.',
      'Cross-examination is planned for Round 2.',
      'Cannot extrapolate beyond observed market data.',
    ],
  },
  {
    id: 'bear',
    name: 'Bear Agent',
    role: 'Adversarial Skeptic & Counter-Thesis',
    icon: TrendingDown,
    accent: 'text-rose-400',
    mandate:
      'Challenges consensus assumptions by surfacing valuation multiples, volatility spikes, negative news catalysts, and margin risks.',
    rules: [
      'Prioritizes risk disclosures and negative news provenance.',
      'Flags unsupported assumptions in the evidence.',
      'Flags ambiguity when evidence is inconclusive.',
    ],
  },
  {
    id: 'risk',
    name: 'Risk Officer',
    role: 'Downside & Tail-Exposure Auditor',
    icon: Shield,
    accent: 'text-amber-400',
    mandate:
      'Evaluates realized volatility, volume anomalies, and delayed-feed caveats independent of directional bias.',
    rules: [
      'Audits tail-risk assumptions against observed historical volatility.',
      'Enforces research-only uncertainty bounds.',
      'Flags data staleness or market closure status.',
    ],
  },
  {
    id: 'judge',
    name: 'Judge Agent',
    role: 'Adjudicator & Synthesis Arbiter',
    icon: Gavel,
    accent: 'text-[#ECEFF4]',
    mandate:
      'Evaluates argument strength, citation fidelity, and unresolved contradictions across Bull, Bear, and Risk briefs.',
    rules: [
      'Rejects unsupported claims lacking source URL provenance.',
      'Accounts for judge-submitted market event hypotheses.',
      'Documents dissenting rationale in the final research memo.',
    ],
  },
]

const ROUNDS = [
  { id: 'round1', label: 'Round 1 · Opening' },
  { id: 'round2', label: 'Round 2 · Cross-Exam' },
  { id: 'round3', label: 'Round 3 · Judge Ruling' },
]

const EVENT_TYPES = [
  'Earnings / Margin Surprise',
  'Macro / RBI Policy Shift',
  'Regulatory / Governance Event',
  'Sector Supply / Demand Shock',
]

export function AgentDebateView({ symbol = 'RELIANCE.NS', bundle }) {
  const [selectedAgentId, setSelectedAgentId] = useState('bull')
  const [selectedRoundId, setSelectedRoundId] = useState('round1')

  const [eventTitle, setEventTitle] = useState('')
  const [eventType, setEventType] = useState(EVENT_TYPES[0])
  const [horizon, setHorizon] = useState('30D')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [contextRun, setContextRun] = useState(null)
  const [debateResult, setDebateResult] = useState(null)
  const [debateError, setDebateError] = useState('')

  const activeAgent = AGENTS.find((a) => a.id === selectedAgentId) || AGENTS[0]
  const activeRound = ROUNDS.find((r) => r.id === selectedRoundId) || ROUNDS[0]
  const evidencePacket = (contextRun?.eventInput?.symbol === symbol ? contextRun.evidencePacket : null) || bundle?.evidence

  const handleRunContext = async (e) => {
    e.preventDefault()
    if (eventTitle.trim().length < 3 || eventTitle.trim().length > 200) {
      toast.error('Enter a market event title of 3–200 characters.')
      return
    }
    setSubmitting(true)
    setDebateResult(null)
    setDebateError('')
    setContextRun(null)
    try {
      const payload = { symbol, eventTitle: eventTitle.trim(), eventType, horizon, notes }
      const result = await submitJudgeEventContext(payload)
      setContextRun(result)
      toast.success('Market evidence retrieved successfully.')
      const status = await fetchAnalysisStatus()
      if (!status.configured) {
        setDebateError('Market evidence is ready. Authorized Gemini API access is pending.')
        return
      }
      const debate = await runAgentDebate(payload)
      setDebateResult(debate)
      toast.success('Multi-agent analysis completed.')
    } catch (err) {
      setDebateError(err.message)
      toast.error(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const report = debateResult?.symbol === symbol
    ? selectedRoundId === 'round3'
      ? debateResult.agents?.judge?.report
      : selectedRoundId === 'round1' && selectedAgentId !== 'judge'
        ? debateResult.agents?.[selectedAgentId]?.report
        : null
    : null

  return (
    <div className="space-y-6">
      <div className="border-b border-[#1F242D] pb-5">
        <p className="font-mono text-[11px] tracking-wider text-[#10B981] uppercase">
          Workspace 02 · Adversarial Synthesis &amp; Judge Event Control
        </p>
        <h1 className="mt-1 text-[20px] font-semibold tracking-tight text-[#ECEFF4]">
          Bull, Bear, Risk &amp; Judge Debate Interface
        </h1>
        <p className="mt-1 max-w-2xl text-[13px] text-[#9AA4B2]">
          Configure a judge-controlled market event for <span className="font-mono text-[#ECEFF4]">{symbol}</span> and re-run market evidence retrieval and Gemini research when configured.
        </p>
      </div>

      {evidencePacket?.metadata && (
        <SourceCitationBar metadata={evidencePacket.metadata} />
      )}

      {/* Judge-Controlled Market Event Input & Re-Run Interface */}
      <section
        aria-labelledby="judge-event-heading"
        className="rounded-md border border-[#1F242D] bg-[#11141A] p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F242D] pb-3">
          <div>
            <h2 id="judge-event-heading" className="text-[13px] font-semibold text-[#ECEFF4]">
              Judge-Controlled Market Event Input &amp; Analysis Re-Run
            </h2>
            <p className="mt-0.5 text-[11px] text-[#9AA4B2]">
              Inject an evaluation event scenario and refresh available Yahoo Finance evidence for {symbol}.
            </p>
          </div>
          {contextRun && (
            <span className="rounded border border-[#10B981]/40 bg-[#10B981]/10 px-2 py-0.5 font-mono text-[11px] text-[#10B981]">
              {contextRun.runId} · {debateResult?.symbol === symbol ? 'AI_COMPLETE' : contextRun.geminiPipeline?.status || 'EVIDENCE_READY'}
            </span>
          )}
        </div>

        <form onSubmit={handleRunContext} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <label htmlFor="judge-event-title" className="block text-[11px] font-medium text-[#9AA4B2]">
              Market Event Title
            </label>
            <input
              id="judge-event-title"
              type="text"
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
              placeholder="e.g. RBI holds repo rate steady; energy margin pressure"
              className="mt-1 h-9 w-full rounded border border-[#1F242D] bg-[#0E1116] px-3 text-[12px] text-[#ECEFF4] placeholder-[#667085] focus:border-[#10B981] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="judge-event-type" className="block text-[11px] font-medium text-[#9AA4B2]">
              Event Category
            </label>
            <select
              id="judge-event-type"
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              className="mt-1 h-9 w-full rounded border border-[#1F242D] bg-[#0E1116] px-2.5 text-[12px] text-[#ECEFF4] focus:border-[#10B981] focus:outline-none"
            >
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="judge-event-horizon" className="block text-[11px] font-medium text-[#9AA4B2]">
              Horizon
            </label>
            <select
              id="judge-event-horizon"
              value={horizon}
              onChange={(e) => setHorizon(e.target.value)}
              className="mt-1 h-9 w-full rounded border border-[#1F242D] bg-[#0E1116] px-2.5 font-mono text-[12px] text-[#ECEFF4] focus:border-[#10B981] focus:outline-none"
            >
              <option value="7D">7D</option>
              <option value="30D">30D</option>
              <option value="90D">90D</option>
            </select>
          </div>

          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded border border-[#10B981]/60 bg-[#161A22] px-3 text-[12px] font-medium text-[#ECEFF4] transition-colors hover:bg-[#10B981]/15 disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
              <span>{submitting ? 'Running...' : 'Re-Run Context'}</span>
            </button>
          </div>

          <div className="md:col-span-12">
            <label htmlFor="judge-event-notes" className="block text-[11px] font-medium text-[#9AA4B2]">
              Judge Evaluation Notes (Optional)
            </label>
            <input
              id="judge-event-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Specify constraints, focus questions, or risk scenarios for the upcoming Gemini debate..."
              className="mt-1 h-9 w-full rounded border border-[#1F242D] bg-[#0E1116] px-3 text-[12px] text-[#ECEFF4] placeholder-[#667085] focus:border-[#10B981] focus:outline-none"
            />
          </div>
        </form>
      </section>

      {/* Role selector bar */}
      <div
        role="tablist"
        aria-label="Debate agent roles"
        className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4"
      >
        {AGENTS.map((agent) => {
          const Icon = agent.icon
          const selected = agent.id === selectedAgentId
          return (
            <button
              key={agent.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setSelectedAgentId(agent.id)}
              className={`flex items-start gap-3 rounded-md border p-3.5 text-left transition-colors ${
                selected
                  ? 'border-[#10B981]/60 bg-[#161A22]'
                  : 'border-[#1F242D] bg-[#11141A] hover:border-[#2C3340]'
              }`}
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${agent.accent}`} aria-hidden="true" />
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-[#ECEFF4]">
                    {agent.name}
                  </span>
                  <span className="font-mono text-[10px] text-[#667085] uppercase">
                    Phase 3
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-[#9AA4B2]">{agent.role}</p>
              </div>
            </button>
          )
        })}
      </div>

      {/* Round tabs + Debate workspace split */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <section
          aria-labelledby="agent-mandate-heading"
          className="rounded-md border border-[#1F242D] bg-[#11141A] p-4 xl:col-span-4"
        >
          <p className="font-mono text-[10px] tracking-wider text-[#667085] uppercase">
            Active Agent Specification
          </p>
          <h2 id="agent-mandate-heading" className="mt-1.5 text-[15px] font-semibold tracking-tight text-[#ECEFF4]">
            {activeAgent.name} — {activeAgent.role}
          </h2>
          <p className="mt-2 text-[12px] leading-relaxed text-[#9AA4B2]">
            {activeAgent.mandate}
          </p>

          <div className="mt-4 border-t border-[#1F242D] pt-3.5">
            <p className="font-mono text-[10px] tracking-wider text-[#667085] uppercase">
              Operating Constraints
            </p>
            <ul className="mt-2 space-y-2 text-[12px] text-[#9AA4B2]">
              {activeAgent.rules.map((rule) => (
                <li key={rule} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 bg-[#10B981]" aria-hidden="true" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          aria-labelledby="debate-transcript-heading"
          className="rounded-md border border-[#1F242D] bg-[#11141A] xl:col-span-8"
        >
          <div className="flex flex-col gap-3 border-b border-[#1F242D] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 id="debate-transcript-heading" className="shrink-0 whitespace-nowrap text-[13px] font-semibold text-[#ECEFF4]">
              Debate Transcript
            </h2>

            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Debate rounds">
              {ROUNDS.map((round) => {
                const active = round.id === selectedRoundId
                return (
                  <button
                    key={round.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedRoundId(round.id)}
                    className={`whitespace-nowrap rounded border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                      active
                        ? 'border-[#10B981]/60 bg-[#161A22] text-[#ECEFF4]'
                        : 'border-[#1F242D] bg-[#0E1116] text-[#9AA4B2] hover:text-[#ECEFF4]'
                    }`}
                  >
                    {round.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-4 p-4">
            <div className="rounded border border-[#1F242D] bg-[#0E1116] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-[#10B981] uppercase">
                  {submitting ? 'Processing research' : debateResult?.symbol === symbol ? 'AI reports available' : 'Gemini research engine'}
                </span>
                <span className="font-mono text-[11px] text-[#667085]">
                  {evidencePacket ? `${evidencePacket.evidenceCount} Evidence Items Ready` : 'No Evidence Loaded'}
                </span>
              </div>
              <p className="mt-2 text-[13px] font-medium text-[#ECEFF4]">
                {selectedRoundId === 'round3' ? 'Judge Agent' : activeAgent.name} · {activeRound.label} ({symbol})
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-[#9AA4B2]">
                {submitting
                  ? 'Retrieving evidence and checking AI availability…'
                  : selectedRoundId === 'round2'
                    ? 'Cross-examination is not implemented yet.'
                    : selectedRoundId === 'round1' && selectedAgentId === 'judge'
                      ? 'Select Round 3 to view the Judge report.'
                      : report
                        ? 'Generated research report. Verify claims against original sources.'
                        : 'Submit a market event to retrieve evidence and request AI research.'}
              </p>
            </div>

            {debateError && (
              <p role="status" className="rounded border border-amber-500/40 p-3 text-[12px] text-amber-400">
                {debateError}
              </p>
            )}

            {report && (
              <div className="whitespace-pre-wrap wrap-break-word rounded border border-[#1F242D] bg-[#0E1116] p-4 text-[13px] leading-relaxed text-[#ECEFF4]">
                {report}
              </div>
            )}

            <div className="flex items-start gap-2.5 rounded border border-[#1F242D] bg-[#0E1116] px-3.5 py-2.5 text-[12px] text-[#9AA4B2]">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
              <span>
                Agent debate specifications and retrieved evidence are strictly for educational research auditing and do not constitute investment advice.
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}