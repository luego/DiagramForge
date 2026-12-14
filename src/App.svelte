<script lang="ts">
  import { tick } from 'svelte'
  import Canvas from './features/canvas/Canvas.svelte'
  import ViewControls from './features/canvas/ViewControls.svelte'
  import { initialViewport } from './engine/viewport'
  import Icon from './components/Icon.svelte'

  import ShapeProperties from './features/shapes/ShapeProperties.svelte'
  import { createShape, shapeNames, type Shape, type ShapeKind } from './engine/shapes'
  import { createConnector, type Port, type Route } from './engine/connectors'
  import { deleteSelection, duplicateSelection, emptyContent, select, selectAll, snapPoint, type Content } from './engine/editing'
  import { history, record, redo, undo, type History } from './engine/history'
  import EditMenu from './features/editing/EditMenu.svelte'

  const toolNames = Object.keys(shapeNames) as ShapeKind[]
  let edits = $state.raw(history())
  const content = $derived(edits.current)
  const { shapes, connectors, selection } = $derived(content)
  const selectedId = $derived(selection.length === 1 ? selection[0] : null)
  const selected = $derived(shapes.find(shape => shape.id === selectedId))
  const selectedLine = $derived(connectors.find(line => line.id === selectedId))
  let tool = $state<'Select' | 'Pan' | 'Connector'>('Select')
  let source = $state<Port | null>(null)
  let route = $state<Route>('straight')
  let inspector = $state<ShapeProperties>()
  let showProperties = $state(false)
  let managerOpen = $state(true)
  let canvas: Canvas
  let view = $state(initialViewport())
  let grid = $state(true)
  let snap = $state(false)

  function choose(id: string | null, toggle = false) {
    edits = { ...edits, current: select(content, id, toggle), group: undefined }
    source = null
  }

  function apply(next: History) {
    source = null
    tool = 'Select'
    edits = next
  }

  function commit(next: Content, group?: symbol) {
    apply(record(edits, next, group))
  }

  function clear() {
    if (window.confirm('Clear all shapes and connectors from this canvas? You can undo this action.')) {
      commit(emptyContent())
    }
  }

  function changeRoute(value: Route) {
    if (!selectedLine) {
      route = value
      return
    }
    commit({ ...content, connectors: connectors.map(line => line === selectedLine ? { ...line, route: value } : line) })
  }

  function choosePort(port: Port) {
    if (source) {
      const line = createConnector(source, port, route)
      if (line) {
        commit({ ...content, connectors: [...connectors, line], selection: [line.id] })
        return
      }
    }
    source = port
  }

  function deleteElement() {
    commit(deleteSelection(content))
  }

  function addShape(kind: ShapeKind) {
    const shape = createShape(kind, canvas.insertionPoint())
    if (snap) Object.assign(shape, snapPoint(shape))
    commit({ ...content, shapes: [...shapes, shape], selection: [shape.id] })
  }

  function update(shape: Shape, group?: symbol) {
    commit({ ...content, shapes: shapes.map(item => item.id === shape.id ? shape : item) }, group)
  }

  async function editText() {
    showProperties = true
    await tick()
    inspector?.editText()
  }

  function reset() {
    view = initialViewport()
  }
</script>

