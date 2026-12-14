<script lang="ts">
  let { undo, redo, duplicate, remove, all, clear, canUndo, canRedo, hasSelection, hasContent, isDragging }: {
    isDragging: () => boolean
    undo: () => void
    redo: () => void
    duplicate: () => void
    remove: () => void
    all: () => void
    clear: () => void
    canUndo: boolean
    canRedo: boolean
    hasSelection: boolean
    hasContent: boolean
  } = $props()

  let menu: HTMLDivElement
  const actions = $derived([
    { label: 'Undo', shortcut: 'Ctrl+Z', run: undo, enabled: canUndo },
    { label: 'Redo', shortcut: 'Ctrl+Y', run: redo, enabled: canRedo },
    { label: 'Duplicate Selection', shortcut: 'Ctrl+D', run: duplicate, enabled: hasSelection },
    { label: 'Delete Selection', shortcut: 'Delete', run: remove, enabled: hasSelection },
    { label: 'Select All', shortcut: 'Ctrl+A', run: all, enabled: hasContent },
    { label: 'Clear Canvas', shortcut: '', run: clear, enabled: hasContent },
  ])

  function shortcut(event: KeyboardEvent) {
    if (event.defaultPrevented || event.altKey || event.isComposing) return
    if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]')) return
    const key = event.key.toLowerCase()
    const modifier = event.ctrlKey || event.metaKey
    let command = (modifier ? 'ctrl+' : '') + key
    if (command === 'ctrl+z' && event.shiftKey) command = 'ctrl+y'
    else if (event.shiftKey) return
    if (command === 'backspace') command = 'delete'
    const action = actions.find(item => item.shortcut && item.shortcut.toLowerCase() === command)
    if (!action) return
    event.preventDefault()
    if (action.enabled && !isDragging()) action.run()
  }
</script>

<svelte:window onkeydown={shortcut} />

<button class="cursor-pointer" popovertarget="edit-menu">Edit</button>
<div id="edit-menu" bind:this={menu} popover="auto"
  class="absolute top-12 left-[min(13rem,100vw-16rem)] m-0 w-60 rounded-lg border bg-white p-1 shadow-lg">
  {#each actions as action}
    <button class="flex w-full cursor-pointer items-center justify-between rounded px-3 py-2 enabled:hover:bg-indigo-50 disabled:opacity-60"
      disabled={!action.enabled} aria-label={action.label} onclick={() => { menu.hidePopover(); action.run() }}>
      {action.label}<kbd class="text-xs text-slate-500">{action.shortcut}</kbd>
    </button>
  {/each}
</div>
