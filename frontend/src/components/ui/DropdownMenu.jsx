import { useEffect, useId, useRef, useState } from 'react'

export function DropdownMenu({ trigger, align = 'right', children }) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const alignClass = align === 'left' ? 'left-0' : 'right-0'

  return (
    <div ref={containerRef} className="relative inline-flex">
      {trigger({
        isOpen: open,
        toggle: () => setOpen((prev) => !prev),
        ariaProps: {
          'aria-expanded': open,
          'aria-haspopup': 'menu',
          'aria-controls': open ? menuId : undefined,
        },
      })}

      {open && (
        <div
          id={menuId}
          role="menu"
          className={`absolute top-full z-40 mt-1.5 min-w-64 rounded-md border border-[#2C3340] bg-[#11141A] p-1.5 shadow-lg ${alignClass}`}
        >
          {children({ close: () => setOpen(false) })}
        </div>
      )}
    </div>
  )
}
