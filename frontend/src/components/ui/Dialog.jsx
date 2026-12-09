import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'

export function Dialog({ open, onClose, title, subtitle, children, maxWidth = 'max-w-lg' }) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose()
        }
      }}
      className={`sg-dialog m-auto w-[calc(100%-2rem)] ${maxWidth} rounded-md border border-[#2C3340] bg-[#11141A] p-0 text-[#ECEFF4] shadow-xl`}
    >
      <div className="flex items-start justify-between border-b border-[#1F242D] px-5 py-4">
        <div>
          <h2 id={titleId} className="text-[15px] font-semibold text-[#ECEFF4]">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-[12px] text-[#9AA4B2]">{subtitle}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="inline-flex h-7 w-7 items-center justify-center rounded border border-transparent text-[#9AA4B2] transition-colors hover:border-[#2C3340] hover:bg-[#161A22] hover:text-[#ECEFF4]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  )
}
