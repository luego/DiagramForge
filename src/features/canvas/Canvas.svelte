<script lang="ts">
  import { pan, zoomAt, type Point, type Viewport } from '../../engine/viewport'

  let { view = $bindable(), grid }: { view: Viewport; grid: boolean } = $props()
  let surface: SVGSVGElement
  let drag = $state<{ id: number; last: Point } | null>(null)

  // Keep a subset of the same world grid visible at low magnification.
  const spacing = $derived(20 * view.zoom * (view.zoom < 0.125 ? 16 : view.zoom < 0.5 ? 4 : 1))

  export function zoomFromCenter(factor: number) {
    view = zoomAt(view, { x: surface.clientWidth / 2, y: surface.clientHeight / 2 }, factor)
  }

  function wheel(event: WheelEvent) {
    event.preventDefault()
    const bounds = surface.getBoundingClientRect()
    const anchor = { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
    const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
      : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? bounds.height : 1
    view = zoomAt(view, anchor, Math.exp(-event.deltaY * unit * 0.002))
  }

  function startPan(event: PointerEvent) {
    if (drag || (event.button !== 0 && event.button !== 1)) return
    event.preventDefault()
    surface.setPointerCapture(event.pointerId)
    drag = { id: event.pointerId, last: { x: event.clientX, y: event.clientY } }
  }

  function move(event: PointerEvent) {
    if (event.pointerId !== drag?.id) return
    const { clientX: x, clientY: y } = event
    view = pan(view, { x: x - drag.last.x, y: y - drag.last.y })
    drag.last = { x, y }
  }

  function stopPan(event: PointerEvent) {
    if (event.pointerId === drag?.id) drag = null
  }
</script>

<main class="relative min-w-0 flex-1 bg-[#fafbfe]">
  <svg bind:this={surface} role="img" aria-label="Diagram canvas"
    class="absolute inset-0 h-full w-full touch-none select-none"
    class:cursor-grab={!drag} class:cursor-grabbing={drag !== null}
    onwheel={wheel} onpointerdown={startPan} onpointermove={move}
    onpointerup={stopPan} onpointercancel={stopPan} onlostpointercapture={stopPan}>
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
    </g>
  </svg>
</main>
