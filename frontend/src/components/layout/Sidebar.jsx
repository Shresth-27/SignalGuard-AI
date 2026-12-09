import {
  Activity,
  Briefcase,
  Building2,
  FileSearch,
  PanelLeftClose,
  PanelLeftOpen,
  Scale,
  ShieldAlert,
  SlidersHorizontal,
  TrendingUp,
  X,
} from 'lucide-react'
import { BrandLogo } from '../BrandLogo'
import { Tooltip } from '../ui/Tooltip'
import { NAV_SECTIONS } from '../../data/navigation'

const ICON_MAP = {
  research: Building2,
  debate: Scale,
  forecasts: TrendingUp,
  evidence: FileSearch,
  manipulation: ShieldAlert,
  portfolio: Briefcase,
  simulator: Activity,
  settings: SlidersHorizontal,
}

function NavList({
  activeView,
  collapsed,
  onSelect,
  isMobile = false,
}) {
  return (
    <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-2.5 py-3">
      <div className="space-y-5">
        {NAV_SECTIONS.map((section) => (
          <div key={section.id}>
            {(!collapsed || isMobile) && (
              <p className="mb-1.5 px-2.5 font-mono text-[10px] font-medium tracking-wider text-[#667085] uppercase">
                {section.label}
              </p>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = ICON_MAP[item.id]
                const isActive = activeView === item.id
                const button = (
                  <button
                    type="button"
                    onClick={() => onSelect(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`group relative flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-[13px] transition-colors ${
                      isActive
                        ? 'bg-[#161A22] font-medium text-[#ECEFF4]'
                        : 'text-[#9AA4B2] hover:bg-[#13171F] hover:text-[#ECEFF4]'
                    } ${collapsed && !isMobile ? 'justify-center px-0' : ''}`}
                  >
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 bottom-1.5 left-0 w-0.5 rounded-r bg-[#10B981]"
                      />
                    )}
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive
                          ? 'text-[#10B981]'
                          : 'text-[#667085] group-hover:text-[#9AA4B2]'
                      }`}
                      aria-hidden="true"
                    />
                    {(!collapsed || isMobile) && (
                      <>
                        <span className="flex-1 truncate">{item.label}</span>
                        <span className="font-mono text-[10px] text-[#667085]">
                          {item.shortcut}
                        </span>
                      </>
                    )}
                  </button>
                )

                return (
                  <li key={item.id}>
                    {collapsed && !isMobile ? (
                      <Tooltip content={item.label} position="right">
                        {button}
                      </Tooltip>
                    ) : (
                      button
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  )
}

export function Sidebar({
  activeView,
  onSelectView,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  return (
    <>
      {/* Desktop rail */}
      <aside
        aria-label="Primary sidebar"
        className={`hidden shrink-0 flex-col border-r border-[#1F242D] bg-[#0E1116] transition-[width] duration-200 ease-out lg:flex ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        <div
          className={`flex h-14 items-center border-b border-[#1F242D] px-3.5 ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <BrandLogo size={28} showWordmark={!collapsed} />
          {!collapsed && (
            <Tooltip content="Collapse sidebar ([)" position="right">
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse sidebar"
                className="inline-flex h-7 w-7 items-center justify-center rounded text-[#667085] transition-colors hover:bg-[#161A22] hover:text-[#ECEFF4]"
              >
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              </button>
            </Tooltip>
          )}
        </div>

        <NavList
          activeView={activeView}
          collapsed={collapsed}
          onSelect={onSelectView}
        />

        <div className="border-t border-[#1F242D] p-3">
          {collapsed ? (
            <div className="flex justify-center">
              <Tooltip content="Expand sidebar ([)" position="right">
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  aria-label="Expand sidebar"
                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#1F242D] bg-[#11141A] text-[#9AA4B2] transition-colors hover:border-[#2C3340] hover:text-[#ECEFF4]"
                >
                  <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                </button>
              </Tooltip>
            </div>
          ) : (
            <div className="rounded border border-[#1F242D] bg-[#11141A] px-3 py-2.5">
              <div className="flex items-center justify-between font-mono text-[10px] text-[#9AA4B2]">
                <span>PROMPTWAVES</span>
                <span className="text-[#10B981]">PHASE 2</span>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-[#667085]">
                Delayed Indian market research. Educational simulation only.
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile / Tablet drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            aria-hidden="true"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/70"
          />
          <aside
            aria-label="Mobile navigation drawer"
            className="relative z-10 flex h-full w-68 max-w-[85vw] flex-col border-r border-[#1F242D] bg-[#0E1116]"
          >
            <div className="flex h-14 items-center justify-between border-b border-[#1F242D] px-4">
              <BrandLogo size={26} showWordmark />
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="inline-flex h-8 w-8 items-center justify-center rounded text-[#9AA4B2] hover:bg-[#161A22] hover:text-[#ECEFF4]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <NavList
              activeView={activeView}
              collapsed={false}
              isMobile
              onSelect={(viewId) => {
                onSelectView(viewId)
                onCloseMobile()
              }}
            />

            <div className="border-t border-[#1F242D] p-3">
              <p className="font-mono text-[10px] text-[#667085]">
                TEAM DEVNEXUS · RESEARCH DESK ONLY
              </p>
            </div>
          </aside>
        </div>
      )}
    </>
  )
}
