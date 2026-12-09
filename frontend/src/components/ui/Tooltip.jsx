import { useId, useState } from 'react'

export function Tooltip({ content, children, position = 'bottom' }) {
  const [open, setOpen] = useState(false)
  const tooltipId = useId()

  const positionClass =
    position === 'right'
      ? 'left-full top-1/2 -translate-y-1/2 ml-2'
      : position === 'top'
        ? 'bottom-full left-1/2 -translate-x-1/2 mb-2'
        : 'top-full left-1/2 -translate-x-1/2 mt-2'

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          setOpen(false)
        }
      }}
    >
      <span aria-describedby={open ? tooltipId : undefined} className="inline-flex">
        {children}
      </span>
      {open && content && (
        <span
          id={tooltipId}
          role="tooltip"
          className={`pointer-events-none absolute z-50 w-max max-w-60 rounded border border-[#2C3340] bg-[#161A22] px-2.5 py-1.5 text-[11px] leading-snug font-medium text-[#ECEFF4] shadow-md ${positionClass}`}
        >
          {content}
        </span>
      )}
    </span>
  )
}
