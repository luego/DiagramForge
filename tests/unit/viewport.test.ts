import { expect, test } from 'vitest'
import {
  MAX_ZOOM, MIN_ZOOM, initialViewport, pan, screenToWorld, worldToScreen, zoomAt,
} from '../../src/engine/viewport'

test('translation is measured in screen pixels after scaling', () => {
  const view = { x: -35, y: 75, zoom: 2 }
  expect(worldToScreen(view, { x: 10, y: -50 })).toEqual({ x: -15, y: -25 })
  expect(screenToWorld(view, { x: -15, y: -25 })).toEqual({ x: 10, y: -50 })
})

test.each([MIN_ZOOM, 0.75, 1, 2.375, MAX_ZOOM])('coordinates round trip at zoom %s', zoom => {
  const view = { x: 123.75, y: -550, zoom }
  const point = { x: -91.3, y: 14.83 }
  const restored = screenToWorld(view, worldToScreen(view, point))
  expect(restored.x).toBeCloseTo(point.x, 10)
  expect(restored.y).toBeCloseTo(point.y, 10)
})

test.each([[0.001, MIN_ZOOM], [1.5, 3], [100, MAX_ZOOM]])(
  'zoom factor %s preserves the anchor even when clamped', (factor, expected) => {
    const view = { x: -73, y: 49, zoom: 2 }
    const anchor = { x: 201, y: 57 }
    const point = screenToWorld(view, anchor)
    const next = zoomAt(view, anchor, factor)
    expect(next.zoom).toBe(expected)
    const projected = worldToScreen(next, point)
    expect(projected.x).toBeCloseTo(anchor.x)
    expect(projected.y).toBeCloseTo(anchor.y)
  },
)

test('panning at high zoom only translates the view', () => {
  const original = Object.freeze({ x: 25, y: -75, zoom: 6 })
  expect(pan(original, { x: -100, y: 30 })).toEqual({ x: -75, y: -45, zoom: 6 })
  expect(initialViewport()).toEqual({ x: 0, y: 0, zoom: 1 })
})
