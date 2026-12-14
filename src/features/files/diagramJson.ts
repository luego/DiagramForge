import { sides, type Connector, type Port } from '../../engine/connectors'
import { MIN_SIZE, shapeNames, type Shape, type ShapeKind } from '../../engine/shapes'
import { MIN_ZOOM, MAX_ZOOM } from '../../engine/viewport'
import { SCHEMA_VERSION, type StoredDiagram } from '../workspace/workspace'

export function serializeDiagram(diagram: StoredDiagram): string {
  return JSON.stringify(diagram, null, 2)
}

function object(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`Expected an object for ${label}.`)
  }
  return value as Record<string, unknown>
}

function text(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Missing or invalid ${field}.`)
  return value
}

function number(value: unknown, field: string, min = -Infinity, max = Infinity): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw new Error(`Invalid ${field}.`)
  }
  return value
}

function color(value: unknown): string {
  if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) {
    throw new Error('Shape colors must be six-digit hex values.')
  }
  return value
}

function parseShape(value: unknown): Shape {
  const shape = object(value, 'shape')
  const kind = text(shape.kind, 'shape type')
  if (!Object.hasOwn(shapeNames, kind)) throw new Error('Unknown shape type.')
  if (typeof shape.text !== 'string') throw new Error('Invalid shape text.')
  return {
    id: text(shape.id, 'shape ID'), kind: kind as ShapeKind, text: shape.text,
    x: number(shape.x, 'shape X'), y: number(shape.y, 'shape Y'),
    width: number(shape.width, 'shape width', MIN_SIZE),
    height: number(shape.height, 'shape height', MIN_SIZE),
    fill: color(shape.fill), stroke: color(shape.stroke),
    strokeWidth: number(shape.strokeWidth, 'stroke width', 0),
  }
}

function parsePort(value: unknown, shapeIds: Set<string>): Port {
  const port = object(value, 'connector port')
  const shapeId = text(port.shapeId, 'port shape ID')
  const side = sides.find(side => side === port.side)
  if (!side || !shapeIds.has(shapeId)) throw new Error('A connector references an unknown shape or port.')
  return { shapeId, side }
}

function parseConnector(value: unknown, shapeIds: Set<string>): Connector {
  const line = object(value, 'connector')
  const from = parsePort(line.from, shapeIds)
  const to = parsePort(line.to, shapeIds)
  if (from.shapeId === to.shapeId) throw new Error('A connector must join two different shapes.')
  if (line.route !== 'straight' && line.route !== 'orthogonal') throw new Error('Unknown connector route.')
  return { id: text(line.id, 'connector ID'), from, to, route: line.route }
}

export function parseDiagram(input: string): StoredDiagram {
  let value: unknown
  try {
    value = JSON.parse(input)
  } catch {
    throw new Error('Invalid JSON. Choose a JSON diagram exported from DiagramForge.')
  }
  const doc = object(value, 'diagram')
  if (doc.schemaVersion !== SCHEMA_VERSION) throw new Error('Unsupported diagram schema version.')
  if (!Array.isArray(doc.shapes) || !Array.isArray(doc.connectors)) {
    throw new Error('Expected lists of shapes and connectors.')
  }
  const shapes = doc.shapes.map(parseShape)
  const shapeIds = new Set(shapes.map(shape => shape.id))
  const connectors = doc.connectors.map(line => parseConnector(line, shapeIds))
  const ids = new Set([...shapeIds, ...connectors.map(line => line.id)])
  if (ids.size !== shapes.length + connectors.length) throw new Error('Duplicate element IDs.')
  if (typeof doc.grid !== 'boolean' || typeof doc.snap !== 'boolean') throw new Error('Invalid canvas settings.')
  const view = object(doc.view, 'viewport')
  const createdAt = text(doc.createdAt, 'creation date')
  const updatedAt = text(doc.updatedAt, 'modification date')
  if (isNaN(Date.parse(createdAt)) || isNaN(Date.parse(updatedAt))) throw new Error('Invalid diagram dates.')
  return {
    id: text(doc.id, 'diagram ID'), name: text(doc.name, 'diagram name'),
    schemaVersion: SCHEMA_VERSION, createdAt, updatedAt, grid: doc.grid, snap: doc.snap,
    view: {
      x: number(view.x, 'viewport X'), y: number(view.y, 'viewport Y'),
      zoom: number(view.zoom, 'zoom level', MIN_ZOOM, MAX_ZOOM),
    },
    shapes, connectors,
  }
}
