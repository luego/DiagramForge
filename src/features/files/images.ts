import { mount, unmount } from 'svelte'
import DiagramImage from './DiagramImage.svelte'
import type { StoredDiagram } from '../workspace/workspace'

export interface ImageOptions {
  padding: number
  background: string | null
}

export interface SvgImage {
  blob: Blob
  width: number
  height: number
}

export function renderSvg(diagram: StoredDiagram, options: ImageOptions): SvgImage {
  const host = document.createElement('div')
  host.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none'
  document.body.append(host)
  let component: ReturnType<typeof mount> | undefined
  try {
    component = mount(DiagramImage, { target: host, props: { diagram } })
    const svg = host.querySelector('svg')!
    // Measure actual text and routed segments, including those outside the editor viewport.
    const bounds = svg.getBBox()
    // SVG geometry bounds omit strokes, mitered diamond tips and arrowheads.
    const bleed = diagram.shapes.reduce((margin, shape) => {
      const half = shape.strokeWidth / 2
      const extent = shape.kind === 'diamond' ? Math.min(4 * half,
        half * Math.hypot(shape.width, shape.height) / Math.min(shape.width, shape.height)) : half
      return Math.max(margin, extent)
    }, diagram.connectors.length ? 6 : 0)
    const margin = options.padding + bleed
    const width = Math.max(1, Math.ceil(bounds.width + 2 * margin))
    const height = Math.max(1, Math.ceil(bounds.height + 2 * margin))
    const x = bounds.x - margin
    const y = bounds.y - margin
    svg.setAttribute('viewBox', `${x} ${y} ${width} ${height}`)
    svg.setAttribute('width', String(width))
    svg.setAttribute('height', String(height))
    if (options.background) {
      const rect = document.createElementNS(svg.namespaceURI, 'rect')
      for (const [key, value] of Object.entries({ x, y, width, height, fill: options.background })) {
        rect.setAttribute(key, String(value))
      }
      svg.prepend(rect)
    }
    const xml = new XMLSerializer().serializeToString(svg)
    return { blob: new Blob([xml], { type: 'image/svg+xml' }), width, height }
  } finally {
    if (component) void unmount(component)
    host.remove()
  }
}

export async function renderPng({ blob, width, height }: SvgImage): Promise<Blob> {
  if (width > 32767 || height > 32767 || width * height > 64_000_000) {
    throw new Error('Diagram too large for PNG. Reduce the spacing or export SVG.')
  }
  const url = URL.createObjectURL(blob)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('PNG rendering is unavailable in this browser.')
    context.drawImage(image, 0, 0)
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(data => data ? resolve(data) : reject(new Error('Could not encode PNG.')), 'image/png')
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}
