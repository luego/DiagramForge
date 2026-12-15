<script lang="ts">
  import { examples, type Example } from './diagrams'
  import Icon from '../../components/Icon.svelte'

  let { choose }: { choose: (example: Example) => void } = $props()
  let dialog: HTMLDialogElement

  export function open() {
    dialog.showModal()
  }
</script>

<dialog bind:this={dialog} aria-labelledby="demo-title"
  class="m-auto w-[28rem] max-w-[92vw] rounded-xl border p-5 shadow-xl backdrop:bg-slate-900/30">
  <div class="flex items-center justify-between">
    <h2 id="demo-title" class="text-base font-semibold">Open Demo</h2>
    <button class="cursor-pointer rounded p-1 hover:bg-slate-100" aria-label="Close demos"
      onclick={() => dialog.close()}><Icon name="close" /></button>
  </div>
  <p class="mt-1 text-sm text-slate-600">Each example opens as a new editable diagram.</p>
  <div class="mt-4 grid gap-2">
    {#each examples as example}
      <button class="flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-left hover:border-indigo-300 hover:bg-indigo-50"
        onclick={() => { dialog.close(); choose(example) }}>
        <span class="rounded-md bg-indigo-50 p-2 text-indigo-700"><Icon name="diagram" size={20} /></span>
        <span>
          <span class="block font-medium">{example.name}</span>
          <span class="text-xs text-slate-600">{example.description}</span>
        </span>
      </button>
    {/each}
  </div>
</dialog>
