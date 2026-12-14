<script lang="ts">
  import type { StoredDiagram } from '../workspace/workspace'
  import ConnectorLayer from '../connectors/ConnectorLayer.svelte'
  import ShapeGraphic from '../shapes/ShapeGraphic.svelte'

  let { diagram }: { diagram: StoredDiagram } = $props()
</script>

<svg font-family="system-ui, sans-serif">
  <title>{diagram.name}</title>
  {#if diagram.connectors.length}
    <ConnectorLayer shapes={diagram.shapes} connectors={diagram.connectors} selection={[]}
      zoom={1} interactive={false} markerPrefix="export" />
  {/if}
  {#each diagram.shapes as shape (shape.id)}
    <ShapeGraphic {shape} hitArea={false} />
  {/each}
</svg>
