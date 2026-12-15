# Milestone checklist

## H0 — Project initialization

- [x] Initialize Git and configure npm with a versioned lockfile.
- [x] Set up Svelte 5, strict TypeScript, Vite and Tailwind CSS.
- [x] Build the application shell and collapsible diagram manager.
- [x] Configure Vitest and Playwright with shell smoke tests.
- [x] Document setup, architecture, development workflow and roadmap.
- [x] Include the MIT license.
- [x] Verify installation, development startup, checks, tests and production build.

Verified with Node.js 24.19.0 and npm 12.1.0 on Windows. Chromium opened
the shell without console errors. Linux has not been tested.

## H1 — Interactive canvas

- [x] Render an unbounded SVG canvas with a toggleable grid.
- [x] Pan by dragging and zoom around the pointer with the mouse wheel.
- [x] Provide center-based zoom buttons and reset view.
- [x] Test screen and world coordinates, zoom limits and pointer interactions.
- [x] Verify types, production build, 11 Vitest tests and 4 Chromium tests on Windows.

## H2 — Shape editing

- [x] Create rectangles, rounded rectangles, ellipses, diamonds and text labels.
- [x] Select, move and resize individual shapes in world coordinates.
- [x] Edit text, position, size, fill, stroke and stroke width.
- [x] Test serialization, resize limits and editing at different zoom levels.
- [x] Verify types, production build, 21 Vitest tests and 8 Chromium tests on Windows.

## H3 — Connectors

- [x] Connect ports on distinct shapes with straight or orthogonal arrows.
- [x] Recompute endpoints after movement and resizing.
- [x] Select, reroute and delete individual connectors.
- [x] Remove incident connectors when deleting a shape.
- [x] Verify types, production build, 28 Vitest tests and 10 Chromium tests on Windows.

## H4 — Editing operations

- [x] Select multiple elements, select all and move selected shapes together.
- [x] Duplicate and delete selections with consistent connector references.
- [x] Add undo, redo, Edit menu commands and keyboard shortcuts.
- [x] Snap new shapes, dragged groups and resize handles to the grid.
- [x] Confirm Clear Canvas and support undo without changing canvas settings.
- [x] Test isolated histories in memory. Multi-document UI testing belongs to H5.
- [x] Verify types, production build, 34 Vitest tests and 15 Chromium tests on Windows.

## H5 — Multiple diagrams and local persistence

- [x] Create, open, rename, duplicate and confirm deletion of diagrams.
- [x] Switch tabs and reopen closed diagrams from the manager or File menu.
- [x] Isolate diagram data, settings, viewports and session histories.
- [x] Autosave to IndexedDB and restore the workspace, open tabs and active ID.
- [x] Show storage errors and verify the empty workspace after deleting the last diagram.
- [x] Verify types, production build, 38 Vitest tests and 19 Chromium tests on Windows.

## H6 — Import and export

- [x] Export versioned JSON and validate imports before creating independent diagrams.
- [x] Download standalone SVG and PNG images of the full diagram without editor overlays.
- [x] Support transparent or solid backgrounds, padding and document-based filenames.
- [x] Check JSON round trips, invalid documents, offscreen content and decoded image pixels.
- [x] Verify types, production build, 53 Vitest tests and 23 Chromium tests on Windows.

## H7 — Testing and demonstration

- [x] Generate editable architecture, purchase approval, database and release pipeline examples locally.
- [x] Open fresh copies from File or the empty workspace and fit them to the available canvas.
- [x] Verify demo geometry, serialization, storage conversion, independent history and persistence.
- [x] Test offline edits and reimport, plus SVG export of all 32 shapes and 36 connectors.
- [x] Review all four examples at 1280 × 720 and document usage and limitations.
- [x] Verify types, production build, 58 Vitest tests and 26 Chromium tests on Windows.

Linux compatibility remains unverified. No Linux distribution was available through WSL.
