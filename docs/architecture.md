# Architecture

Vite serves index.html. The entry point in src/main.ts mounts App.svelte
and loads Tailwind CSS through the Vite plugin.

App.svelte owns the layout and a single local visibility flag for the diagram
manager. EmptyWorkspace.svelte renders the preview message and an illustrative
SVG. Icon.svelte shares local vector icons across controls. The preview has
no diagram data, persistence or network services.

Vitest renders the shell through Svelte's server renderer. Playwright starts
a separate Vite server and checks browser behavior and console errors.

## Planned boundaries

Add modules when their milestone begins. Keep coordinate math, diagram
operations and editing history in framework-independent TypeScript. The
workspace will manage document identity and open tabs. Each document will
own its diagram data, viewport and session history. IndexedDB and file
conversion will sit outside the editing logic.
