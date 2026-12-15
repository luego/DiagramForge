# Architecture

Vite serves index.html. The entry point in src/main.ts mounts App.svelte
and loads Tailwind CSS through the Vite plugin.

App.svelte owns the layout and binds the editor to the active diagram. The View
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

## Workspace and persistence

The workspace model in src/features/workspace/workspace.ts keeps the
document list separate from the ordered open tab IDs and active ID.
Each diagram has a UUID, name, schema version, creation and modification
timestamps, view, grid and snap settings, and its own editing history.
Closing a tab removes its ID from the tab list. Duplicating a document
clones its current data and creates a new history with no shared elements.
Shape and connector IDs are local to the document.

WorkspaceSession coordinates the File menu, tabs, manager and editor.
The canvas is keyed by document ID to isolate pointer gestures. Loading
finishes before document actions are enabled. Each persistent change
writes one workspace snapshot in an IndexedDB transaction. A revision
counter keeps older completions from marking newer edits as saved.
Only the current shapes and connectors are stored alongside the document
metadata. Selection and history stay in memory. Storage failures leave
the editor usable with a visible warning.

## Diagram files

The JSON format uses the same versioned data as a stored diagram.
The parser in src/features/files/diagramJson.ts reads known fields, checks
geometry, colors, metadata, unique element IDs and port references, and
rejects invalid input before inserting a document. The workspace assigns
a new document ID while retaining the imported element IDs and dates.

DiagramImage renders the shared ShapeGraphic and ConnectorLayer components
in a temporary SVG without interaction targets. Browser geometry bounds
include text and connector segments independently of the active viewport.
The exporter allows for stroke and arrow extents, adds the requested
padding and optional background, then serializes the SVG. PNG generation
decodes the same SVG into a local canvas and releases its object URL.

## Local examples

The factories in src/features/demos/diagrams.ts construct shapes and ports
using the same engine as the editor. Positions and relationships are
defined locally. Each opening generates fresh IDs, goes through the
workspace insertion path and starts with an empty history. Once the canvas
mounts, the initial view fits the shape bounds above the zoom controls.
Subsequent opens restore the saved viewport.

## Testing

Vitest checks editor and workspace operations, storage conversion and
server rendering. Playwright starts a separate Vite server and checks
browser behavior, IndexedDB restoration, isolation, actual file downloads,
decoded image pixels and console errors. Demo tests also cover local
generation, opening separate tabs, offline edits, reimport and complete
SVG output for the 32-shape example.
