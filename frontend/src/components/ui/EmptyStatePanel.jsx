export function EmptyStatePanel({
  code = 'AWAITING_DATASET',
  title,
  description,
  requirements = [],
  action = null,
}) {
  return (
    <div className="rounded-md border border-[#1F242D] bg-[#0E1116] p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] tracking-wider text-[#9AA4B2] uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
            <span>{code}</span>
          </div>
          <h3 className="mt-2 text-[15px] font-semibold text-[#ECEFF4]">
            {title}
          </h3>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#9AA4B2]">
            {description}
          </p>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>

      {requirements.length > 0 && (
        <div className="mt-5 border-t border-[#1F242D] pt-4">
          <p className="font-mono text-[11px] tracking-wider text-[#667085] uppercase">
            Required Inputs Before Activation
          </p>
          <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {requirements.map((item) => (
              <li
                key={item}
                className="flex items-center gap-2 rounded border border-[#1F242D] bg-[#11141A] px-3 py-2 text-[12px] text-[#9AA4B2]"
              >
                <span className="h-1 w-1 shrink-0 bg-[#667085]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
