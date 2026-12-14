<script lang="ts">
  import { MAX_ZOOM, MIN_ZOOM } from '../../engine/viewport'
  import Icon from '../../components/Icon.svelte'

  let { zoom, grid = $bindable(), changeZoom, reset }: {
    zoom: number
    grid: boolean
    changeZoom: (factor: number) => void
    reset: () => void
  } = $props()
</script>

<div class="view-controls flex items-center gap-1 text-slate-700">
  <button aria-label="Toggle grid" title="Toggle grid" aria-pressed={grid} onclick={() => grid = !grid}>
    <Icon name="grid" />
  </button>
  <div class="mx-1 h-5 border-l"></div>
  <button aria-label="Zoom out" title="Zoom out" disabled={zoom <= MIN_ZOOM} onclick={() => changeZoom(0.8)}>
    <Icon name="minus" />
  </button>
  <span class="w-12 text-center tabular-nums">{Math.round(zoom * 100)}%</span>
  <button aria-label="Zoom in" title="Zoom in" disabled={zoom >= MAX_ZOOM} onclick={() => changeZoom(1.25)}>
    <Icon name="plus" />
  </button>
  <button aria-label="Reset view" title="Reset view" onclick={reset}>
    <Icon name="reset" />
  </button>
</div>
