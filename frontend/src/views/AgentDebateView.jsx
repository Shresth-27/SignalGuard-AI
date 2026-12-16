import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import {
  AlertTriangle,
  Gavel,
  Play,
  Shield,
  TrendingDown,
  TrendingUp,
  LoaderCircle,
  CheckCircle2,
  BrainCircuit,
  ExternalLink,
  Clock3,
} from 'lucide-react'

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
      'Evaluates claims against available evidence.',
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

// Professional Markdown renderer for AI-generated reports.
function ResearchReport({ report }) {
  return (
    <div className="min-w-0 break-words text-[13px] leading-7 text-[#C9D1DC]">
      <ReactMarkdown
        skipHtml
        components={{
          h1: ({ children }) => (
            <h1 className="mb-4 mt-5 border-b border-[#26313B] pb-3 text-[21px] font-semibold text-[#ECEFF4]">
              {children}
            </h1>
          ),

          h2: ({ children }) => (
            <h2 className="mb-3 mt-6 border-b border-[#26313B] pb-2 text-[17px] font-semibold text-[#10B981]">
              {children}
            </h2>
          ),

          h3: ({ children }) => (
            <h3 className="mb-2 mt-5 text-[15px] font-semibold text-[#ECEFF4]">
              {children}
            </h3>
          ),

          h4: ({ children }) => (
            <h4 className="mb-2 mt-4 font-semibold text-[#ECEFF4]">
              {children}
            </h4>
          ),

          p: ({ children }) => (
            <p className="mb-3 leading-7">
              {children}
            </p>
          ),

          strong: ({ children }) => (
            <strong className="font-semibold text-[#ECEFF4]">
              {children}
            </strong>
          ),

          em: ({ children }) => (
            <em className="text-[#9AA4B2]">
              {children}
            </em>
          ),

          ul: ({ children }) => (
            <ul className="mb-4 ml-5 list-disc space-y-2 marker:text-[#10B981]">
              {children}
            </ul>
          ),

          ol: ({ children }) => (
            <ol className="mb-4 ml-5 list-decimal space-y-3 marker:font-semibold marker:text-[#10B981]">
              {children}
            </ol>
          ),

          li: ({ children }) => (
            <li className="pl-1 leading-7">
              {children}
            </li>
          ),

          blockquote: ({ children }) => (
            <blockquote className="my-4 rounded-r border-l-2 border-[#10B981] bg-[#10B981]/5 px-4 py-2 text-[#9AA4B2]">
              {children}
            </blockquote>
          ),

          code: ({ children }) => (
            <code className="rounded bg-[#161A22] px-1.5 py-0.5 font-mono text-[12px] text-[#10B981]">
              {children}
            </code>
          ),

          pre: ({ children }) => (
            <pre className="my-4 overflow-x-auto rounded border border-[#1F242D] bg-[#11141A] p-3">
              {children}
            </pre>
          ),

          a: ({ href, children }) =>
            /^https?:\/\//i.test(href || '') ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all text-[#10B981] underline decoration-[#10B981]/40 underline-offset-4 hover:text-emerald-300"
              >
                {children}
                <ExternalLink className="ml-1 inline h-3 w-3" />
              </a>
            ) : (
              <span>{children}</span>
            ),

          hr: () => (
            <hr className="my-5 border-[#26313B]" />
          ),

          img: ({ alt }) => (
            <span className="text-[#9AA4B2]">
              {alt || 'Image omitted'}
            </span>
          ),
        }}
      >
        {report}
      </ReactMarkdown>
    </div>
  )
}

