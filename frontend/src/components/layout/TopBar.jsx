import {
  ChevronDown,
  Command,
  Menu,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { DropdownMenu } from '../ui/DropdownMenu'
import { Tooltip } from '../ui/Tooltip'

export function TopBar({
  activeMeta,
  activeSymbol,
  healthState,
  onRefreshHealth,
  onOpenMobileMenu,
  onOpenCommandDialog,
  onOpenDisclosureDialog,
  onSelectView,
}) {
  const { status, stage, latencyMs, payload } = healthState
  const marketSvc = payload?.marketService
  const expressOnline =
    status === 'connected' ||
    stage === 'checking-market' ||
    stage === 'waking-market'
  const marketOnline = marketSvc?.status === 'online'
  const marketSession = marketSvc?.marketStatus?.state

  const dotColor =
    status === 'connected'
      ? marketOnline
        ? 'bg-[#10B981]'
        : 'bg-amber-500'
      : status === 'error'
        ? 'bg-rose-500'
        : 'bg-amber-500'

  const statusText =
    status === 'connected'
      ? marketOnline
        ? 'API Online'
        : 'Market Svc Offline'
      : status === 'error'
        ? 'API Offline'
        : stage === 'waking-express'
          ? 'Waking API...'
          : stage === 'checking-market' || stage === 'waking-market'
            ? 'Waking Market...'
            : 'Checking'

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#1F242D] bg-[#0E1116] px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[#1F242D] bg-[#11141A] text-[#9AA4B2] hover:border-[#2C3340] hover:text-[#ECEFF4] lg:hidden"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex min-w-0 items-center gap-2 text-[13px]">
          <span className="hidden font-mono text-[11px] text-[#667085] sm:inline">
            SIGNALGUARD
          </span>
          <span className="hidden text-[#2C3340] sm:inline" aria-hidden="true">
            /
          </span>
          <span className="truncate font-medium text-[#ECEFF4]">
            {activeMeta.label}
          </span>
        </div>

        {activeSymbol && (
          <span className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-[#1F242D] bg-[#11141A] px-2 py-0.5 font-mono text-[11px] text-[#ECEFF4] md:inline-flex">
            {activeSymbol}
          </span>
        )}

        <span className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-[#1F242D] bg-[#11141A] px-2 py-0.5 font-mono text-[10px] text-amber-400 xl:inline-flex">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              marketSession === 'OPEN' ? 'bg-[#10B981]' : 'bg-amber-500'
            }`}
            aria-hidden="true"
          />
          {marketSession ? `NSE/BSE ${marketSession} · Delayed` : 'Delayed Feed'}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Tooltip content="Quick workspace switch (Ctrl+K)" position="bottom">
          <button
            type="button"
            onClick={onOpenCommandDialog}
            aria-label="Open quick navigation"
            className="inline-flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded border border-[#1F242D] bg-[#11141A] px-2.5 text-[12px] text-[#9AA4B2] transition-colors hover:border-[#2C3340] hover:text-[#ECEFF4]"
          >
            <Command className="h-3.5 w-3.5 text-[#667085]" aria-hidden="true" />
            <span className="hidden sm:inline">Jump</span>
            <kbd className="hidden rounded border border-[#2C3340] bg-[#0A0C0F] px-1 font-mono text-[10px] text-[#667085] lg:inline">
              Ctrl K
            </kbd>
          </button>
        </Tooltip>

        <DropdownMenu
          align="right"
          trigger={({ toggle, ariaProps }) => (
            <button
              type="button"
              onClick={toggle}
              {...ariaProps}
              className="inline-flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded border border-[#1F242D] bg-[#11141A] px-2.5 text-[12px] text-[#ECEFF4] transition-colors hover:border-[#2C3340]"
            >
              <span className={`h-2 w-2 rounded-full ${dotColor}`} aria-hidden="true" />
              <span className="font-medium">{statusText}</span>
              {latencyMs !== null && status === 'connected' && (
                <span className="hidden font-mono text-[11px] text-[#9AA4B2] tabular-nums sm:inline">
                  {latencyMs}ms
                </span>
              )}
              <ChevronDown className="h-3.5 w-3.5 text-[#667085]" aria-hidden="true" />
            </button>
          )}
        >
          {({ close }) => (
            <div className="p-1.5">
              <div className="border-b border-[#1F242D] px-2 pb-2">
                <p className="font-mono text-[10px] tracking-wider text-[#667085] uppercase">
                  Backend &amp; Market Connectivity
                </p>
                <div className="mt-1.5 flex items-center justify-between text-[12px]">
                  <span className="text-[#9AA4B2]">Express Gateway</span>
                  <span className="font-mono text-[#ECEFF4]">
                    {expressOnline || payload?.status === 'ok'
                      ? 'Healthy'
                      : status === 'checking'
                        ? 'Waking...'
                        : statusText}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[12px]">
                  <span className="text-[#9AA4B2]">Python yfinance</span>
                  <span
                    className={`font-mono ${
                      marketOnline ? 'text-[#10B981]' : 'text-amber-400'
                    }`}
                  >
                    {marketOnline
                      ? 'Online'
                      : status === 'checking'
                        ? 'Waking...'
                        : 'Offline'}
                  </span>
                </div>
                {latencyMs !== null && (
                  <div className="mt-1 flex items-center justify-between text-[12px]">
                    <span className="text-[#9AA4B2]">Round-trip</span>
                    <span className="font-mono text-[#10B981] tabular-nums">
                      {latencyMs} ms
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-1.5 space-y-0.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onRefreshHealth()
                    close()
                  }}
                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[12px] text-[#ECEFF4] hover:bg-[#161A22]"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                  <span>Re-verify Health</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onSelectView('settings')
                    close()
                  }}
                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[12px] text-[#9AA4B2] hover:bg-[#161A22] hover:text-[#ECEFF4]"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#667085]" aria-hidden="true" />
                  <span>Open System Diagnostics</span>
                </button>
              </div>
            </div>
          )}
        </DropdownMenu>

        <button
          type="button"
          onClick={onOpenDisclosureDialog}
          className="hidden h-8 shrink-0 items-center whitespace-nowrap rounded border border-[#1F242D] bg-[#11141A] px-2.5 font-mono text-[11px] text-[#9AA4B2] transition-colors hover:border-[#2C3340] hover:text-[#ECEFF4] sm:inline-flex"
        >
          Disclosure
        </button>
      </div>
    </header>
  )
}
