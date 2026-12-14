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

## Shape editing

App.svelte reads shapes and selected IDs from the current history entry. Each shape
is a plain serializable value with a world-space bounding box, text and
style. The operations in src/engine/shapes.ts return new values. Resizing
keeps the opposite corner fixed and enforces a 20-unit minimum per axis.

Canvas.svelte captures the pointer and converts movement from CSS pixels
to world units using the current zoom. Every move uses the shape at the
start of the gesture to avoid accumulating rounding errors. ShapeGraphic
renders SVG content separately from the selection handles. ShapeProperties
updates the same model through the inspector.

## Connectors

Each connector stores an ID, a route type and two endpoints. An endpoint
references a shape ID and a side. The functions in src/engine/connectors.ts
derive world coordinates from the current shape bounds. Orthogonal routes
use simple axis-aligned bends without obstacle detection.

ConnectorLayer renders arrows behind the shapes and adds a transparent
stroke for pointer selection. Ports draws the four side midpoints above
the shapes while the Connector tool is active. Removing a shape filters
both incoming and outgoing references from the connector list.

## Editing and history

The functions in src/engine/editing.ts return new content values with
shapes, connectors and selected IDs. Duplicating a selection builds a map
from original IDs to copy IDs before remapping connector endpoints.
Dragging applies the same world-space delta to all selected shapes.
Snapping rounds the dragged anchor or moving corner to the grid.

Each history in src/engine/history.ts has past, current and future content.
Unchanged objects are shared between entries. A gesture or input session
uses one symbol to combine live changes into a single undo step. A new
edit invalidates redo. Selection changes alone do not add history entries.
Clear replaces only the active content after confirmation. Viewport and
canvas settings live outside the history.

## Testing

Vitest checks shape and connector operations, coordinate conversions and server rendering. Playwright starts
a separate Vite server and checks browser behavior and console errors.

## Planned boundaries

Add modules when their milestone begins. Keep coordinate math, diagram
operations and editing history in framework-independent TypeScript. The
workspace will manage document identity and open tabs. Each document will
own its diagram data, viewport and session history. IndexedDB and file
conversion will sit outside the editing logic.
