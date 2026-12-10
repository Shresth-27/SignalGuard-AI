import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { Toaster, toast } from 'sonner'
import { Sidebar } from './components/layout/Sidebar'
import { TopBar } from './components/layout/TopBar'
import { Dialog } from './components/ui/Dialog'
import { SkeletonPanel } from './components/ui/SkeletonPanel'
import { ALL_VIEWS, getViewMeta } from './data/navigation'
import { fetchBackendHealth } from './services/healthApi'

import {
  fetchMarketHistory,
  fetchCompanyInfo,
  fetchMarketNews,
  fetchEvidencePacket,
} from './services/marketApi'

const CompanyResearchView = lazy(() =>
  import('./views/CompanyResearchView').then((m) => ({ default: m.CompanyResearchView }))
)
const AgentDebateView = lazy(() =>
  import('./views/AgentDebateView').then((m) => ({ default: m.AgentDebateView }))
)
const ForecastAnalysisView = lazy(() =>
  import('./views/ForecastAnalysisView').then((m) => ({ default: m.ForecastAnalysisView }))
)
const EvidenceExplorerView = lazy(() =>
  import('./views/EvidenceExplorerView').then((m) => ({ default: m.EvidenceExplorerView }))
)
const ManipulationCenterView = lazy(() =>
  import('./views/ManipulationCenterView').then((m) => ({ default: m.ManipulationCenterView }))
)
const PaperPortfolioView = lazy(() =>
  import('./views/PaperPortfolioView').then((m) => ({ default: m.PaperPortfolioView }))
)
const ShockSimulatorView = lazy(() =>
  import('./views/ShockSimulatorView').then((m) => ({ default: m.ShockSimulatorView }))
)
const SettingsView = lazy(() =>
  import('./views/SettingsView').then((m) => ({ default: m.SettingsView }))
)

