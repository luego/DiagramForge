<script lang="ts">
  import type { WorkspaceSession } from './session.svelte'
  import Icon from '../../components/Icon.svelte'

  let { session }: { session: WorkspaceSession } = $props()
</script>

<aside aria-label="Diagram manager" class="flex h-12 w-full shrink-0 items-center overflow-auto border-b sm:block sm:h-auto sm:w-48 sm:border-r sm:border-b-0 lg:w-56">
  <h2><Icon name="folder" /> Diagrams</h2>
  {#if session.workspace.documents.length}
    <div class="flex gap-1 p-2 sm:flex-col">
      {#each session.workspace.documents as doc (doc.id)}
        <button class="flex w-full cursor-pointer items-center gap-2 rounded-md p-2 text-left hover:bg-slate-100 aria-[current=page]:bg-indigo-50 aria-[current=page]:text-indigo-700"
          title={doc.name} aria-current={session.workspace.activeId === doc.id ? 'page' : undefined}
          onclick={() => session.open(doc.id)}>
          <Icon name="diagram" size={16} /><span class="truncate">{doc.name}</span>
        </button>
      {/each}
    </div>
  {:else if session.status !== 'loading'}
    <p>No diagrams yet</p>
  {/if}
</aside>
