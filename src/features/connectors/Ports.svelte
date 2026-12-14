<script lang="ts">
  import { portPosition, sides, type Port } from '../../engine/connectors'
  import { shapeNames, type Shape } from '../../engine/shapes'

  let { shapes, zoom, source, choose }: {
    shapes: Shape[]
    zoom: number
    source: Port | null
    choose: (port: Port) => void
  } = $props()
</script>

{#each shapes as shape, index (shape.id)}
  {#each sides as side}
    {@const position = portPosition(shape, side)}
    {@const active = source?.shapeId === shape.id && source.side === side}
    <circle cx={position.x} cy={position.y} r={6 / zoom} stroke-width={2 / zoom}
      class="cursor-crosshair hover:fill-indigo-300" stroke="#5046da" fill={active ? '#5046da' : 'white'}
      role="button" tabindex="0" aria-pressed={active}
      aria-label="{shapeNames[shape.kind]} {index + 1} {side} port"
      onpointerdown={event => {
        if (event.button !== 0) return
        event.stopPropagation()
        choose({ shapeId: shape.id, side })
      }}
      onkeydown={event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          choose({ shapeId: shape.id, side })
        }
      }} />
  {/each}
{/each}
