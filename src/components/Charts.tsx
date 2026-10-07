import { chartFrame, pieArcLength, performanceGeometry, type ChartPoint } from '@/lib/charts'
import { money, moneyWhole } from '@/lib/format'

function axisLabel(value: number): string {
  const abs = Math.abs(value)
  if (abs >= 1000) {
    const thousands = value / 1000
    const text = Number.isInteger(thousands) ? String(thousands) : thousands.toFixed(1)
    return `£${text}k`
  }
  return moneyWhole(value)
}

export function PerformanceChart({
  points,
  onExplore,
}: {
  points: ChartPoint[]
  onExplore: (point: ChartPoint) => void
}) {
  const geometry = performanceGeometry(points)
  if (geometry.kind === 'empty') {
    return <p className="py-16 text-center text-sm text-[#67758c]">No performance recorded for this period</p>
  }
  const { width, height } = chartFrame
  const mid = (geometry.high + geometry.low) / 2
  const ticks = [geometry.high, mid, geometry.low]
  const line = geometry.coords.map((point) => `${point.x},${point.y}`).join(' ')
  const area = geometry.kind === 'series'
    ? `${geometry.coords[0]?.x ?? 0},${height} ${line} ${geometry.coords[geometry.coords.length - 1]?.x ?? width},${height}`
    : ''

  return (
    <div>
      <div className="relative h-[174px]">
        <div className="absolute inset-y-0 left-0 flex w-12 flex-col justify-between py-1 text-[11px] text-[#67758c]">
          {ticks.map((tick) => (
            <span key={tick}>{axisLabel(tick)}</span>
          ))}
        </div>
        <svg viewBox={`0 0 ${width} ${height}`} className="absolute top-2 right-0 left-14 h-[132px] w-[calc(100%-56px)]" role="img" aria-label={geometry.kind === 'single' ? 'One recorded balance' : 'Portfolio performance'}>
          {ticks.map((tick) => {
            const y = height - ((tick - geometry.low) / (geometry.high - geometry.low || 1)) * height
            return <line key={tick} x1="0" x2={width} y1={y} y2={y} stroke="#e3e8f0" strokeWidth="1" />
          })}
          {area && <polygon points={area} fill="#2458dc" opacity="0.12" />}
          {geometry.kind === 'series' && <polyline points={line} fill="none" stroke="#2458dc" strokeWidth="2.5" />}
          {geometry.coords.map((point) => (
            <circle key={`${point.label}-${point.x}`} cx={point.x} cy={point.y} r="4" fill="#2458dc" />
          ))}
        </svg>
        <div className="absolute top-2 right-0 left-14 flex h-[132px]">
          {geometry.coords.map((point) => (
            <button
              key={`${point.label}-${point.value}`}
              type="button"
              className="h-full flex-1"
              aria-label={`${point.label} ${money(point.value)}`}
              onClick={() => onExplore(point)}
            />
          ))}
        </div>
      </div>
      <div className="mt-1 ml-14 flex justify-between text-[11px] text-[#67758c]">
        {geometry.kind === 'single' ? (
          <span className="mx-auto">{points[0]?.label}</span>
        ) : points.map((point) => (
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
  const arcs = slices.reduce<Array<{ key: string; label: string; color: string; dash: string; offset: number }>>((items, slice) => {
    const length = pieArcLength(slice.share, circumference)
    if (!(length > 0)) return items
    const used = items.reduce((sum, item) => sum + Number(item.dash.split(' ')[0]), 0)
    return [...items, { key: slice.key, label: slice.label, color: slice.color, dash: `${length} ${circumference - length}`, offset: -used }]
  }, [])
  return (
    <svg viewBox="0 0 132 132" className="size-[132px] shrink-0">
      <g transform="rotate(-90 66 66)">
        {arcs.map((slice) => {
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
              strokeDasharray={slice.dash}
              strokeDashoffset={slice.offset}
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
