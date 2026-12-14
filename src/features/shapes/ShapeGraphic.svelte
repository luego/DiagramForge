<script lang="ts">
  import type { Shape } from '../../engine/shapes'

  let { shape, hitArea = true }: { shape: Shape; hitArea?: boolean } = $props()
  const cx = $derived(shape.width / 2)
  const cy = $derived(shape.height / 2)
  const label = $derived(shape.kind === 'text')
</script>

<g transform="translate({shape.x} {shape.y})" fill={shape.fill} stroke={shape.stroke}
  stroke-width={shape.strokeWidth}>
  {#if shape.kind === 'ellipse'}
    <ellipse {cx} {cy} rx={cx} ry={cy} />
  {:else if shape.kind === 'diamond'}
    <polygon points="{cx},0 {shape.width},{cy} {cx},{shape.height} 0,{cy}" />
  {:else if label}
    {#if hitArea}
      <rect width={shape.width} height={shape.height} fill="transparent" stroke="none" />
    {/if}
  {:else}
    <rect width={shape.width} height={shape.height} rx={shape.kind === 'rounded' ? 14 : 0} />
  {/if}
  {#if shape.text}
    <text x={cx} y={cy} text-anchor="middle" dominant-baseline="central"
      fill={label ? shape.fill : '#172033'} stroke={label ? shape.stroke : 'none'}
      font-size={label ? shape.height / 2 : 14} paint-order="stroke fill">{shape.text}</text>
  {/if}
</g>
