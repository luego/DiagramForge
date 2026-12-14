<script lang="ts">
  import { pan, screenToWorld, zoomAt, type Point, type Viewport } from '../../engine/viewport'
  import { corners, moveShape, resizeShape, type Corner, type Shape } from '../../engine/shapes'
  import ShapeGraphic from '../shapes/ShapeGraphic.svelte'
  import ConnectorLayer from '../connectors/ConnectorLayer.svelte'
  import Ports from '../connectors/Ports.svelte'
  import type { Connector, Port } from '../../engine/connectors'

  let { view = $bindable(), grid, shapes, selected, select, update, editText, hand,
    connectors, selectedId, connecting, source, choosePort }: {
    connectors: Connector[]
    selectedId: string | null
    connecting: boolean
    source: Port | null
    choosePort: (port: Port) => void
    view: Viewport
    grid: boolean
    shapes: Shape[]
    selected: Shape | undefined
    select: (id: string | null) => void
    update: (shape: Shape) => void
    editText: () => void
    hand: boolean
  } = $props()
  let surface: SVGSVGElement
  type Drag = { id: number; start: Point } & (
    { mode: 'pan'; view: Viewport } |
    { mode: 'shape'; original: Shape; corner?: Corner }
  )
  let drag = $state.raw<Drag | null>(null)

  // Keep a subset of the same world grid visible at low magnification.
  const spacing = $derived(20 * view.zoom * (view.zoom < 0.125 ? 16 : view.zoom < 0.5 ? 4 : 1))

  function center() {
    return { x: surface.clientWidth / 2, y: surface.clientHeight / 2 }
  }

  export function insertionPoint() {
    const origin = center()
    const step = Math.min(32, origin.x / 5, origin.y / 5)
    for (const offset of [0, 1, -1, 2, -2, 3, -3]) {
      const point = screenToWorld(view, { x: origin.x + step * offset, y: origin.y + step * offset })
      if (!shapes.some(s => Math.abs(s.x + s.width / 2 - point.x) < 1 &&
          Math.abs(s.y + s.height / 2 - point.y) < 1)) return point
    }
    return screenToWorld(view, origin)
  }

  export function zoomFromCenter(factor: number) {
    view = zoomAt(view, center(), factor)
  }

  function wheel(event: WheelEvent) {
    event.preventDefault()
    if (drag) return
    const bounds = surface.getBoundingClientRect()
    const anchor = { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
    const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
      : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? bounds.height : 1
    view = zoomAt(view, anchor, Math.exp(-event.deltaY * unit * 0.002))
  }

  function startDrag(event: PointerEvent, shape?: Shape, corner?: Corner) {
    event.stopPropagation()
    if (drag || (event.button !== 0 && event.button !== 1)) return
    const id = event.pointerId
    if (event.button === 1) event.preventDefault()
    const start = { x: event.clientX, y: event.clientY }
    const target = event.currentTarget as SVGElement
    target.setPointerCapture(id)
    if (event.button === 0 && !hand) {
      select(shape?.id ?? null)
      if (shape) {
        drag = { id, start, mode: 'shape', original: shape, corner }
        return
      }
    }
    drag = { id, start, mode: 'pan', view }
  }

  function move(event: PointerEvent) {
    if (event.pointerId !== drag?.id) return
    const x = event.clientX - drag.start.x
    const y = event.clientY - drag.start.y
    if (drag.mode === 'pan') {
      view = pan(drag.view, { x, y })
      return
    }
    const delta = { x: x / view.zoom, y: y / view.zoom }
    update(drag.corner ? resizeShape(drag.original, drag.corner, delta) : moveShape(drag.original, delta))
  }

  function stopDrag(event: PointerEvent) {
    if (event.pointerId === drag?.id) drag = null
  }
</script>

<main class="relative min-w-0 flex-1 bg-[#fafbfe]">
  <svg bind:this={surface} role="img" aria-label="Diagram canvas"
    class="absolute inset-0 h-full w-full touch-none select-none"
    class:cursor-grab={!drag} class:cursor-grabbing={drag !== null}
    onwheel={wheel} onpointerdown={event => startDrag(event)} onpointermove={move}
    onpointerup={stopDrag} onpointercancel={stopDrag} onlostpointercapture={stopDrag}>
    <title>Drag to pan. Scroll to zoom.</title>
    {#if grid}
      <defs>
        <pattern id="grid" patternUnits="userSpaceOnUse"
          x={view.x % spacing - 2} y={view.y % spacing - 2} width={spacing} height={spacing}>
          <circle cx="2" cy="2" r="1" fill="#bfc7d7" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#grid)" />
    {/if}
    <g transform="translate({view.x} {view.y}) scale({view.zoom})">
      {#if grid}
        <path d="M-6 0H6M0 -6V6" transform="scale({1 / view.zoom})"
          stroke="#655bd8" stroke-width="1.5" />
      {/if}
      <ConnectorLayer {shapes} {connectors} {selectedId} zoom={view.zoom} interactive={!hand && !connecting} {select} />
      {#each shapes as shape (shape.id)}
        <g data-shape={shape.kind} class:cursor-move={!hand} role="button" tabindex={connecting ? -1 : 0}
          pointer-events={connecting ? 'none' : 'auto'}
          aria-label={shape.text || shape.kind} aria-pressed={selected?.id === shape.id}
          onkeydown={event => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              select(shape.id)
            }
          }}
          onpointerdown={event => startDrag(event, shape)}
          ondblclick={() => !hand && editText()}>
          <ShapeGraphic {shape} />
        </g>
      {/each}
      {#if connecting}
        <Ports {shapes} zoom={view.zoom} {source} choose={choosePort} />
      {:else if selected && !hand}
        {@const size = Math.min(10 / view.zoom, selected.width / 3, selected.height / 3)}
        <g transform="translate({selected.x} {selected.y})" stroke="#4f46e5" stroke-width={1.5 / view.zoom}>
          <rect width={selected.width} height={selected.height} fill="none" pointer-events="none" />
          {#each corners as corner}
            <rect role="presentation" data-corner={corner} fill="white" width={size} height={size}
              x={(corner.endsWith('w') ? 0 : selected.width) - size / 2}
              y={(corner.startsWith('n') ? 0 : selected.height) - size / 2}
              style:cursor="{corner}-resize" onpointerdown={event => startDrag(event, selected, corner)} />
          {/each}
        </g>
      {/if}
    </g>
  </svg>
</main>
