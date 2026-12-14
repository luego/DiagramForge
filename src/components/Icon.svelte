<script module lang="ts">
  const paths = {
    close: 'M5 5l14 14M19 5 5 19',
    diagram: 'M3 3h7v6H3zM14 15h7v6h-7zM6 9v9h8',
    trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
    panel: 'M3 4h18v16H3z M10 4v16',
    plus: 'M5 12h14M12 5v14',
    minus: 'M5 12h14',
    grid: 'M4 4h16v16H4zM4 12h16M12 4v16',
    reset: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M9 12h6m-3-3v6',
    undo: 'M8 5l-5 5 5 5M3 10h11a6 6 0 0 1 6 6v3',
    redo: 'M16 5l5 5-5 5M21 10H10a6 6 0 0 0-6 6v3',
    pointer: 'M5 3l15 10-7 1-3 7z',
    hand: 'M7 12V6a2 2 0 0 1 4 0v5-7a2 2 0 0 1 4 0v7-5a2 2 0 0 1 4 0v6-2a1.5 1.5 0 0 1 3 0v5a7 7 0 0 1-7 7h-1q-4 0-7-4l-5-6q1-3 5 0',
    rectangle: 'M3 5h18v14H3z',
    rounded: 'M7 5h10q4 0 4 4v6q0 4-4 4H7q-4 0-4-4V9q0-4 4-4z',
    ellipse: 'M2 12a10 8 0 1 0 20 0 10 8 0 1 0-20 0',
    diamond: 'M12 2l10 10-10 10L2 12z',
    text: 'M5 8V5h14v3M12 5v14M9 19h6',
    connector: 'M3 19h7v-13h11m-4-4 4 4-4 4',
    folder: 'M3 19V5h7l2 3h9v11z',
    properties: 'M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z',
    export: 'M12 15V3m-5 5 5-5 5 5M4 14v6h16v-6',
    device: 'M3 4h18v13H3zM12 17v3m-4 0h8',
  }
  export type IconName = keyof typeof paths
</script>

<script lang="ts">
  let { name, size = 18 }: { name: IconName; size?: number } = $props()
</script>

<svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24"
  fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
  <path d={paths[name]} />
</svg>
