<script lang="ts">
  import { tick } from 'svelte'
  import type { WorkspaceSession } from './session.svelte'
  import Icon from '../../components/Icon.svelte'
  import { formats, type Format } from '../files/download'

  let { session, importFile, exportFile, openDemo }: {
    openDemo: () => void
    session: WorkspaceSession
    importFile: () => void
    exportFile: (format: Format) => void
  } = $props()
  let menu: HTMLDivElement
  let dialog: HTMLDialogElement
  let renaming = $state(false)
  let name = $state('')

  async function showDialog(rename: boolean) {
    renaming = rename
    name = session.active?.name ?? ''
    await tick()
    dialog.showModal()
    dialog.querySelector('input')?.select()
  }

  const actions = $derived([
    { label: 'New Diagram', run: () => session.create(), disabled: false },
    { label: 'Open Diagram', run: () => showDialog(false), disabled: !session.workspace.documents.length },
    { label: 'Open Demo', run: openDemo, disabled: false },
    { label: 'Rename Diagram', run: () => showDialog(true), disabled: !session.active },
    { label: 'Duplicate Diagram', run: () => session.duplicate(), disabled: !session.active },
    { label: 'Delete Diagram', run: () => session.remove(), disabled: !session.active },
    { label: 'Import JSON', run: importFile, disabled: false },
    ...formats.map(format => ({
      label: `Export ${format}`, run: () => exportFile(format), disabled: !session.active,
    })),
  ])
</script>

<button class="cursor-pointer" popovertarget="file-menu" disabled={session.status === 'loading'}>File</button>
<div id="file-menu" bind:this={menu} popover="auto"
  class="absolute top-12 left-[min(10rem,100vw-14rem)] m-0 w-52 rounded-lg border bg-white p-1 shadow-lg">
  {#each actions as action}
    <button class="block w-full cursor-pointer rounded px-3 py-2 text-left enabled:hover:bg-indigo-50 disabled:opacity-60"
      disabled={action.disabled} onclick={() => { menu.hidePopover(); action.run() }}>{action.label}</button>
  {/each}
</div>

<dialog bind:this={dialog} aria-labelledby="dialog-title"
  class="m-auto w-96 max-w-[90vw] rounded-xl border p-5 shadow-xl backdrop:bg-slate-900/30">
  <h2 id="dialog-title" class="mb-4 text-base font-semibold">{renaming ? 'Rename Diagram' : 'Open Diagram'}</h2>
  <form method="dialog" onsubmit={event => {
    if (renaming && event.submitter?.getAttribute('value') !== 'cancel') session.rename(name)
  }}>
    {#if renaming}
      <label class="block text-slate-600">Diagram name
        <input class="mt-1 block w-full rounded-md border p-2 text-slate-900" bind:value={name} required />
      </label>
    {:else}
      <div class="max-h-64 overflow-auto">
        {#each session.workspace.documents as doc (doc.id)}
          <button class="flex w-full cursor-pointer items-center gap-2 rounded p-2 hover:bg-indigo-50"
            onclick={() => session.open(doc.id)}>
            <Icon name="diagram" /><span class="truncate">{doc.name}</span>
          </button>
        {/each}
      </div>
    {/if}
    <div class="mt-5 flex justify-end gap-2">
      {#if renaming}
        <button disabled={!name.trim()} class="cursor-pointer rounded-md bg-indigo-600 px-4 py-2 text-white disabled:opacity-50">Rename</button>
      {/if}
      <button value="cancel" formnovalidate class="cursor-pointer rounded-md border px-4 py-2">Cancel</button>
    </div>
  </form>
</dialog>