function App() {
  const [activeView, setActiveView] = useState('research')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [disclosureOpen, setDisclosureOpen] = useState(false)
  const [commandFilter, setCommandFilter] = useState('')
    const [symbol, setSymbol] = useState('RELIANCE.NS')
  const [period, setPeriod] = useState('1mo')
  const [interval, setInterval] = useState('1d')

  const [bundle, setBundle] = useState({
    loading: true,
    error: null,
    info: null,
    history: null,
    news: null,
  })

  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true

    async function loadMarketData() {
      setBundle({
        loading: true,
        error: null,
        info: null,
        history: null,
        news: null,
      })

      const [history, info, news, evidence] = await Promise.allSettled([
  fetchMarketHistory(symbol, period, interval),
  fetchCompanyInfo(symbol),
  fetchMarketNews(symbol),
  fetchEvidencePacket(symbol),
])

      if (!active) return

      setBundle({
        loading: false,
        error: history.status === 'rejected'
          ? history.reason
          : null,
        history: history.status === 'fulfilled'
          ? history.value
          : null,
        info: info.status === 'fulfilled'
          ? info.value
          : null,
        news: news.status === 'fulfilled'
          ? news.value
          : null,
          evidence: evidence.status === 'fulfilled'
          ? evidence.value
          : null,
      })
    }

    loadMarketData()

    return () => {
      active = false
    }
  }, [symbol, period, interval, refreshKey])

  const handleSelectSymbol = (newSymbol) => {
    setSymbol(newSymbol)
  }

  const handleChangeTimeframe = (newPeriod, newInterval = '1d') => {
    setPeriod(newPeriod)
    setInterval(newInterval)
  }

  const handleRefreshMarket = () => {
    setRefreshKey((prev) => prev + 1)
  }
  const [healthState, setHealthState] = useState({
    status: 'checking',
    latencyMs: null,
    payload: null,
    errorMessage: '',
    isRefreshing: false,
  })

  const refreshHealth = useCallback(async (showToast = true) => {
    setHealthState((prev) => ({ ...prev, isRefreshing: true, errorMessage: '' }))
    try {
      const { payload, latencyMs } = await fetchBackendHealth()
      setHealthState({
        status: 'connected',
        latencyMs,
        payload,
        errorMessage: '',
        isRefreshing: false,
      })
      if (showToast) {
        toast.success(`Backend online (${latencyMs} ms)`)
      }
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Unable to reach Express server on port 5000'
      setHealthState({
        status: 'error',
        latencyMs: null,
        payload: null,
        errorMessage: message,
        isRefreshing: false,
      })
      if (showToast) {
        toast.error(`Backend unreachable: ${message}`)
      }
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchBackendHealth()
      .then(({ payload, latencyMs }) => {
        if (!active) return
        setHealthState({
          status: 'connected',
          latencyMs,
          payload,
          errorMessage: '',
          isRefreshing: false,
        })
      })
      .catch((error) => {
        if (!active) return
        const message =
          error?.response?.data?.message ||
          error?.message ||
          'Unable to reach Express server on port 5000'
        setHealthState({
          status: 'error',
          latencyMs: null,
          payload: null,
          errorMessage: message,
          isRefreshing: false,
        })
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (event) => {
      const tag = event.target?.tagName?.toLowerCase()
      const isEditing = tag === 'input' || tag === 'textarea' || tag === 'select'

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setCommandOpen((prev) => !prev)
        return
      }

      if (isEditing) return

      if (event.key === '[') {
        event.preventDefault()
        setSidebarCollapsed((prev) => !prev)
        return
      }

      const matched = ALL_VIEWS.find((v) => v.shortcut === event.key)
      if (matched) {
        event.preventDefault()
        setActiveView(matched.id)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const activeMeta = getViewMeta(activeView)
  const filteredViews = ALL_VIEWS.filter((item) => {
    const q = commandFilter.trim().toLowerCase()
    if (!q) return true
    return (
      item.label.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q)
    )
  })

  const renderActiveView = () => {
    switch (activeView) {
      case 'research':
        return (
<CompanyResearchView
  symbol={symbol}
  period={period}
  bundle={bundle}
  onSelectSymbol={handleSelectSymbol}
  onChangeTimeframe={handleChangeTimeframe}
  onRefresh={handleRefreshMarket}
  onNavigate={setActiveView}
  healthState={healthState}
/>
        )
      case 'debate':
  return (
    <AgentDebateView
      symbol={symbol}
      bundle={bundle}
      onRefresh={handleRefreshMarket}
    />
  )

case 'forecasts':
  return (
    <ForecastAnalysisView
      symbol={symbol}
      period={period}
      bundle={bundle}
      onChangeTimeframe={handleChangeTimeframe}
    />
  )
      case 'evidence':
  return (
    <EvidenceExplorerView
      symbol={symbol}
      bundle={bundle}
      onRefresh={handleRefreshMarket}
    />
  )
      case 'manipulation':
  return (
    <ManipulationCenterView
      symbol={symbol}
      period={period}
      bundle={bundle}
      onRefresh={handleRefreshMarket}
      onChangeTimeframe={handleChangeTimeframe}
    />
  )
      case 'portfolio':
  return (
    <PaperPortfolioView
      symbol={symbol}
      bundle={bundle}
      onRefresh={handleRefreshMarket}
    />
  )
      case 'simulator':
  return (
    <ShockSimulatorView
      symbol={symbol}
      bundle={bundle}
      onRefresh={handleRefreshMarket}
    />
  )
      case 'settings':
        return (
          <SettingsView
            healthState={healthState}
            onRefreshHealth={() => refreshHealth(true)}
          />
        )
      default:
        return (
<CompanyResearchView
  symbol={symbol}
  period={period}
  bundle={bundle}
  onSelectSymbol={handleSelectSymbol}
  onChangeTimeframe={handleChangeTimeframe}
  onRefresh={handleRefreshMarket}
  onNavigate={setActiveView}
  healthState={healthState}
/>
        )
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen bg-[#0A0C0F] text-[#ECEFF4]">
        <a
          href="#main-workspace"
          className="visually-hidden fixed top-2 left-2 z-50 rounded border border-[#10B981] bg-[#11141A] px-3 py-1.5 text-[12px] font-medium text-[#ECEFF4]"
        >
          Skip to workspace
        </a>

        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            style: {
              background: '#11141A',
              border: '1px solid #2C3340',
              color: '#ECEFF4',
              fontSize: '12px',
            },
          }}
        />

        <Sidebar
          activeView={activeView}
          onSelectView={setActiveView}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar
            activeMeta={activeMeta}
            healthState={healthState}
            onRefreshHealth={() => refreshHealth(true)}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onOpenCommandDialog={() => {
              setCommandFilter('')
              setCommandOpen(true)
            }}
            onOpenDisclosureDialog={() => setDisclosureOpen(true)}
            onSelectView={setActiveView}
          />

          <main
            id="main-workspace"
            tabIndex={-1}
            className="flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8"
          >
            <div className="mx-auto max-w-6xl">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeView}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                >
                  <Suspense fallback={<SkeletonPanel rows={5} />}>
                    {renderActiveView()}
                  </Suspense>
                </motion.div>
              </AnimatePresence>
            </div>
          </main>

          <footer className="border-t border-[#1F242D] bg-[#0E1116] px-4 py-3 text-[11px] text-[#667085] sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p>
                SignalGuard AI · Team DEVNEXUS · Educational &amp; research-only platform. Not investment advice; no real-money execution.
              </p>
              <button
                type="button"
                onClick={() => setDisclosureOpen(true)}
                className="w-fit font-mono text-[11px] text-[#9AA4B2] underline-offset-4 hover:text-[#ECEFF4] hover:underline"
              >
                Read Risk Disclosure
              </button>
            </div>
          </footer>
        </div>

        {/* Quick Workspace Switch Dialog */}
        <Dialog
          open={commandOpen}
          onClose={() => setCommandOpen(false)}
          title="Jump to Workspace"
          subtitle="Keyboard shortcuts: keys 1–8 or [ to toggle sidebar"
        >
          <div className="space-y-3">
            <div>
              <label htmlFor="workspace-jump-input" className="visually-hidden">
                Filter workspaces
              </label>
              <input
                id="workspace-jump-input"
                type="search"
                autoFocus
                value={commandFilter}
                onChange={(e) => setCommandFilter(e.target.value)}
                placeholder="Filter by workspace name or capability..."
                className="h-9 w-full rounded border border-[#2C3340] bg-[#0A0C0F] px-3 text-[13px] text-[#ECEFF4] placeholder-[#667085] focus:border-[#10B981] focus:outline-none"
              />
            </div>

            <ul className="max-h-72 divide-y divide-[#1F242D] overflow-y-auto rounded border border-[#1F242D] bg-[#0E1116]">
              {filteredViews.length > 0 ? (
                filteredViews.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveView(item.id)
                        setCommandOpen(false)
                      }}
                      className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-[#161A22]"
                    >
                      <div>
                        <p className="text-[13px] font-medium text-[#ECEFF4]">
                          {item.label}
                        </p>
                        <p className="text-[11px] text-[#9AA4B2]">
                          {item.description}
                        </p>
                      </div>
                      <span className="shrink-0 rounded border border-[#2C3340] bg-[#11141A] px-1.5 py-0.5 font-mono text-[10px] text-[#9AA4B2]">
                        {item.shortcut}
                      </span>
                    </button>
                  </li>
                ))
              ) : (
                <li className="px-3.5 py-4 text-center text-[12px] text-[#9AA4B2]">
                  No matching workspace views.
                </li>
              )}
            </ul>
          </div>
        </Dialog>

        {/* Research-Only & Educational Risk Disclosure Dialog */}
        <Dialog
          open={disclosureOpen}
          onClose={() => setDisclosureOpen(false)}
          title="Educational & Research-Only Risk Disclosure"
          subtitle="SignalGuard AI · Team DEVNEXUS · PromptWaves Hackathon"
        >
          <div className="space-y-3 text-[13px] leading-relaxed text-[#9AA4B2]">
            <p>
              <strong className="font-medium text-[#ECEFF4]">No Financial Advice:</strong>{' '}
              SignalGuard AI is an educational and hackathon research prototype designed to demonstrate multi-agent financial research workflows. Nothing rendered by this software constitutes investment, trading, legal, or tax advice.
            </p>
            <p>
              <strong className="font-medium text-[#ECEFF4]">No Fabricated Data:</strong>{' '}
              The official hackathon dataset has not been loaded. All analytics, agent debates, citations, manipulation checks, and simulations remain in explicit standby empty states without synthetic numbers or predictions.
            </p>
            <p>
              <strong className="font-medium text-[#ECEFF4]">No Real-Money Execution:</strong>{' '}
              The Paper Portfolio module tracks hypothetical risk parameters only and does not integrate with live brokerages or execute real-money orders.
            </p>
            <div className="flex justify-end border-t border-[#1F242D] pt-3">
              <button
                type="button"
                onClick={() => setDisclosureOpen(false)}
                className="rounded border border-[#2C3340] bg-[#161A22] px-3.5 py-1.5 text-[12px] font-medium text-[#ECEFF4] hover:border-[#10B981]"
              >
                Acknowledge
              </button>
            </div>
          </div>
        </Dialog>
      </div>
    </MotionConfig>
  )
}

export default App
