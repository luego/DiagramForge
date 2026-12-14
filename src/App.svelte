<script lang="ts">
  import { tick } from 'svelte'
  import Canvas from './features/canvas/Canvas.svelte'
  import ViewControls from './features/canvas/ViewControls.svelte'
  import { initialViewport } from './engine/viewport'
  import Icon, { type IconName } from './components/Icon.svelte'

  import ShapeProperties from './features/shapes/ShapeProperties.svelte'
  import { createShape, shapeNames, type Shape, type ShapeKind } from './engine/shapes'
  import { createConnector, withoutShape, type Connector, type Port, type Route } from './engine/connectors'

  const toolNames = Object.keys(shapeNames) as ShapeKind[]
  let shapes = $state<Shape[]>([])
  let selectedId = $state<string | null>(null)
  const selected = $derived(shapes.find(shape => shape.id === selectedId))
  let connectors = $state<Connector[]>([])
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

  function select(id: string | null) {
    selectedId = id
    source = null
  }

  function choosePort(port: Port) {
    if (source) {
      const line = createConnector(source, port, route)
      if (line) {
        connectors.push(line)
        select(line.id)
        tool = 'Select'
        return
      }
    }
    source = port
  }

  function deleteElement() {
    if (selected) {
      connectors = withoutShape(connectors, selected.id)
      shapes = shapes.filter(shape => shape.id !== selectedId)
    } else if (selectedLine) {
      connectors = connectors.filter(line => line.id !== selectedId)
    }
    select(null)
  }

  function addShape(kind: ShapeKind) {
    const shape = createShape(kind, canvas.insertionPoint())
    shapes.push(shape)
    select(shape.id)
    tool = 'Select'
  }

  function update(shape: Shape) {
    const index = shapes.findIndex(item => item.id === shape.id)
    if (index >= 0) shapes[index] = shape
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
      {#each ['File', 'Edit'] as label}
        <button disabled>{label}</button>
      {/each}
      <button class="cursor-pointer" popovertarget="view-menu">View</button>
      <div id="view-menu" popover="auto" class="absolute top-12 left-[min(16rem,100vw-14rem)] m-0 rounded-lg border bg-white p-1 shadow-lg">
        {@render controls()}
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
    {#each ['undo', 'redo'] as action}
      <button disabled aria-label={action} class="p-2">
        <Icon name={action as IconName} />
      </button>
    {/each}
    {#each (['Select', 'Pan'] as const) as mode}
      <button aria-label={mode} title={mode} aria-pressed={tool === mode}
        class="cursor-pointer rounded-md p-2 hover:bg-slate-100 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-700"
        onclick={() => { tool = mode; source = null }}>
        <Icon name={mode === 'Pan' ? 'hand' : 'pointer'} />
      </button>
    {/each}
    {#if tool === 'Connector' || selectedLine}
      <select aria-label="Connector type" class="rounded-md border p-1.5" value={selectedLine?.route ?? route}
        onchange={event => {
          const value = event.currentTarget.value as Route
          if (selectedLine) selectedLine.route = value
          else route = value
        }}>
        <option value="straight">Straight</option>
        <option value="orthogonal">Orthogonal</option>
      </select>
    {/if}
    {#if selected || selectedLine}
      <button class="cursor-pointer rounded-md p-2 text-red-600 hover:bg-red-50"
        aria-label={selected ? 'Delete shape' : 'Delete connector'} title={selected ? 'Delete shape' : 'Delete connector'}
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
          select(null)
        }}><Icon name="connector" size={20} /></button>
    </aside>
    <div class="relative flex min-w-0 flex-1">
      <Canvas bind:this={canvas} bind:view {grid} {shapes} {selected} hand={tool === 'Pan'}
        {connectors} {selectedId} connecting={tool === 'Connector'} {source} {choosePort}
        {select} {update} {editText} />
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
      {:else}
        <section class="space-y-4 p-4">
          <h3 class="font-medium">Canvas</h3>
          <label class="flex items-center gap-2">
            <input type="checkbox" bind:checked={grid} class="accent-indigo-600" /> Show grid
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
