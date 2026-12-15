<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { WorkspaceSession } from './features/workspace/session.svelte'
  import Tabs from './features/workspace/Tabs.svelte'
  import DiagramManager from './features/workspace/DiagramManager.svelte'
  import FileMenu from './features/workspace/FileMenu.svelte'
  import DemoPicker from './features/demos/DemoPicker.svelte'
  import { createDemo, demoView, type Example } from './features/demos/diagrams'
  import DiagramFiles from './features/files/DiagramFiles.svelte'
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
  const session = new WorkspaceSession()
  let files: DiagramFiles
  let demos: DemoPicker
  onMount(() => { void session.load() })
  const active = $derived(session.active)
  const edits = $derived(active?.edits ?? history())
  const content = $derived(edits.current)
  const { shapes, connectors, selection } = $derived(content)
  const selectedId = $derived(selection.length === 1 ? selection[0] : null)
  const selected = $derived(shapes.find(shape => shape.id === selectedId))
  const selectedLine = $derived(connectors.find(line => line.id === selectedId))
  let tool = $state<'Select' | 'Pan' | 'Connector'>('Select')
  let source = $state.raw<Port | null>(null)
  let route = $state<Route>('straight')
  let inspector = $state<ShapeProperties>()
  let showProperties = $state(false)
  let managerOpen = $state(true)
  let canvas = $state<Canvas>()
  const activeId = $derived(session.workspace.activeId)
  const view = $derived(active?.view ?? initialViewport())
  const grid = $derived(active?.grid ?? true)
  const snap = $derived(active?.snap ?? false)

  $effect(() => {
    // Only reset transient tools when switching documents, never on a viewport update.
    activeId
    tool = 'Select'
    source = null
    showProperties = false
  })

  function choose(id: string | null, toggle = false) {
    session.update({ edits: { ...edits, current: select(content, id, toggle), group: undefined } })
    source = null
  }

  function apply(next: History) {
    source = null
    tool = 'Select'
    session.update({ edits: next })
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
    if (!canvas) return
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

  async function openDemo(example: Example) {
    const diagram = createDemo(example)
    session.importDiagram(diagram)
    await tick()
    if (!canvas) return
    const { width, height } = canvas.dimensions()
    session.update({ view: demoView(diagram.shapes, width, height) })
  }

  function reset() {
    session.update({ view: initialViewport() })
  }
</script>

{#snippet controls()}
  <ViewControls zoom={view.zoom} bind:grid={() => grid, grid => session.update({ grid })}
    changeZoom={factor => canvas?.zoomFromCenter(factor)} {reset} />
{/snippet}

{#snippet snapToggle()}
  <label class="flex items-center gap-2">
    <input type="checkbox" bind:checked={() => snap, snap => session.update({ snap })} class="accent-indigo-600" />
    Snap to Grid
  </label>
{/snippet}

<DiagramFiles bind:this={files} {session} />
<DemoPicker bind:this={demos} choose={openDemo} />
<div class="flex h-dvh min-h-96 flex-col">
  <header class="flex h-14 shrink-0 items-center gap-2 border-b px-3 sm:gap-5 sm:px-4">
    <div class="flex items-center gap-2 text-base font-bold tracking-tight">
      <img src="/mark.svg" width="30" height="30" alt="" />
      DiagramForge
    </div>
    <nav class="flex gap-3 border-l pl-2 sm:pl-5" aria-label="Application">
      <FileMenu {session} importFile={() => files.chooseFile()} exportFile={format => files.openExport(format)}
        openDemo={() => demos.open()} />
      {#if active}
        <EditMenu isDragging={() => canvas?.isDragging() ?? false} undo={() => apply(undo(edits))} redo={() => apply(redo(edits))}
          duplicate={() => commit(duplicateSelection(content))} remove={deleteElement}
          all={() => apply({ ...edits, current: selectAll(content) })} {clear}
          canUndo={edits.past.length > 0} canRedo={edits.future.length > 0}
          hasSelection={selection.length > 0} hasContent={shapes.length > 0} />
        <button class="cursor-pointer" popovertarget="view-menu">View</button>
        <div id="view-menu" popover="auto" class="absolute top-12 left-[min(16rem,100vw-14rem)] m-0 rounded-lg border bg-white p-1 shadow-lg">
          {@render controls()}
          <div class="border-t p-2">{@render snapToggle()}</div>
        </div>
      {:else}
        <button disabled>Edit</button>
        <button disabled>View</button>
      {/if}
    </nav>
    <span role="status" class="ml-auto text-xs text-slate-500">
      {#if session.status === 'error'}
        <span class="text-red-700">Local storage unavailable. Changes are not saved.</span>
      {:else if session.status === 'loading'}
        Loading workspace…
      {:else if session.status === 'saving'}
        Saving…
      {:else}
        Saved locally
      {/if}
    </span>
  </header>

  <div class="flex h-11 shrink-0 items-center gap-1 border-b px-3" role="toolbar" aria-label="Editor">
    <button aria-label="Diagram manager" title="Diagram manager" aria-expanded={managerOpen}
      class="cursor-pointer rounded-md p-2 hover:bg-slate-100 aria-expanded:bg-indigo-50 aria-expanded:text-indigo-700"
      onclick={() => managerOpen = !managerOpen}>
      <Icon name="panel" />
    </button>
    {#if active}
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
    {/if}
    <button disabled={!active} class="ml-auto flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1 enabled:hover:bg-indigo-50"
      onclick={() => files.openExport()}>
      <Icon name="export" size={16} /> Export
    </button>
  </div>

  <Tabs {session} />

  <div class="relative flex min-h-0 flex-1 flex-wrap sm:flex-nowrap">
    {#if managerOpen}
      <DiagramManager {session} />
    {/if}
    {#if active}
      {#key active.id}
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
          <Canvas bind:this={canvas} bind:view={() => view, view => session.update({ view })} {grid} {shapes} {selected} hand={tool === 'Pan'}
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
                <input type="checkbox" bind:checked={() => grid, grid => session.update({ grid })} class="accent-indigo-600" /> Show grid
              </label>
              {@render snapToggle()}
              <div class="flex justify-between text-slate-600 tabular-nums">
                <span>X {Math.round(view.x)}</span>
                <span>Y {Math.round(view.y)}</span>
              </div>
            </section>
          {/if}
        </aside>
      {/key}
    {:else}
      <main class="flex flex-1 flex-col items-center justify-center gap-3 bg-slate-50 p-6 text-center">
        {#if session.status !== 'loading'}
          <div class="rounded-xl border bg-white p-4 text-indigo-600 shadow-sm"><Icon name="diagram" size={36} /></div>
          <h1 class="text-xl font-semibold">{session.workspace.documents.length ? 'No diagram open' : 'Create your first diagram'}</h1>
          <p class="text-slate-600">{session.workspace.documents.length ? 'Open a diagram from the manager or the File menu.' : 'Start with a blank canvas.'}</p>
          <button class="mt-2 flex cursor-pointer items-center gap-2 rounded-md bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700"
            onclick={() => session.create()}><Icon name="plus" /> Create Diagram</button>
          <div class="flex gap-2 text-indigo-700">
            <button class="cursor-pointer px-3 py-2 font-medium hover:underline"
              onclick={() => files.chooseFile()}>Import JSON</button>
            <button class="cursor-pointer px-3 py-2 font-medium hover:underline"
              onclick={() => demos.open()}>Open Demo</button>
          </div>
        {/if}
      </main>
    {/if}
  </div>

  <footer class="flex h-8 shrink-0 items-center gap-2 border-t px-4 text-xs text-slate-600">
    <Icon name="device" size={15} /> Local workspace
    {#if active}
      <span class="ml-auto">{tool === 'Connector' ? 'Click two ports to connect shapes' : 'Drag to pan · Scroll to zoom'}</span>
    {/if}
  </footer>
</div>
