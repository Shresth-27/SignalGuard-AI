import { useState, useEffect, useCallback } from 'react'
import {
  RefreshCw,
  Server,
  ShieldCheck,
  Activity,
  BrainCircuit,
  Database,
  Code2,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Terminal,
  Cpu,
  Globe,
} from 'lucide-react'

import { SkeletonPanel } from '../components/ui/SkeletonPanel'
import { fetchAnalysisStatus } from '../services/marketApi'

const PANEL =
  'rounded-md border border-[#1F242D] bg-[#11141A]'

function StatusBadge({ online, label }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 font-mono text-[10px] ${
        online
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
          : 'border-amber-500/30 bg-amber-500/10 text-amber-400'
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  )
}

function MetricCard({ label, value, icon: Icon, color = '#ECEFF4' }) {
  return (
    <div className="rounded border border-[#1F242D] bg-[#0E1116] p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[10px] uppercase tracking-wider text-[#667085]">
          {label}
        </p>

        <Icon className="h-4 w-4" style={{ color }} />
      </div>

      <p
        className="mt-2 wrap-break-word font-mono text-[16px] font-semibold"
        style={{ color }}
      >
        {value}
      </p>
    </div>
  )
}

function InfoRow({ label, value }) {
  return (
    <div className="flex flex-wrap justify-between gap-3 border-b border-[#1F242D] py-3 last:border-0">
      <span className="text-[12px] text-[#9AA4B2]">
        {label}
      </span>

      <span className="break-all text-right font-mono text-[12px] text-[#ECEFF4]">
        {value ?? 'Unavailable'}
      </span>
    </div>
  )
}

function formatUptime(seconds) {
  if (!Number.isFinite(seconds)) return 'Unavailable'

  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remaining = Math.floor(seconds % 60)

  return `${hours}h ${minutes}m ${remaining}s`
}