{#snippet controls()}
  <ViewControls zoom={view.zoom} bind:grid changeZoom={factor => canvas.zoomFromCenter(factor)} {reset} />
{/snippet}

<div class="flex h-dvh min-h-96 flex-col">
  <header class="flex h-14 shrink-0 items-center gap-2 border-b px-3 sm:gap-5 sm:px-4">
    <div class="flex items-center gap-2 text-base font-bold tracking-tight">
      <img src="/mark.svg" width="30" height="30" alt="" />
      DiagramForge
    </div>
    <nav class="flex gap-3 border-l pl-2 sm:pl-5" aria-label="Application">
      <button disabled>File</button>
      <EditMenu isDragging={() => canvas.isDragging()} undo={() => apply(undo(edits))} redo={() => apply(redo(edits))}
        duplicate={() => commit(duplicateSelection(content))} remove={deleteElement}
        all={() => apply({ ...edits, current: selectAll(content) })} {clear}
        canUndo={edits.past.length > 0} canRedo={edits.future.length > 0}
        hasSelection={selection.length > 0} hasContent={shapes.length > 0} />
      <button class="cursor-pointer" popovertarget="view-menu">View</button>
      <div id="view-menu" popover="auto" class="absolute top-12 left-[min(16rem,100vw-14rem)] m-0 rounded-lg border bg-white p-1 shadow-lg">
        {@render controls()}
        <label class="flex items-center gap-2 border-t p-2">
          <input type="checkbox" bind:checked={snap} class="accent-indigo-600" /> Snap to Grid
        </label>
      </div>
    </nav>
    <span class="ml-auto hidden rounded bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700 sm:block">Preview</span>
  </header>

  <div class="flex h-11 shrink-0 items-center gap-1 border-b px-3" role="toolbar" aria-label="Editor">
    <button aria-label="Diagram manager" title="Diagram manager" aria-expanded={managerOpen}
      class="cursor-pointer rounded-md p-2 hover:bg-slate-100 aria-expanded:bg-indigo-50 aria-expanded:text-indigo-700"
      onclick={() => managerOpen = !managerOpen}>
      <Icon name="panel" />
    </button>
    <div class="mx-2 h-5 border-l"></div>
    <button disabled={!edits.past.length} aria-label="Undo" title="Undo" onclick={() => apply(undo(edits))}
      class="cursor-pointer rounded p-2 enabled:hover:bg-slate-100 disabled:opacity-50"><Icon name="undo" /></button>
    <button disabled={!edits.future.length} aria-label="Redo" title="Redo" onclick={() => apply(redo(edits))}
      class="cursor-pointer rounded p-2 enabled:hover:bg-slate-100 disabled:opacity-50"><Icon name="redo" /></button>
    {#each (['Select', 'Pan'] as const) as mode}
      <button aria-label={mode} title={mode} aria-pressed={tool === mode}
        class="cursor-pointer rounded-md p-2 hover:bg-slate-100 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-700"
        onclick={() => { tool = mode; source = null }}>
        <Icon name={mode === 'Pan' ? 'hand' : 'pointer'} />
      </button>
    {/each}
    {#if tool === 'Connector' || selectedLine}
      <select aria-label="Connector type" class="rounded-md border p-1.5" value={selectedLine?.route ?? route}
        onchange={event => changeRoute(event.currentTarget.value as Route)}>
        <option value="straight">Straight</option>
        <option value="orthogonal">Orthogonal</option>
      </select>
    {/if}
    {#if selection.length}
      {@const label = selected ? 'Delete shape' : selectedLine ? 'Delete connector' : 'Delete selection'}
      <button class="cursor-pointer rounded-md p-2 text-red-600 hover:bg-red-50"
        aria-label={label} title={label}
        onclick={deleteElement}><Icon name="trash" /></button>
    {/if}
    <button aria-label="Properties" class="p-2 md:hidden" aria-expanded={showProperties}
      onclick={() => showProperties = !showProperties}><Icon name="properties" /></button>
    <button disabled class="ml-auto flex items-center gap-2 rounded-md border px-3 py-1">
      <Icon name="export" size={16} /> Export
    </button>
  </div>

  <nav aria-label="Document tabs" class="flex h-10 shrink-0 items-center gap-4 border-b bg-slate-50 px-5 text-xs text-slate-500">
    No open tabs
    <button disabled aria-label="New diagram"><Icon name="plus" /></button>
  </nav>

  <div class="relative flex min-h-0 flex-1 flex-wrap sm:flex-nowrap">
    {#if managerOpen}
      <aside aria-label="Diagram manager" class="flex h-12 w-full shrink-0 items-center border-b sm:block sm:h-auto sm:w-48 sm:border-r sm:border-b-0 lg:w-56">
        <h2><Icon name="folder" /> Diagrams</h2>
        <p>No saved diagrams</p>
      </aside>
    {/if}
    <aside aria-label="Shapes" class="flex w-14 shrink-0 flex-col items-center gap-1 overflow-auto border-r py-3">
      {#each toolNames as tool}
        <button aria-label={shapeNames[tool]} title={shapeNames[tool]} onclick={() => addShape(tool)}
          class="cursor-pointer rounded-md p-2.5 hover:bg-indigo-50 hover:text-indigo-700">
          <Icon name={tool} size={20} />
        </button>
      {/each}
      <button aria-label="Connector" title="Connector" aria-pressed={tool === 'Connector'}
        class="cursor-pointer rounded-md p-2.5 hover:bg-indigo-50 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-700"
        onclick={() => {
          tool = tool === 'Connector' ? 'Select' : 'Connector'
          choose(null)
        }}><Icon name="connector" size={20} /></button>
    </aside>
    <div class="relative flex min-w-0 flex-1">
      <Canvas bind:this={canvas} bind:view {grid} {shapes} {selected} hand={tool === 'Pan'}
        {connectors} {selection} {snap} connecting={tool === 'Connector'} {source} {choosePort}
        select={choose} update={(next, group) => commit({ ...content, shapes: next }, group)} {editText} />
      <div class="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-lg border bg-white p-1 shadow-sm">
        {@render controls()}
      </div>
    </div>
    <aside aria-label="Properties" class:hidden={!showProperties}
      class="absolute inset-y-0 right-0 w-52 shrink-0 overflow-auto border-l bg-white md:static md:block lg:w-64">
      <h2><Icon name="properties" /> Properties</h2>
      {#if tool === 'Connector' || selectedLine}
        <section class="p-4">
          <h3 class="font-medium">Connector</h3>
          <div class="mt-2 text-slate-600">
            {#if selectedLine}
              {selectedLine.route === 'straight' ? 'Straight' : 'Orthogonal'} · {selectedLine.from.side} → {selectedLine.to.side}
            {:else}
              {source ? 'Choose a port on another shape.' : 'Choose a starting port.'}
            {/if}
          </div>
        </section>
      {:else if selected}
        <ShapeProperties bind:this={inspector} shape={selected} {update} />
      {:else if selection.length > 1}
        <p>{selection.length} elements selected</p>
      {:else}
        <section class="space-y-4 p-4">
          <h3 class="font-medium">Canvas</h3>
          <label class="flex items-center gap-2">
            <input type="checkbox" bind:checked={grid} class="accent-indigo-600" /> Show grid
          </label>
          <label class="flex items-center gap-2">
            <input type="checkbox" bind:checked={snap} class="accent-indigo-600" /> Snap to Grid
          </label>
          <div class="flex justify-between text-slate-600 tabular-nums">
            <span>X {Math.round(view.x)}</span>
            <span>Y {Math.round(view.y)}</span>
          </div>
        </section>
      {/if}
    </aside>
  </div>

  <footer class="flex h-8 shrink-0 items-center gap-2 border-t px-4 text-xs text-slate-600">
    <Icon name="device" size={15} /> Local workspace
    <span class="ml-auto">{tool === 'Connector' ? 'Click two ports to connect shapes' : 'Drag to pan · Scroll to zoom'}</span>
  </footer>
</div>
