import { createShape, type Shape, type ShapeKind } from '../../engine/shapes'
import { createConnector, type Connector, type Side } from '../../engine/connectors'
import { MIN_ZOOM } from '../../engine/viewport'
import { SCHEMA_VERSION, type StoredDiagram } from '../workspace/workspace'

const palette = {
  indigo: { fill: '#e0e7ff', stroke: '#4f46e5' },
  teal: { fill: '#ccfbf1', stroke: '#0f766e' },
  amber: { fill: '#fef3c7', stroke: '#b45309' },
  blue: { fill: '#dbeafe', stroke: '#2563eb' },
  rose: { fill: '#ffe4e6', stroke: '#be123c' },
  slate: { fill: '#f8fafc', stroke: '#64748b' },
}

type Color = keyof typeof palette

function drawing() {
  const shapes: Shape[] = []
  const connectors: Connector[] = []

  function node(text: string, x: number, y: number, color: Color,
    kind: ShapeKind = 'rounded', width = 148, height = 56) {
    const shape = {
      ...createShape(kind, { x, y }), ...palette[color], text,
      width, height, x: x - width / 2, y: y - height / 2,
    }
    shapes.push(shape)
    return shape
  }

  function link(start: Shape, end: Shape, from: Side = 'right', to: Side = 'left') {
    const aligned = start.x + start.width / 2 === end.x + end.width / 2 ||
      start.y + start.height / 2 === end.y + end.height / 2
    const line = createConnector({ shapeId: start.id, side: from }, { shapeId: end.id, side: to },
      aligned ? 'straight' : 'orthogonal')
    if (!line) throw new Error('A demo connector needs two distinct nodes.')
    connectors.push(line)
  }

  return { shapes, connectors, node, link }
}

function architecture() {
  const graph = drawing()
  const { node, link } = graph
  const web = node('Web client', 80, 80, 'slate')
  const mobile = node('Mobile app', 80, 300, 'slate')
  const gateway = node('API gateway', 300, 190, 'indigo')
  const identity = node('Identity', 300, 40, 'amber')
  const catalog = node('Catalog API', 520, 80, 'blue')
  const orders = node('Orders API', 520, 300, 'blue')
  const cache = node('Cache', 740, 80, 'teal', 'ellipse')
  const store = node('Orders DB', 740, 300, 'teal', 'ellipse')
  const queue = node('Event queue', 520, 430, 'amber', 'rectangle')
  const worker = node('Email worker', 740, 430, 'indigo')
  link(web, gateway)
  link(mobile, gateway)
  link(gateway, identity, 'top', 'bottom')
  link(gateway, catalog)
  link(gateway, orders)
  link(catalog, cache)
  link(orders, store)
  link(orders, queue, 'bottom', 'top')
  link(queue, worker)
  return graph
}

function purchaseApproval() {
  const graph = drawing()
  const { node, link } = graph
  const request = node('Submit request', 90, 85, 'blue', 'ellipse', 166)
  const review = node('Check budget', 330, 85, 'indigo', 'rectangle')
  const decision = node('Approved?', 330, 240, 'amber', 'diamond', 176, 110)
  const revise = node('Revise request', 90, 240, 'rose')
  const order = node('Issue order', 570, 240, 'blue', 'rectangle')
  const done = node('Notify vendor', 570, 395, 'teal', 'ellipse', 166)
  node('No', 202, 216, 'rose', 'rounded', 44, 26)
  node('Yes', 456, 216, 'teal', 'rounded', 44, 26)
  link(request, review)
  link(review, decision, 'bottom', 'top')
  link(decision, revise, 'left', 'right')
  link(revise, request, 'top', 'bottom')
  link(decision, order)
  link(order, done, 'bottom', 'top')
  return graph
}

function database() {
  const graph = drawing()
  const { node, link } = graph
  function table(name: string, x: number, y: number, fields: string[]) {
    node(name, x, y, 'indigo', 'rectangle', 180, 44)
    return fields.map((field, i) => node(field, x, y + 42 + i * 40,
      field.startsWith('FK') ? 'teal' : 'slate', 'rectangle', 180, 40))
  }

  const customers = table('Customers', 100, 90, ['PK  customer_id', 'email', 'full_name'])
  const orders = table('Orders', 380, 50, ['PK  order_id', 'FK  customer_id', 'ordered_at'])
  const items = table('Order items', 660, 10, ['PK  item_id', 'FK  order_id', 'FK  product_id', 'quantity'])
  const products = table('Products', 380, 300, ['PK  product_id', 'name', 'unit_price'])
  link(orders[1], customers[0], 'left', 'right')
  link(items[1], orders[0], 'left', 'right')
  link(items[2], products[0], 'left', 'right')
  return graph
}

function releasePipeline() {
  const graph = drawing()
  const services = ['Web', 'Mobile', 'Orders', 'Catalog', 'Billing', 'Search']
  const stages = ['Build', 'Test', 'Stage', 'Deploy']
  const colors: Color[] = ['blue', 'indigo', 'amber', 'teal']
  const start = graph.node('Commit', 44, 240, 'indigo', 'ellipse', 88)
  const end = graph.node('Live', 788, 240, 'teal', 'ellipse', 80)
  for (const [row, service] of services.entries()) {
    const y = 40 + row * 80
    let previous = graph.node(service, 180, y, 'slate', 'rectangle', 88, 44)
    graph.link(start, previous)
    for (const [column, stage] of stages.entries()) {
      const next = graph.node(stage, 300 + column * 120, y, colors[column], 'rounded', 88, 44)
      graph.link(previous, next)
      previous = next
    }
    graph.link(previous, end)
  }
  return graph
}

export const examples = [
  { name: 'Software architecture', description: 'Storefront clients, APIs, storage and events', build: architecture },
  { name: 'Purchase approval', description: 'Business flowchart with a revision loop', build: purchaseApproval },
  { name: 'Database relationships', description: 'Four tables linked by foreign keys', build: database },
  { name: 'Release pipeline', description: '32 shapes across six delivery paths', build: releasePipeline },
]

export type Example = typeof examples[number]

export function createDemo(example: Example): StoredDiagram {
  const { shapes, connectors } = example.build()
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(), name: example.name, createdAt: now, updatedAt: now,
    schemaVersion: SCHEMA_VERSION, shapes, connectors, grid: true, snap: false,
    view: demoView(shapes, 700, 500),
  }
}

// Leave space for the floating zoom controls beneath the diagram.
export function demoView(shapes: Shape[], width: number, height: number) {
  const left = Math.min(...shapes.map(s => s.x))
  const top = Math.min(...shapes.map(s => s.y))
  const right = Math.max(...shapes.map(s => s.x + s.width))
  const bottom = Math.max(...shapes.map(s => s.y + s.height))
  const zoom = Math.max(MIN_ZOOM, Math.min(1, (width - 48) / (right - left), (height - 112) / (bottom - top)))
  return { x: (width - (left + right) * zoom) / 2, y: (height - 64 - (top + bottom) * zoom) / 2, zoom }
}
