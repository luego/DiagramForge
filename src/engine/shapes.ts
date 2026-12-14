import type { Point } from './viewport'

export const shapeNames = {
  rectangle: 'Rectangle',
  rounded: 'Rounded rectangle',
  ellipse: 'Ellipse',
  diamond: 'Diamond',
  text: 'Text',
}

export type ShapeKind = keyof typeof shapeNames
export const corners = ['nw', 'ne', 'sw', 'se'] as const
export type Corner = typeof corners[number]
export const MIN_SIZE = 20

export interface Shape extends Point {
  id: string
  kind: ShapeKind
  width: number
  height: number
  text: string
  fill: string
  stroke: string
  strokeWidth: number
}

export function createShape(kind: ShapeKind, center: Point): Shape {
  const label = kind === 'text'
  const width = kind === 'diamond' ? 120 : 144
  const height = label ? 40 : kind === 'diamond' ? 100 : 80
  return {
    id: crypto.randomUUID(), kind,
    x: center.x - width / 2, y: center.y - height / 2, width, height,
    text: label ? 'Text' : '',
    fill: label ? '#1e293b' : '#e0e7ff',
    stroke: '#5046da', strokeWidth: label ? 0 : 2,
  }
}

export function moveShape(shape: Shape, delta: Point): Shape {
  return { ...shape, x: shape.x + delta.x, y: shape.y + delta.y }
}

export function resizeShape(shape: Shape, corner: Corner, delta: Point): Shape {
  const west = corner.endsWith('w')
  const north = corner.startsWith('n')
  const width = Math.max(MIN_SIZE, shape.width + (west ? -delta.x : delta.x))
  const height = Math.max(MIN_SIZE, shape.height + (north ? -delta.y : delta.y))
  return {
    ...shape, width, height,
    x: west ? shape.x + shape.width - width : shape.x,
    y: north ? shape.y + shape.height - height : shape.y,
  }
}
