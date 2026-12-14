import { expect, test } from 'vitest'
import { corners, createShape, MIN_SIZE, moveShape, resizeShape, shapeNames, type ShapeKind } from '../../src/engine/shapes'

const center = { x: -5.25, y: 123.5 }

test.each(Object.keys(shapeNames) as ShapeKind[])('creates a serializable %s at the requested center', kind => {
  const shape = createShape(kind, center)
  expect(shape.kind).toBe(kind)
  expect(shape.x + shape.width / 2).toBe(center.x)
  expect(shape.y + shape.height / 2).toBe(center.y)
  expect(JSON.parse(JSON.stringify(shape))).toEqual(shape)
  expect(createShape(kind, center).id).not.toBe(shape.id)
})

test('moving preserves all other properties and leaves the original unchanged', () => {
  const shape = Object.freeze(createShape('ellipse', center))
  expect(moveShape(shape, { x: 5, y: -6 })).toEqual({ ...shape, x: shape.x + 5, y: shape.y - 6 })
})

test.each(corners)('resizing from %s keeps the opposite corner fixed at minimum size', corner => {
  const shape = Object.freeze(createShape('diamond', center))
  const west = corner.endsWith('w')
  const north = corner.startsWith('n')
  const result = resizeShape(shape, corner, { x: west ? 200 : -200, y: north ? 200 : -200 })
  expect(result.width).toBe(MIN_SIZE)
  expect(result.height).toBe(MIN_SIZE)
  expect(result.x).toBe(west ? shape.x + shape.width - MIN_SIZE : shape.x)
  expect(result.y).toBe(north ? shape.y + shape.height - MIN_SIZE : shape.y)
})
