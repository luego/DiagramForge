<script lang="ts">
  import { tick } from 'svelte'
  import type { WorkspaceSession } from '../workspace/session.svelte'
  import { toStored } from '../workspace/workspace'
  import { parseDiagram, serializeDiagram } from './diagramJson'
  import { renderPng, renderSvg } from './images'
  import { download, filename, formats, type Format } from './download'

  let { session }: { session: WorkspaceSession } = $props()
  let input: HTMLInputElement
  let dialog: HTMLDialogElement
  let errorDialog: HTMLDialogElement
  let error = $state('')
  let format = $state<Format>('SVG')
  let padding = $state<number | undefined>(24)
  let transparent = $state(true)
  let color = $state('#ffffff')
  let busy = $state(false)

  export function chooseFile() {
    input.click()
  }

  async function importFile() {
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    try {
      session.importDiagram(parseDiagram(await file.text()))
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Could not read the selected file.'
      errorDialog.showModal()
    }
  }

  export async function openExport(type?: Format) {
    if (!session.active) return
    format = type ?? format
    error = ''
    if (type === 'JSON') return exportFile()
    await tick()
    dialog.showModal()
  }

  async function exportFile() {
    if (!session.active || busy) return
    const data = toStored(session.active)
    const name = filename(data.name, format)
    busy = true
    error = ''
    try {
      if (format === 'JSON') {
        download(new Blob([serializeDiagram(data)], { type: 'application/json' }), name)
      } else {
        if (padding === undefined || padding < 0) throw new Error('Enter a non-negative padding value.')
        const image = renderSvg(data, { padding, background: transparent ? null : color })
        download(format === 'SVG' ? image.blob : await renderPng(image), name)
      }
      dialog.close()
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Could not export this diagram.'
      if (!dialog.open) errorDialog.showModal()
    } finally {
      busy = false
    }
  }
</script>

<input bind:this={input} type="file" accept=".json,application/json" hidden onchange={importFile} />

<dialog bind:this={errorDialog} aria-label="File error" class="m-auto max-w-sm rounded-xl p-5 shadow-xl backdrop:bg-slate-900/30">
  <p role="alert">{error}</p>
  <button class="mt-4 cursor-pointer rounded-md border px-4 py-2" onclick={() => errorDialog.close()}>Close</button>
</dialog>

<dialog bind:this={dialog} aria-labelledby="export-title"
  class="m-auto w-96 max-w-[90vw] rounded-xl border p-5 shadow-xl backdrop:bg-slate-900/30"
  oncancel={event => { if (busy) event.preventDefault() }}>
  <h2 id="export-title" class="text-base font-semibold">Export Diagram</h2>
  <p class="mt-1 truncate text-slate-600">{filename(session.active?.name ?? '', format)}</p>
  <form class="mt-5 space-y-4" onsubmit={event => { event.preventDefault(); void exportFile() }}>
    <label class="flex items-center justify-between">Format
      <select class="w-32 rounded-md border p-2" bind:value={format} disabled={busy}>
        {#each formats as option}<option>{option}</option>{/each}
      </select>
    </label>
    {#if format !== 'JSON'}
      <label class="flex items-center justify-between">Padding (px)
        <input class="w-32 rounded-md border p-2" type="number" min="0" required bind:value={padding} />
      </label>
      <label class="flex items-center gap-2">
        <input type="checkbox" class="accent-indigo-600" bind:checked={transparent} /> Transparent background
      </label>
      {#if !transparent}
        <label class="flex items-center justify-between">Background color
          <input type="color" class="h-8 w-32 cursor-pointer rounded border" bind:value={color} />
        </label>
      {/if}
    {/if}
    {#if error}<p role="alert" class="text-red-700">{error}</p>{/if}
    <div class="flex justify-end gap-2 border-t pt-4">
      <button type="button" class="cursor-pointer rounded-md border px-4 py-2" disabled={busy} onclick={() => dialog.close()}>Cancel</button>
      <button class="cursor-pointer rounded-md bg-indigo-600 px-4 py-2 text-white" disabled={busy}>
        {busy ? 'Exporting…' : 'Download'}
      </button>
    </div>
  </form>
</dialog>
