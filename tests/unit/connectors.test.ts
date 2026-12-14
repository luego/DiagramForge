import { expect, test } from 'vitest'
import { connectorPoints, createConnector, portPosition, sides, withoutElements } from '../../src/engine/connectors'
import { createShape, moveShape, resizeShape } from '../../src/engine/shapes'

const a = createShape('rectangle', { x: 0, y: 0 })
const b = createShape('ellipse', { x: 300, y: 140 })
const from = { shapeId: a.id, side: 'right' } as const
const to = { shapeId: b.id, side: 'left' } as const

test('a connector needs two different shapes', () => {
  expect(createConnector(from, { ...from, side: 'bottom' }, 'straight')).toBeNull()
})

test('straight endpoints reflect movement and resizing without rewriting the connector', () => {
  const line = Object.freeze(createConnector(from, to, 'straight')!)
  expect(connectorPoints(line, a, b)).toEqual([{ x: 72, y: 0 }, { x: 228, y: 140 }])
  const moved = moveShape(a, { x: -11, y: 30 })
  const resized = resizeShape(b, 'nw', { x: -10, y: 30 })
  expect(connectorPoints(line, moved, resized)).toEqual([{ x: 61, y: 30 }, { x: 218, y: 155 }])
})

test.each(sides)('routes from the %s port to every target side with axis-aligned segments', side => {
  for (const target of sides) {
    const line = createConnector({ ...from, side }, { ...to, side: target }, 'orthogonal')!
    const points = connectorPoints(line, a, b)
    expect(points[0]).toEqual(portPosition(a, side))
    expect(points.at(-1)).toEqual(portPosition(b, target))
    for (const [index, next] of points.slice(1).entries()) {
      const previous = points[index]
      expect(previous.x === next.x || previous.y === next.y).toBe(true)
    }
  }
})

test('deleting a shape removes both incoming and outgoing connections only', () => {
  const third = { ...from, shapeId: 'third' }
  const other = createConnector(to, third, 'straight')!
  const lines = [createConnector(from, to, 'straight')!, other, createConnector(third, from, 'orthogonal')!]
  expect(withoutElements(lines, new Set([a.id]))).toEqual([other])
  expect(lines).toHaveLength(3)
})
