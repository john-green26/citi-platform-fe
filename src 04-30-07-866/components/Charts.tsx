import { type Point } from '@/lib/api'
import { money, moneyWhole } from '@/lib/format'

export function PerformanceChart({
  points,
  onExplore,
}: {
  points: Point[]
  onExplore: (point: Point) => void
}) {
  if (points.length === 0) {
    return <p className="py-16 text-center text-sm text-[#67758c]">No data to display</p>
  }
  const values = points.map((point) => point.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = Math.max(max - min, 1000)
  const low = min - span * 0.35
  const high = max + span * 0.35
  const width = 640
  const height = 132
  const step = points.length === 1 ? 0 : width / (points.length - 1)
  const coords = points.map((point, index) => {
    const x = index * step
    const y = height - ((point.value - low) / (high - low)) * height
    return { ...point, x, y }
  })
  const line = coords.map((point) => `${point.x},${point.y}`).join(' ')
  const area = `0,${height} ${line} ${width},${height}`
  const ticks = [high, (high + low) / 2, low]

  return (
    <div>
      <div className="relative h-[174px]">
        <div className="absolute inset-y-0 left-0 flex w-12 flex-col justify-between py-1 text-[11px] text-[#67758c]">
          {ticks.map((tick) => (
            <span key={tick}>{moneyWhole(tick).replace(',000', 'k').replace('£', '£')}</span>
          ))}
        </div>
        <svg viewBox={`0 0 ${width} ${height}`} className="absolute top-2 right-0 left-14 h-[132px] w-[calc(100%-56px)]">
          {ticks.map((tick) => {
            const y = height - ((tick - low) / (high - low)) * height
            return <line key={tick} x1="0" x2={width} y1={y} y2={y} stroke="#e3e8f0" strokeWidth="1" />
          })}
          <polygon points={area} fill="#2458dc" opacity="0.12" />
          <polyline points={line} fill="none" stroke="#2458dc" strokeWidth="2.5" />
          {coords.map((point) => (
            <circle key={point.label} cx={point.x} cy={point.y} r="3.5" fill="#2458dc" />
          ))}
        </svg>
        <div className="absolute top-2 right-0 left-14 flex h-[132px]">
          {coords.map((point) => (
            <button
              key={point.label}
              type="button"
              className="h-full flex-1"
              aria-label={`${point.label} ${money(point.value)}`}
              onClick={() => onExplore(point)}
            />
          ))}
        </div>
      </div>
      <div className="mt-1 ml-14 flex justify-between text-[11px] text-[#67758c]">
        {points.map((point) => (
          <span key={point.label}>{point.label}</span>
        ))}
      </div>
    </div>
  )
}

export function AllocationDonut({
  slices,
  active,
  onHover,
  onSelect,
}: {
  slices: { key: string; label: string; share: number; color: string }[]
  active: string
  onHover: (key: string) => void
  onSelect: (key: string) => void
}) {
  const radius = 54
  const circumference = 2 * Math.PI * radius
  let cursor = 0
  return (
    <svg viewBox="0 0 132 132" className="size-[132px] shrink-0">
      <g transform="rotate(-90 66 66)">
        {slices.map((slice) => {
          const length = (slice.share / 100) * circumference
          const dash = `${length} ${circumference - length}`
          const offset = -cursor
          cursor += length
          const dimmed = active !== '' && active !== slice.key
          return (
            <circle
              key={slice.key}
              cx="66"
              cy="66"
              r={radius}
              fill="none"
              stroke={slice.color}
              strokeWidth="14"
              strokeDasharray={dash}
              strokeDashoffset={offset}
              opacity={dimmed ? 0.35 : 1}
              className="cursor-pointer"
              onMouseEnter={() => onHover(slice.key)}
              onMouseLeave={() => onHover('')}
              onClick={() => onSelect(slice.key)}
            >
              <title>{slice.label}</title>
            </circle>
          )
        })}
      </g>
    </svg>
  )
}
