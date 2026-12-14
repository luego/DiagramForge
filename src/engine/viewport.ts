export interface Point {
  x: number
  y: number
}

export interface Viewport extends Point {
  zoom: number
}

export const MIN_ZOOM = 0.1
export const MAX_ZOOM = 8

export function initialViewport(): Viewport {
  return { x: 0, y: 0, zoom: 1 }
}

// Screen coordinates are CSS pixels relative to the canvas's top-left corner.
export function worldToScreen(view: Viewport, point: Point): Point {
  return { x: point.x * view.zoom + view.x, y: point.y * view.zoom + view.y }
}

export function screenToWorld(view: Viewport, point: Point): Point {
  return { x: (point.x - view.x) / view.zoom, y: (point.y - view.y) / view.zoom }
}

export function pan(view: Viewport, delta: Point): Viewport {
  return { ...view, x: view.x + delta.x, y: view.y + delta.y }
}

export function zoomAt(view: Viewport, anchor: Point, factor: number): Viewport {
  const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, view.zoom * factor))
  if (zoom === view.zoom) return view

  const fixedPoint = screenToWorld(view, anchor)
  return { zoom, x: anchor.x - fixedPoint.x * zoom, y: anchor.y - fixedPoint.y * zoom }
}
