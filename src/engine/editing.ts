import { moveShape, resizeShape, type Corner, type Shape } from './shapes'
import { withoutElements, type Connector } from './connectors'
import type { Point } from './viewport'

export interface Content {
  shapes: Shape[]
  connectors: Connector[]
  selection: string[]
}

export function emptyContent(): Content {
  return { shapes: [], connectors: [], selection: [] }
}

export function select(content: Content, id: string | null, toggle = false): Content {
  const { selection } = content
  if (!id || !toggle) return { ...content, selection: id ? [id] : [] }
  return {
    ...content,
    selection: selection.includes(id) ? selection.filter(item => item !== id) : [...selection, id],
  }
}

export function selectAll(content: Content): Content {
  return { ...content, selection: [...content.shapes, ...content.connectors].map(item => item.id) }
}

export function deleteSelection(content: Content): Content {
  const ids = new Set(content.selection)
  return {
    shapes: content.shapes.filter(shape => !ids.has(shape.id)),
    connectors: withoutElements(content.connectors, ids),
    selection: [],
  }
}

export const GRID_SIZE = 20

export function duplicateSelection(content: Content): Content {
  const selected = new Set(content.selection)
  const copies = new Map<string, string>()
  const shapes = content.shapes.filter(shape => selected.has(shape.id)).map(shape => {
    const id = crypto.randomUUID()
    copies.set(shape.id, id)
    return { ...moveShape(shape, { x: GRID_SIZE, y: GRID_SIZE }), id }
  })

  const connectors: Connector[] = []
  for (const line of content.connectors) {
    const from = copies.get(line.from.shapeId)
    const to = copies.get(line.to.shapeId)
    if (!selected.has(line.id) && !(from && to)) continue
    connectors.push({
      ...line, id: crypto.randomUUID(),
      from: { ...line.from, shapeId: from ?? line.from.shapeId },
      to: { ...line.to, shapeId: to ?? line.to.shapeId },
    })
  }
  return {
    shapes: [...content.shapes, ...shapes],
    connectors: [...content.connectors, ...connectors],
    selection: [...shapes, ...connectors].map(item => item.id),
  }
}

export function snapPoint(point: Point): Point {
  return {
    x: Math.round(point.x / GRID_SIZE) * GRID_SIZE,
    y: Math.round(point.y / GRID_SIZE) * GRID_SIZE,
  }
}

export function dragShapes(shapes: Shape[], selection: string[], anchor: Shape,
  delta: Point, snap: boolean, corner?: Corner): Shape[] {
  if (snap) {
    const x = anchor.x + (corner?.endsWith('e') ? anchor.width : 0)
    const y = anchor.y + (corner?.startsWith('s') ? anchor.height : 0)
    const target = snapPoint({ x: x + delta.x, y: y + delta.y })
    delta = { x: target.x - x, y: target.y - y }
  }
  const ids = new Set(selection)
  return shapes.map(shape => {
    if (corner) return shape.id === anchor.id ? resizeShape(anchor, corner, delta) : shape
    return ids.has(shape.id) ? moveShape(shape, delta) : shape
  })
}
