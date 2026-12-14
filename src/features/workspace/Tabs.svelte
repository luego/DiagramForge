<script lang="ts">
  import type { WorkspaceSession } from './session.svelte'
  import Icon from '../../components/Icon.svelte'

  let { session }: { session: WorkspaceSession } = $props()
  let tabs: HTMLElement
  const documents = $derived(new Map(session.workspace.documents.map(doc => [doc.id, doc])))

  $effect(() => {
    if (session.workspace.activeId) tabs.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  })
</script>

<nav bind:this={tabs} aria-label="Document tabs" class="flex h-11 shrink-0 items-stretch border-b bg-slate-50">
  <div class="flex min-w-0 overflow-x-auto">
    {#each session.workspace.tabs as id (id)}
      {@const doc = documents.get(id)}
      {#if doc}
        {@const active = session.workspace.activeId === id}
        <div class="flex shrink-0 items-center gap-1 border-r border-t-2 px-2 {active ? 'border-t-indigo-600 bg-white text-indigo-700' : 'border-t-transparent text-slate-600'}">
          <button class="max-w-44 cursor-pointer truncate px-2 py-1" title={doc.name}
            aria-current={active ? 'page' : undefined} onclick={() => session.open(id)}>{doc.name}</button>
          <button aria-label="Close {doc.name}" title="Close tab" class="cursor-pointer rounded p-1 hover:bg-slate-200"
            onclick={() => session.close(id)}><Icon name="close" size={14} /></button>
        </div>
      {/if}
    {/each}
  </div>
  <button disabled={session.status === 'loading'} aria-label="New diagram" title="New diagram"
    class="shrink-0 cursor-pointer px-3 hover:bg-indigo-50" onclick={() => session.create()}><Icon name="plus" /></button>
</nav>
