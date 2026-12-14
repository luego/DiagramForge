<script lang="ts">
  import { connectorPoints, type Connector } from '../../engine/connectors'
  import type { Shape } from '../../engine/shapes'

  let { shapes, connectors, selection, zoom, interactive, select, markerPrefix = 'arrow' }: {
    markerPrefix?: string
    shapes: Shape[]
    connectors: Connector[]
    selection: string[]
    zoom: number
    interactive: boolean
    select?: (id: string, toggle?: boolean) => void
  } = $props()

  const byId = $derived(new Map(shapes.map(shape => [shape.id, shape])))
</script>

<defs>
  {#each selection.length ? ['normal', 'selected'] : ['normal'] as state}
    <marker id="{markerPrefix}-{state}" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="10"
      refX="10" refY="5" orient="auto">
      <path d="M0 0L11 5L0 10L2 5Z" fill={state === 'selected' ? '#5046da' : '#475569'} />
    </marker>
  {/each}
</defs>

{#each connectors as line (line.id)}
  {@const source = byId.get(line.from.shapeId)}
  {@const target = byId.get(line.to.shapeId)}
  {#if source && target}
    {@const points = connectorPoints(line, source, target).map(p => `${p.x},${p.y}`).join(' ')}
    {@const active = selection.includes(line.id)}
    <polyline data-route={line.route} {points} fill="none" stroke-linejoin="round"
      stroke={active ? '#5046da' : '#475569'} stroke-width={active ? 3 : 2}
      marker-end="url(#{markerPrefix}-{active ? 'selected' : 'normal'})" pointer-events="none" />
    {#if interactive}
      <polyline {points} fill="none" stroke="transparent" stroke-width={Math.max(3, 14 / zoom)}
        class="cursor-pointer" role="button" tabindex="0" aria-label="{line.route} connector"
        aria-pressed={active}
        onpointerdown={event => {
          if (event.button !== 0) return
          event.stopPropagation()
          select?.(line.id, event.shiftKey || event.ctrlKey || event.metaKey)
        }}
        onkeydown={event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            select?.(line.id, event.shiftKey || event.ctrlKey || event.metaKey)
          }
        }} />
    {/if}
  {/if}
{/each}