export function SettingsView({
  healthState,
  aiState,
  onRefreshHealth,
  onRefreshAiStatus,
}) {
  const [showRawJson, setShowRawJson] = useState(false)
  const [showAiJson, setShowAiJson] = useState(false)

  const [localAiStatus, setLocalAiStatus] = useState(null)
  const [localAiLoading, setLocalAiLoading] = useState(!aiState)
  const [localAiError, setLocalAiError] = useState('')

  const {
    status,
    latencyMs,
    payload,
    errorMessage,
    isRefreshing,
  } = healthState || {}

  const marketService = payload?.marketService

  const backendOnline =
    status === 'connected' && payload?.status === 'ok'

  const marketOnline =
    backendOnline && marketService?.status === 'online'

  const usingSharedAiState = Boolean(aiState)
  const aiStatus = usingSharedAiState ? aiState.payload : localAiStatus
  const aiLoading = usingSharedAiState
    ? aiState.status === 'checking' || Boolean(aiState.isRefreshing)
    : localAiLoading
  const aiError = usingSharedAiState
    ? aiState.status === 'unavailable'
      ? aiState.errorMessage
      : ''
    : localAiError

  const gnaniConfigured = usingSharedAiState
    ? aiState.status === 'configured' && aiState.configured === true
    : !aiError && aiStatus?.configured === true

  const refreshAiStatus = useCallback(async () => {
    if (onRefreshAiStatus) {
      await onRefreshAiStatus()
      return
    }

    setLocalAiLoading(true)
    setLocalAiError('')

    try {
      const response = await fetchAnalysisStatus()
      setLocalAiStatus(response)
    } catch (error) {
      setLocalAiStatus(null)
      setLocalAiError(error.message || 'Analysis API unavailable')
    } finally {
      setLocalAiLoading(false)
    }
  }, [onRefreshAiStatus])

  useEffect(() => {
    if (usingSharedAiState) return undefined

    let active = true
    const controller = new AbortController()

    fetchAnalysisStatus({ signal: controller.signal })
      .then((response) => {
        if (active) {
          setLocalAiStatus(response)
        }
      })
      .catch((error) => {
        if (active && !error?.isCanceled) {
          setLocalAiStatus(null)
          setLocalAiError(
            error.message || 'Analysis API unavailable'
          )
        }
      })
      .finally(() => {
        if (active) {
          setLocalAiLoading(false)
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [usingSharedAiState])

  const refreshAll = async () => {
    if (onRefreshHealth) {
      await onRefreshHealth()
      return
    }
    await refreshAiStatus()
  }

  return (
    <div className="space-y-6">

      {/* Workspace Header */}

      <div className="flex flex-col gap-4 border-b border-[#1F242D] pb-5 sm:flex-row sm:items-end sm:justify-between">

        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#10B981]">
            Workspace 08 · Diagnostics & Governance
          </p>

          <h1 className="mt-1 text-[20px] font-semibold tracking-tight text-[#ECEFF4]">
            System Settings & Diagnostics
          </h1>

          <p className="mt-1 max-w-2xl text-[13px] text-[#9AA4B2]">
            Service connectivity, runtime diagnostics,
            AI configuration, data transparency and
            project governance.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshAll}
          disabled={isRefreshing || aiLoading}
          className="inline-flex h-10 items-center justify-center gap-2 rounded border border-[#2C3340] bg-[#161A22] px-4 text-[12px] font-medium text-[#ECEFF4] transition-colors hover:border-[#10B981] disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 text-[#10B981] ${
              isRefreshing || aiLoading ? 'animate-spin' : ''
            }`}
          />

          {isRefreshing || aiLoading
            ? 'Verifying Services...'
            : 'Refresh All Services'}
        </button>

      </div>

      {/* System Overview */}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

        <MetricCard
          label="Express Backend"
          value={backendOnline ? 'ONLINE' : 'UNAVAILABLE'}
          icon={Server}
          color={backendOnline ? '#10B981' : '#F59E0B'}
        />

        <MetricCard
          label="Market Service"
          value={marketOnline ? 'ONLINE' : 'UNAVAILABLE'}
          icon={Database}
          color={marketOnline ? '#10B981' : '#F59E0B'}
        />

        <MetricCard
          label="Gnani AI Engine"
          value={
            aiLoading
              ? 'CHECKING'
              : aiError
                ? 'UNAVAILABLE'
                : gnaniConfigured
                  ? 'CONFIGURED'
                  : 'NOT CONFIGURED'
          }
          icon={BrainCircuit}
          color={gnaniConfigured ? '#10B981' : '#F59E0B'}
        />

        <MetricCard
          label="API Latency"
          value={
            backendOnline && Number.isFinite(latencyMs)
              ? `${latencyMs} ms`
              : 'N/A'
          }
          icon={Activity}
        />

      </div>

      {/* Backend Diagnostics */}

      {isRefreshing && !payload ? (
        <SkeletonPanel rows={4} />
      ) : (
        <section className={PANEL}>

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1F242D] px-4 py-3">

            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-[#10B981]" />

              <h2 className="text-[13px] font-semibold text-[#ECEFF4]">
                Express Backend Diagnostics
              </h2>
            </div>

            <StatusBadge
              online={backendOnline}
              label={backendOnline ? 'CONNECTED' : 'UNAVAILABLE'}
            />

          </div>

          <div className="p-4">

            {status === 'error' ? (
              <div className="rounded border border-red-500/30 bg-red-500/10 p-3 text-[12px] text-red-400">
                Backend unreachable: {errorMessage}
              </div>
            ) : (
              <div className="grid gap-x-8 md:grid-cols-2">

                <InfoRow
                  label="Service"
                  value={payload?.service}
                />

                <InfoRow
                  label="Node.js Runtime"
                  value={payload?.nodeVersion}
                />

                <InfoRow
                  label="Backend Port"
                  value={payload?.port}
                />

                <InfoRow
                  label="Host"
                  value={payload?.host}
                />

                <InfoRow
                  label="Backend Phase Metadata"
                  value={payload?.phase}
                />

                <InfoRow
                  label="Server Uptime"
                  value={formatUptime(payload?.uptimeSeconds)}
                />

                <InfoRow
                  label="Health Endpoint"
                  value="/api/health"
                />

                <InfoRow
                  label="Last Verified"
                  value={payload?.timestamp}
                />

              </div>
            )}

            <button
              type="button"
              onClick={() => setShowRawJson((prev) => !prev)}
              aria-expanded={showRawJson}
              className="mt-4 flex items-center gap-2 rounded border border-[#2C3340] px-3 py-2 font-mono text-[11px] text-[#9AA4B2] hover:border-[#10B981]"
            >
              <Terminal className="h-3.5 w-3.5" />

              {showRawJson ? 'Hide JSON' : 'Inspect Health JSON'}
            </button>

            {showRawJson && payload && (
              <pre className="mt-3 max-h-96 overflow-auto rounded border border-[#1F242D] bg-[#0A0C0F] p-4 font-mono text-[11px] text-[#10B981]">
                {JSON.stringify(payload, null, 2)}
              </pre>
            )}

          </div>

        </section>
      )}

      {/* Market Service */}

      <section className={PANEL}>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1F242D] px-4 py-3">

          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-[#10B981]" />

            <h2 className="text-[13px] font-semibold text-[#ECEFF4]">
              Python Market Data Service
            </h2>
          </div>

          <StatusBadge
            online={marketOnline}
            label={marketOnline ? 'ONLINE' : 'UNAVAILABLE'}
          />

        </div>

        <div className="p-4">

          <div className="grid gap-x-8 md:grid-cols-2">

            <InfoRow
              label="Service URL"
              value={marketService?.url}
            />

            <InfoRow
              label="Python Runtime"
              value={marketService?.pythonVersion}
            />

            <InfoRow
              label="yfinance Version"
              value={marketService?.yfinanceVersion}
            />

            <InfoRow
              label="Exchange"
              value={marketService?.marketStatus?.exchangeGroup}
            />

            <InfoRow
              label="Reported Market Session"
              value={marketService?.marketStatus?.state}
            />

            <InfoRow
              label="Data Freshness"
              value={
                marketService?.isDelayed === true
                  ? 'Delayed / Not Real-Time'
                  : 'Not Verified'
              }
            />

          </div>

          <div className="mt-4 flex items-start gap-2 rounded border border-amber-500/25 bg-amber-500/5 p-3">

            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />

            <p className="text-[11px] leading-relaxed text-[#9AA4B2]">
              Market data is provided through Yahoo Finance
              using yfinance. Data may be delayed.
              Exchange holidays are not automatically
              detected by the session-status model.
            </p>

          </div>

        </div>

      </section>

      {/* Gnani AI Diagnostics */}

      <section className={PANEL}>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1F242D] px-4 py-3">

          <div className="flex items-center gap-2">

            <BrainCircuit className="h-4 w-4 text-[#10B981]" />

            <h2 className="text-[13px] font-semibold text-[#ECEFF4]">
              Gnani Multi-Agent Engine
            </h2>

          </div>

          <StatusBadge
            online={gnaniConfigured && !aiLoading}
            label={
              aiLoading
                ? 'CHECKING'
                : aiError
                  ? 'UNAVAILABLE'
                  : gnaniConfigured
                    ? 'CONFIGURED'
                    : 'NOT CONFIGURED'
            }
          />

        </div>

        <div className="space-y-4 p-4">

          {aiError && (
            <div className="rounded border border-red-500/30 bg-red-500/10 p-3 text-[12px] text-red-400">
              {aiError}
            </div>
          )}

          <div className="grid gap-x-8 md:grid-cols-2">

            <InfoRow
              label="AI Provider"
              value={aiStatus?.provider || 'Gnani AI'}
            />

            <InfoRow
              label="Analysis Endpoint"
              value="/api/analysis/status"
            />

            <InfoRow
              label="API Configuration"
              value={
                aiLoading
                  ? 'Checking...'
                  : aiError
                    ? 'Unavailable'
                    : gnaniConfigured
                      ? 'Configured'
                      : 'AI Service Not Configured'
              }
            />

            <InfoRow
              label="Registered Agents"
              value={aiStatus?.agents?.length ?? 'N/A'}
            />

          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

            {(aiStatus?.agents || []).map((agent) => (

              <div
                key={agent}
                className="rounded border border-[#1F242D] bg-[#0E1116] p-4"
              >

                <Cpu className="h-5 w-5 text-[#10B981]" />

                <p className="mt-3 text-[13px] font-semibold text-[#ECEFF4]">
                  {agent}
                </p>

                <p className="mt-1 font-mono text-[10px] text-[#9AA4B2]">
                  ROLE REGISTERED
                </p>

              </div>

            ))}

          </div>

          {!gnaniConfigured && !aiLoading && !aiError && (
            <div className="flex items-start gap-3 rounded border border-amber-500/30 bg-amber-500/5 p-4">

              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />

              <div>

                <p className="text-[12px] font-semibold text-amber-400">
                  AI Service Not Configured
                </p>

                <p className="mt-1 text-[11px] leading-relaxed text-[#9AA4B2]">
                  Gnani AI (GNANI_API_KEY) is not configured. Market data,
                  charts, and evidence retrieval remain active, and the
                  application does not fabricate AI responses.
                </p>

              </div>

            </div>
          )}

          {gnaniConfigured && !aiLoading && (
            <p className="text-[11px] text-[#9AA4B2]">
              API configuration detected. Successful model
              execution must be verified separately.
            </p>
          )}

          <button
            type="button"
            onClick={() => setShowAiJson((prev) => !prev)}
            aria-expanded={showAiJson}
            className="flex items-center gap-2 rounded border border-[#2C3340] px-3 py-2 font-mono text-[11px] text-[#9AA4B2] hover:border-[#10B981]"
          >
            <Terminal className="h-3.5 w-3.5" />

            {showAiJson ? 'Hide JSON' : 'Inspect AI Status JSON'}
          </button>

          {showAiJson && aiStatus && (
            <pre className="max-h-96 overflow-auto rounded border border-[#1F242D] bg-[#0A0C0F] p-4 font-mono text-[11px] text-[#10B981]">
              {JSON.stringify(aiStatus, null, 2)}
            </pre>
          )}

        </div>

      </section>

      {/* Project Architecture */}

      <section className={`${PANEL} p-4`}>

        <h2 className="flex items-center gap-2 text-[13px] font-semibold text-[#ECEFF4]">
          <Code2 className="h-4 w-4 text-[#10B981]" />
          System Architecture
        </h2>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">

          {[
            ['Frontend', 'React · Vite · Tailwind CSS', Globe],
            ['API Gateway', 'Node.js · Express', Server],
            ['Market Engine', 'Python · FastAPI · yfinance', Database],
            ['AI Reasoning', 'Gnani AI · Evon v3.5', BrainCircuit],
          ].map(([name, stack, Icon]) => (

            <div
              key={name}
              className="rounded border border-[#1F242D] bg-[#0E1116] p-4"
            >

              <Icon className="h-5 w-5 text-[#10B981]" />

              <p className="mt-3 text-[13px] font-semibold text-[#ECEFF4]">
                {name}
              </p>

              <p className="mt-1 text-[11px] text-[#9AA4B2]">
                {stack}
              </p>

            </div>

          ))}

        </div>

      </section>

      {/* Project Information */}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">

        <section className={`${PANEL} p-4`}>

          <h2 className="flex items-center gap-2 text-[13px] font-semibold text-[#ECEFF4]">
            <Code2 className="h-4 w-4 text-[#10B981]" />
            Project Information
          </h2>

          <div className="mt-3">

            <InfoRow label="Platform" value="SignalGuard AI" />

            <InfoRow label="Team" value="DEVNEXUS" />

            <InfoRow label="Hackathon" value="PromptWaves" />

            <InfoRow
              label="Development Ports"
              value="5173 / 5000 / 8000"
            />

            <InfoRow
              label="Project Type"
              value="Academic Research Prototype"
            />

          </div>

          <div className="mt-4 rounded border border-[#1F242D] bg-[#0E1116] p-3">

            <p className="font-mono text-[10px] uppercase text-[#10B981]">
              AI Coding Assistant Disclosure
            </p>

            <p className="mt-2 text-[12px] leading-relaxed text-[#9AA4B2]">
              Developed with engineering assistance from
              ChatGPT and Google Antigravity, reviewed
              and maintained by Team DEVNEXUS.
            </p>

          </div>

        </section>

        {/* Governance */}

        <section className={`${PANEL} p-4`}>

          <h2 className="flex items-center gap-2 text-[13px] font-semibold text-[#ECEFF4]">
            <ShieldCheck className="h-4 w-4 text-[#10B981]" />
            Research Governance & Disclosures
          </h2>

          <div className="mt-4 space-y-3">

            {[
              'Educational and academic research only.',
              'No real-money trading or brokerage execution.',
              'No personalized investment recommendations.',
              'Historical market data may be delayed.',
              'Hypothetical simulations are not calibrated forecasts.',
              'AI credentials must remain server-side.',
              'AI-generated conclusions require independent verification.',
            ].map((item) => (

              <div
                key={item}
                className="flex items-start gap-2 rounded border border-[#1F242D] bg-[#0E1116] p-3"
              >

                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />

                <span className="text-[12px] leading-relaxed text-[#9AA4B2]">
                  {item}
                </span>

              </div>

            ))}

          </div>

        </section>

      </div>

      <p className="text-center font-mono text-[10px] tracking-wider text-[#667085]">
        SIGNALGUARD AI · DEVNEXUS · SYSTEM DIAGNOSTICS & GOVERNANCE
      </p>

    </div>
  )
}