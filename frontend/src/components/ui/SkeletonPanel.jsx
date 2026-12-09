export function SkeletonPanel({ rows = 3 }) {
  return (
    <div
      role="status"
      aria-label="Loading content"
      className="rounded-md border border-[#1F242D] bg-[#11141A] p-4"
    >
      <div className="h-3.5 w-40 animate-pulse rounded bg-[#1F242D]" />
      <div className="mt-4 space-y-2.5">
        {Array.from({ length: rows }).map((_, index) => (
          <div
            key={index}
            className="h-3 animate-pulse rounded bg-[#1A1F28]"
            style={{ width: `${88 - index * 12}%` }}
          />
        ))}
      </div>
      <span className="visually-hidden">Loading system metrics</span>
    </div>
  )
}
