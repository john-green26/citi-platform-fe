import { moreRecords } from '@/lib/portal'

export function RecordPager({
  skip,
  limit,
  count,
  total,
  onSkip,
}: {
  skip: number
  limit: number
  count: number
  total: number | null
  onSkip: (skip: number) => void
}) {
  const older = moreRecords(count, limit, skip, total)
  if (skip <= 0 && !older) return null
  return (
    <div className="mt-4 flex flex-wrap gap-3">
      {skip > 0 && (
        <button type="button" className="inline-flex h-11 items-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc]" onClick={() => onSkip(Math.max(0, skip - limit))}>
          Newer records
        </button>
      )}
      {older && (
        <button type="button" className="inline-flex h-11 items-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc]" onClick={() => onSkip(skip + limit)}>
          Older records
        </button>
      )}
    </div>
  )
}
