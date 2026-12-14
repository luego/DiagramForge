import type { Shape } from './shapes'
import type { Point } from './viewport'

export const sides = ['top', 'right', 'bottom', 'left'] as const
export type Side = typeof sides[number]
export type Route = 'straight' | 'orthogonal'

export interface Port {
  shapeId: string
  side: Side
}

export interface Connector {
  id: string
  from: Port
  to: Port
  route: Route
}

export function createConnector(from: Port, to: Port, route: Route): Connector | null {
  if (from.shapeId === to.shapeId) return null
  return { id: crypto.randomUUID(), from, to, route }
}

export function withoutElements(connectors: Connector[], ids: ReadonlySet<string>): Connector[] {
  return connectors.filter(line =>
    !ids.has(line.id) && !ids.has(line.from.shapeId) && !ids.has(line.to.shapeId))
}

const normal: Record<Side, Point> = {
  top: { x: 0, y: -1 }, right: { x: 1, y: 0 },
  bottom: { x: 0, y: 1 }, left: { x: -1, y: 0 },
}

export function portPosition(shape: Shape, side: Side, offset = 0): Point {
  const { x, y } = normal[side]
  return {
    x: shape.x + shape.width / 2 + x * (shape.width / 2 + offset),
    y: shape.y + shape.height / 2 + y * (shape.height / 2 + offset),
  }
}

export function connectorPoints(line: Connector, source: Shape, target: Shape): Point[] {
  const start = portPosition(source, line.from.side)
  const end = portPosition(target, line.to.side)
  if (line.route === 'straight') return [start, end]

  // Short outward segments keep the arrow perpendicular to the destination port.
  const horizontal = normal[line.from.side].x !== 0
  const targetHorizontal = normal[line.to.side].x !== 0
  if (line.from.side === line.to.side) {
    const direction = normal[line.from.side]
    if (horizontal) {
      const x = direction.x > 0 ? Math.max(start.x, end.x) + 16 : Math.min(start.x, end.x) - 16
      return [start, { x, y: start.y }, { x, y: end.y }, end]
    }
    const y = direction.y > 0 ? Math.max(start.y, end.y) + 16 : Math.min(start.y, end.y) - 16
    return [start, { x: start.x, y }, { x: end.x, y }, end]
  }
  const gap = Math.abs(horizontal ? end.x - start.x : end.y - start.y)
  const offset = Math.min(16, gap / 3) || 16
  const a = portPosition(source, line.from.side, offset)
  const b = portPosition(target, line.to.side, offset)
  if (horizontal !== targetHorizontal) {
    const bend = horizontal ? { x: b.x, y: a.y } : { x: a.x, y: b.y }
    return [start, a, bend, b, end]
  }

  const x = (a.x + b.x) / 2
  const y = (a.y + b.y) / 2
  const bends = horizontal
    ? [{ x, y: a.y }, { x, y: b.y }]
    : [{ x: a.x, y }, { x: b.x, y }]
  return [start, a, ...bends, b, end]
}
