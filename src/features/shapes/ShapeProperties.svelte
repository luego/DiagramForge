<script lang="ts">
  import { MIN_SIZE, shapeNames, type Shape } from '../../engine/shapes'

  let { shape, update }: { shape: Shape; update: (shape: Shape, group?: symbol) => void } = $props()
  let inputGroup = Symbol()
  let textInput: HTMLInputElement
  const labels = { x: 'X', y: 'Y', width: 'Width', height: 'Height', fill: 'Fill', stroke: 'Stroke' }

  export function editText() {
    textInput.focus()
    textInput.select()
  }

  function numberChange(input: HTMLInputElement, key: 'x' | 'y' | 'width' | 'height' | 'strokeWidth') {
    if (input.value === '' || !input.validity.valid) {
      input.value = String(shape[key])
      return
    }
    update({ ...shape, [key]: input.valueAsNumber })
  }
</script>

<section class="space-y-4 p-4">
  <h3 class="font-medium">{shapeNames[shape.kind]}</h3>
  <div class="grid grid-cols-2 gap-3">
    {#each (['x', 'y', 'width', 'height'] as const) as key}
      <label class="min-w-0">{labels[key]}
        <input type="number" step="any" min={key === 'width' || key === 'height' ? MIN_SIZE : undefined}
          value={Number(shape[key].toFixed(3))} onchange={event => numberChange(event.currentTarget, key)} />
      </label>
    {/each}
  </div>
  <label>Text
    <input bind:this={textInput} type="text" value={shape.text}
      onfocus={() => inputGroup = Symbol()}
      oninput={event => update({ ...shape, text: event.currentTarget.value }, inputGroup)} />
  </label>
  <div class="grid grid-cols-2 gap-3">
    {#each (['fill', 'stroke'] as const) as key}
      <label>{labels[key]}
        <input type="color" value={shape[key]}
          onfocus={() => inputGroup = Symbol()}
          oninput={event => update({ ...shape, [key]: event.currentTarget.value }, inputGroup)} />
      </label>
    {/each}
  </div>
  <label>Stroke width
    <input type="number" min="0" step="any" value={shape.strokeWidth}
      onchange={event => numberChange(event.currentTarget, 'strokeWidth')} />
  </label>
</section>

<style>
  label { display: block; color: #475569; font-size: 12px; }
  input {
    display: block;
    width: 100%;
    height: 32px;
    margin-top: 5px;
    padding: 0 8px;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    color: #0f172a;
    font-size: 13px;
  }
  input[type="color"] { cursor: pointer; padding: 0 4px; }
</style>
