export type ChartPoint = { label: string; value: number }

export type ChartGeometry =
  | { kind: 'empty' }
  | {
      kind: 'single' | 'series'
      low: number
      high: number
      coords: { label: string; value: number; x: number; y: number }[]
    }

const WIDTH = 640
const HEIGHT = 132

export function performanceGeometry(points: ChartPoint[]): ChartGeometry {
  if (points.length === 0) return { kind: 'empty' }
  const values = points.map((point) => point.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const low = min >= 0 ? 0 : min - Math.max(Math.abs(min) * 0.1, 1)
  const headroom = Math.max((max - low) * 0.2, Math.abs(max) * 0.15, 1)
  const high = max + headroom
  const span = high - low || 1
  const step = points.length === 1 ? 0 : WIDTH / (points.length - 1)
  const coords = points.map((point, index) => {
    const x = points.length === 1 ? WIDTH / 2 : index * step
    const y = HEIGHT - ((point.value - low) / span) * HEIGHT
    return { ...point, x, y }
  })
  return { kind: points.length === 1 ? 'single' : 'series', low, high, coords }
}

/** Painted bar width as a percent. A zero amount or a 0% share paints nothing. */
export function barPaintPercent(value: number, share: number): number {
  if (!(value > 0) || !(share > 0)) return 0
  const percent = Math.round(share * 100)
  return percent > 0 ? percent : 0
}

/** Arc length for a pie slice. A 0 or 0% share paints nothing. share is 0–100. */
export function pieArcLength(share: number, circumference: number): number {
  if (!(share > 0) || Math.round(share) <= 0 || !(circumference > 0)) return 0
  return (share / 100) * circumference
}

export const chartFrame = { width: WIDTH, height: HEIGHT }
