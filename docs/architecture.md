# Architecture

Vite serves index.html. The entry point in src/main.ts mounts App.svelte
and loads Tailwind CSS through the Vite plugin.

App.svelte owns layout, grid visibility and the current viewport. The View
menu and floating toolbar share ViewControls.svelte. Canvas.svelte handles
pointer capture and wheel events, measures the SVG and renders its grid.

The pure functions in src/engine/viewport.ts use canvas-local CSS pixels.
Each axis follows `screen = world * zoom + offset`. Zoom first converts
the anchor to world coordinates and then adjusts the offset to keep that
point fixed. Panning adds screen deltas directly to the offset.
Reset replaces only the viewport. The grid repeats every 20 world units
and skips subdivisions at low zoom to keep dots legible.

Vitest checks coordinate conversions and renders the shell on the server. Playwright starts
a separate Vite server and checks browser behavior and console errors.

## Planned boundaries

Add modules when their milestone begins. Keep coordinate math, diagram
operations and editing history in framework-independent TypeScript. The
workspace will manage document identity and open tabs. Each document will
own its diagram data, viewport and session history. IndexedDB and file
conversion will sit outside the editing logic.