export function AgentDebateView({
  symbol = 'RELIANCE.NS',
  bundle,
  aiState,
}) {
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
  const [processingStage, setProcessingStage] = useState('')

  const activeAgent =
    AGENTS.find((a) => a.id === selectedAgentId) || AGENTS[0]

  const activeRound =
    ROUNDS.find((r) => r.id === selectedRoundId) || ROUNDS[0]

  const currentContext =
    contextRun?.eventInput?.symbol === symbol
      ? contextRun
      : null

  const currentDebate =
    debateResult?.symbol === symbol
      ? debateResult
      : null

  const evidencePacket =
    currentContext?.evidencePacket || bundle?.evidence

  const report =
    selectedRoundId === 'round3'
      ? currentDebate?.agents?.judge?.report
      : selectedRoundId === 'round1' &&
          selectedAgentId !== 'judge'
        ? currentDebate?.agents?.[selectedAgentId]?.report
        : null

  const reportAgent =
    selectedRoundId === 'round3'
      ? currentDebate?.agents?.judge
      : currentDebate?.agents?.[selectedAgentId]

  const handleSelectAgent = (agentId) => {
    setSelectedAgentId(agentId)

    if (agentId === 'judge') {
      setSelectedRoundId('round3')
    } else {
      setSelectedRoundId('round1')
    }
  }

  const handleSelectRound = (roundId) => {
    setSelectedRoundId(roundId)

    if (roundId === 'round3') {
      setSelectedAgentId('judge')
    } else if (selectedAgentId === 'judge') {
      setSelectedAgentId('bull')
    }
  }

  const handleRunContext = async (e) => {
    e.preventDefault()

    if (submitting) return

    if (
      eventTitle.trim().length < 3 ||
      eventTitle.trim().length > 200
    ) {
      toast.error(
        'Enter a market event title of 3–200 characters.'
      )
      return
    }

    setSubmitting(true)
    setDebateResult(null)
    setDebateError('')
    setContextRun(null)
    setSelectedAgentId('bull')
    setSelectedRoundId('round1')

    try {
      const payload = {
        symbol,
        eventTitle: eventTitle.trim(),
        eventType,
        horizon,
        notes,
      }

      setProcessingStage('Retrieving market evidence...')

      const result = await submitJudgeEventContext(payload)

      setContextRun(result)

      toast.success(
        'Market evidence retrieved successfully.'
      )

      setProcessingStage('Checking AI provider availability...')

      const status = await fetchAnalysisStatus()

      if (!status.configured) {
        setDebateError(
          'AI Service Not Configured — Market evidence is ready, while Gnani AI debate stays disabled until GNANI_API_KEY is configured.'
        )
        return
      }

      setProcessingStage(
        'Gnani AI is generating Bull, Bear, Risk and Judge reports...'
      )

      const debate = await runAgentDebate(payload)

      setDebateResult(debate)

      toast.success(
        'Multi-agent analysis completed.'
      )
    } catch (err) {
      const message =
        err?.message || 'Research analysis could not be completed.'

      setDebateError(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
      setProcessingStage('')
    }
  }

  return (
    <div className="space-y-6">

      {/* Workspace heading */}

      <div className="border-b border-[#1F242D] pb-5">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <p className="font-mono text-[11px] uppercase tracking-wider text-[#10B981]">
            Workspace 02 · Adversarial Synthesis &amp; Judge Event Control
          </p>

          <span className="inline-flex items-center gap-1.5 rounded border border-[#10B981]/30 bg-[#10B981]/5 px-2.5 py-1 font-mono text-[10px] text-[#10B981]">
            <BrainCircuit className="h-3.5 w-3.5" />
            GNANI AI · EVON V3.5
          </span>

        </div>

        <h1 className="mt-2 text-[20px] font-semibold tracking-tight text-[#ECEFF4]">
          Bull, Bear, Risk &amp; Judge Debate Interface
        </h1>

        <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-[#9AA4B2]">
          Configure a judge-controlled market event for{' '}
          <span className="font-mono text-[#ECEFF4]">
            {symbol}
          </span>{' '}
          and re-run market evidence retrieval and Gnani AI research.
        </p>

      </div>

      {evidencePacket?.metadata && (
        <SourceCitationBar metadata={evidencePacket.metadata} />
      )}

      {/* Market event input */}

      <section
        aria-labelledby="judge-event-heading"
        className="rounded-md border border-[#1F242D] bg-[#11141A] p-4"
      >

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F242D] pb-3">

          <div>

            <h2
              id="judge-event-heading"
              className="text-[13px] font-semibold text-[#ECEFF4]"
            >
              Judge-Controlled Market Event Input &amp; Analysis Re-Run
            </h2>

            <p className="mt-0.5 text-[11px] text-[#9AA4B2]">
              Inject an evaluation event scenario and refresh available Yahoo Finance evidence for {symbol}.
            </p>

          </div>

          {currentContext && (
            <span className="rounded border border-[#10B981]/40 bg-[#10B981]/10 px-2 py-0.5 font-mono text-[11px] text-[#10B981]">

              {currentContext.runId} ·{' '}

              {submitting
                ? 'PROCESSING'
                : currentDebate
                  ? 'AI_COMPLETE'
                  : debateError
                    ? 'AI_INCOMPLETE'
                    : 'EVIDENCE_READY'}

            </span>
          )}

        </div>

        <form
          onSubmit={handleRunContext}
          className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12"
        >

          <div className="md:col-span-5">

            <label
              htmlFor="judge-event-title"
              className="block text-[11px] font-medium text-[#9AA4B2]"
            >
              Market Event Title
            </label>

            <input
              id="judge-event-title"
              type="text"
              value={eventTitle}
              maxLength={200}
              disabled={submitting}
              onChange={(e) => setEventTitle(e.target.value)}
              placeholder="e.g. Quarterly earnings analysis"
              className="mt-1 h-9 w-full rounded border border-[#1F242D] bg-[#0E1116] px-3 text-[12px] text-[#ECEFF4] placeholder-[#667085] focus:border-[#10B981] focus:outline-none disabled:opacity-60"
            />

          </div>

          <div className="md:col-span-3">

            <label
              htmlFor="judge-event-type"
              className="block text-[11px] font-medium text-[#9AA4B2]"
            >
              Event Category
            </label>

            <select
              id="judge-event-type"
              value={eventType}
              disabled={submitting}
              onChange={(e) => setEventType(e.target.value)}
              className="mt-1 h-9 w-full rounded border border-[#1F242D] bg-[#0E1116] px-2.5 text-[12px] text-[#ECEFF4] focus:border-[#10B981] focus:outline-none"
            >

              {EVENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}

            </select>

          </div>

          <div className="md:col-span-2">

            <label
              htmlFor="judge-event-horizon"
              className="block text-[11px] font-medium text-[#9AA4B2]"
            >
              Horizon
            </label>

            <select
              id="judge-event-horizon"
              value={horizon}
              disabled={submitting}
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
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded border border-[#10B981]/60 bg-[#161A22] px-3 text-[12px] font-medium text-[#ECEFF4] transition-colors hover:bg-[#10B981]/15 disabled:cursor-not-allowed disabled:opacity-60"
            >

              {submitting ? (
                <LoaderCircle className="h-3.5 w-3.5 animate-spin text-[#10B981]" />
              ) : (
                <Play className="h-3.5 w-3.5 text-[#10B981]" />
              )}

              <span>
                {submitting ? 'Running...' : 'Re-Run Context'}
              </span>

            </button>

          </div>

          <div className="md:col-span-12">

            <label
              htmlFor="judge-event-notes"
              className="block text-[11px] font-medium text-[#9AA4B2]"
            >
              Judge Evaluation Notes (Optional)
            </label>

            <input
              id="judge-event-notes"
              type="text"
              value={notes}
              maxLength={800}
              disabled={submitting}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Specify constraints, focus questions, or research scenarios..."
              className="mt-1 h-9 w-full rounded border border-[#1F242D] bg-[#0E1116] px-3 text-[12px] text-[#ECEFF4] placeholder-[#667085] focus:border-[#10B981] focus:outline-none"
            />

          </div>

        </form>

      </section>

      {/* Agent selection */}

      <div
        role="tablist"
        aria-label="Debate agent roles"
        className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4"
      >

        {AGENTS.map((agent) => {
          const Icon = agent.icon

          const selected = agent.id === selectedAgentId

          const completed = Boolean(
            currentDebate?.agents?.[agent.id]?.report
          )

          return (
            <button
              key={agent.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => handleSelectAgent(agent.id)}
              className={`flex items-start gap-3 rounded-md border p-3.5 text-left transition-all duration-200 ${
                selected
                  ? 'border-[#10B981]/60 bg-[#161A22]'
                  : 'border-[#1F242D] bg-[#11141A] hover:border-[#2C3340]'
              }`}
            >

              <Icon
                className={`mt-0.5 h-4 w-4 shrink-0 ${agent.accent}`}
                aria-hidden="true"
              />

              <div className="min-w-0 flex-1">

                <div className="flex items-center justify-between gap-2">

                  <span className="text-[13px] font-semibold text-[#ECEFF4]">
                    {agent.name}
                  </span>

                  {completed ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                  ) : (
                    <span className="font-mono text-[10px] uppercase text-[#667085]">
                      AI Agent
                    </span>
                  )}

                </div>

                <p className="mt-0.5 truncate text-[11px] text-[#9AA4B2]">
                  {agent.role}
                </p>

              </div>

            </button>
          )
        })}

      </div>

      {/* Debate workspace */}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">

        {/* Agent specification */}

        <section
          aria-labelledby="agent-mandate-heading"
          className="h-fit rounded-md border border-[#1F242D] bg-[#11141A] p-4 xl:col-span-4"
        >

          <p className="font-mono text-[10px] uppercase tracking-wider text-[#667085]">
            Active Agent Specification
          </p>

          <h2
            id="agent-mandate-heading"
            className="mt-1.5 text-[15px] font-semibold tracking-tight text-[#ECEFF4]"
          >
            {activeAgent.name} — {activeAgent.role}
          </h2>

          <p className="mt-2 text-[12px] leading-relaxed text-[#9AA4B2]">
            {activeAgent.mandate}
          </p>

          <div className="mt-4 border-t border-[#1F242D] pt-3.5">

            <p className="font-mono text-[10px] uppercase tracking-wider text-[#667085]">
              Operating Constraints
            </p>

            <ul className="mt-2 space-y-2 text-[12px] text-[#9AA4B2]">

              {activeAgent.rules.map((rule) => (
                <li key={rule} className="flex items-start gap-2">

                  <span
                    className="mt-1.5 h-1 w-1 shrink-0 bg-[#10B981]"
                    aria-hidden="true"
                  />

                  <span>{rule}</span>

                </li>
              ))}

            </ul>

          </div>

          <div className="mt-5 rounded border border-[#1F242D] bg-[#0E1116] p-3">

            <p className="font-mono text-[10px] uppercase tracking-wider text-[#667085]">
              Research Engine
            </p>

            <div className="mt-2 flex items-center gap-2">

              <BrainCircuit className="h-4 w-4 text-[#10B981]" />

              <span className="text-[12px] font-semibold text-[#ECEFF4]">
                Gnani AI
              </span>

            </div>

            <p className="mt-1 font-mono text-[11px] text-[#9AA4B2]">
              Model: evon-v3.5
            </p>

            <p className="mt-2 text-[11px] leading-relaxed text-[#667085]">
              Evidence-grounded multi-agent research with sequential agent execution.
            </p>

          </div>

        </section>

        {/* Transcript panel */}

        <section
          aria-labelledby="debate-transcript-heading"
          className="min-w-0 rounded-md border border-[#1F242D] bg-[#11141A] xl:col-span-8"
        >

          <div className="flex flex-col gap-3 border-b border-[#1F242D] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">

            <h2
              id="debate-transcript-heading"
              className="shrink-0 whitespace-nowrap text-[13px] font-semibold text-[#ECEFF4]"
            >
              Debate Transcript
            </h2>

            <div
              className="flex flex-wrap gap-1.5"
              role="tablist"
              aria-label="Debate rounds"
            >

              {ROUNDS.map((round) => {
                const active = round.id === selectedRoundId

                return (
                  <button
                    key={round.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectRound(round.id)}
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

            {/* Transcript status */}

            <div className="rounded border border-[#1F242D] bg-[#0E1116] p-4">

              <div className="flex flex-wrap items-center justify-between gap-2">

                <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase text-[#10B981]">

                  {submitting ? (
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                  ) : report ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <BrainCircuit className="h-3.5 w-3.5" />
                  )}

                  {submitting
                    ? 'Processing Research'
                    : report
                      ? 'AI Report Available'
                      : 'Gnani Research Engine'}

                </span>

                <span className="font-mono text-[11px] text-[#667085]">

                  {evidencePacket
                    ? `${evidencePacket.evidenceCount} Evidence Items Ready`
                    : 'No Evidence Loaded'}

                </span>

              </div>

              <p className="mt-2 text-[13px] font-medium text-[#ECEFF4]">

                {selectedRoundId === 'round3'
                  ? 'Judge Agent'
                  : activeAgent.name}

                {' · '}

                {activeRound.label} ({symbol})

              </p>

              <p className="mt-1 text-[12px] leading-relaxed text-[#9AA4B2]">

                {submitting
                  ? processingStage
                  : selectedRoundId === 'round2'
                    ? 'Cross-examination is planned but not yet implemented.'
                    : report
                      ? 'AI-generated research report. Verify claims against original sources.'
                      : 'Submit a market event to retrieve evidence and request AI research.'}

              </p>

            </div>

            {/* Loading indicator */}

            {submitting && (
              <div
                role="status"
                className="rounded border border-[#10B981]/20 bg-[#10B981]/5 p-5"
              >

                <div className="flex items-center gap-3">

                  <LoaderCircle className="h-5 w-5 shrink-0 animate-spin text-[#10B981]" />

                  <div>

                    <p className="text-[13px] font-semibold text-[#ECEFF4]">
                      Research in progress
                    </p>

                    <p className="mt-1 text-[12px] text-[#9AA4B2]">
                      {processingStage}
                    </p>

                  </div>

                </div>

                <div className="mt-4 h-1 overflow-hidden rounded-full bg-[#1F242D]">

                  <div className="h-full w-1/3 animate-pulse rounded-full bg-[#10B981]" />

                </div>

                <p className="mt-3 text-[11px] text-[#667085]">
                  Agents run sequentially to reduce API rate-limit errors. Please wait and avoid submitting again.
                </p>

              </div>
            )}

            {!submitting && !debateError && aiState?.status === 'not-configured' && (
              <div
                role="status"
                className="flex items-start gap-2 rounded border border-amber-500/40 bg-amber-500/5 p-3 text-[12px] text-amber-400"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  AI Service Not Configured — Market evidence retrieval remains active, and multi-agent debate is disabled until GNANI_API_KEY is provided.
                </span>
              </div>
            )}

            {/* Error message */}

            {debateError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded border border-amber-500/40 bg-amber-500/5 p-3 text-[12px] text-amber-400"
              >

                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />

                <span>{debateError}</span>

              </div>
            )}

            {/* Round 2 implementation status */}

            {!submitting && selectedRoundId === 'round2' && (
              <div className="rounded border border-[#1F242D] bg-[#0E1116] p-5">

                <div className="flex items-center gap-2 text-[#9AA4B2]">

                  <Clock3 className="h-4 w-4 text-amber-400" />

                  <span className="text-[13px] font-semibold">
                    Cross-Examination Pending
                  </span>

                </div>

                <p className="mt-2 text-[12px] leading-relaxed text-[#667085]">
                  Dedicated agent-to-agent rebuttal generation is not available in the current research pipeline. Opening reports and the final Judge synthesis are available after a successful analysis.
                </p>

              </div>
            )}

            {/* Formatted AI research report */}

            {report && !submitting && (
              <article className="overflow-hidden rounded-md border border-[#1F242D] bg-[#0E1116]">

                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F242D] bg-[#161A22] px-4 py-3">

                  <div className="flex items-center gap-2">

                    <CheckCircle2 className="h-4 w-4 text-[#10B981]" />

                    <span className="text-[12px] font-semibold text-[#ECEFF4]">
                      Generated Research Report
                    </span>

                  </div>

                  <span className="font-mono text-[10px] uppercase text-[#10B981]">
                    {reportAgent?.provider || 'Gnani AI'}
                    {' · '}
                    {reportAgent?.model || 'evon-v3.5'}
                  </span>

                </div>

                <div className="p-5">

                  <ResearchReport report={report} />

                </div>

                {reportAgent?.generatedAt && (
                  <div className="border-t border-[#1F242D] px-4 py-3 font-mono text-[10px] text-[#667085]">

                    Generated:{' '}

                    {new Date(
                      reportAgent.generatedAt
                    ).toLocaleString('en-IN', {
                      timeZone: 'Asia/Kolkata',
                    })}

                    {' IST'}

                  </div>
                )}

              </article>
            )}

            {/* Research disclaimer */}

            <div className="flex items-start gap-2.5 rounded border border-[#1F242D] bg-[#0E1116] px-3.5 py-2.5 text-[12px] text-[#9AA4B2]">

              <AlertTriangle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500"
                aria-hidden="true"
              />

              <span>
                Agent debate specifications and retrieved evidence are strictly for educational research auditing and do not constitute investment advice. AI-generated claims may contain errors and must be verified against original sources.
              </span>

            </div>

          </div>

        </section>

      </div>

    </div>
  )
}