export function BrandLogo({ size = 28, showWordmark = true, compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="SignalGuard AI mark"
        className="shrink-0"
      >
        <rect
          x="1.5"
          y="1.5"
          width="29"
          height="29"
          rx="5"
          fill="#11141A"
          stroke="#2C3340"
          strokeWidth="1.25"
        />
        <path
          d="M16 5.75L24.5 9.25V15.5C24.5 20.65 20.88 24.92 16 26.25C11.12 24.92 7.5 20.65 7.5 15.5V9.25L16 5.75Z"
          stroke="#9AA4B2"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path
          d="M10.25 16.5H12.75L14.65 12.25L17.35 19.75L19.25 15.5H21.75"
          stroke="#10B981"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="21.75" cy="15.5" r="1.4" fill="#34D399" />
      </svg>

      {showWordmark && (
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5">
            <span className="truncate text-[14px] font-semibold tracking-tight text-[#ECEFF4]">
              SignalGuard
            </span>
            <span className="font-mono text-[11px] font-medium text-[#10B981]">
              AI
            </span>
          </div>
          {!compact && (
            <p className="truncate font-mono text-[10px] tracking-wider text-[#667085] uppercase">
              DEVNEXUS · Research Desk
            </p>
          )}
        </div>
      )}
    </div>
  )
}
