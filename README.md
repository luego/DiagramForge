# DiagramForge

DiagramForge is an offline-first browser editor project for architecture diagrams,
flowcharts and process maps.

Create and connect shapes, manage independent diagrams in local storage,
and download editable JSON or SVG and PNG images. All editing runs locally.

## Try a demo

Choose **Open Demo** in the empty workspace or **File → Open Demo** while
editing. Each choice generates an editable document locally, fits it to
the canvas and saves it alongside your other diagrams.

| Example | What to explore |
| --- | --- |
| Software architecture | Trace a storefront request from a client through the gateway to the APIs and event queue. |
| Purchase approval | Follow the decision branches and revise a rejected request. |
| Database relationships | Follow foreign keys from order items to orders and products. |
| Release pipeline | Inspect 32 shapes and 36 connections across six delivery paths. |

Open the same example twice to try changes independently. Drag a node,
undo the move, then export the result using the File menu.

## Manage diagrams

- Choose **Create Diagram**, the **+** tab button or **File → New Diagram**.
- Use **File** to rename, duplicate or delete the active diagram. A copy
  starts with its own ID and empty history. Deletion requires confirmation.
- Switch using the document tabs or the diagram manager. Closing a tab
  keeps its diagram. Reopen it from the manager or **File → Open Diagram**.
- Wait for **Saved locally** before leaving. IndexedDB stores the diagrams,
  open tabs, active diagram, viewport and canvas settings in this browser.
  Undo and redo survive tab switches and reopening during the same session.
  Reloading starts fresh histories.

Use the same browser profile, host and port to return to the workspace.
Clearing site data removes the diagrams. If local storage is unavailable,
the app warns you and edits remain in memory only. Use one browser window
at a time because simultaneous sessions do not synchronize.

## Draw shapes

Choose a rectangle, rounded rectangle, ellipse, diamond or text label in
the left toolbox. The new shape appears near the center of the view.

- Drag a shape to move it. Drag a corner to resize it.
- Double-click a shape to edit its single-line text in Properties.
- Use Properties for exact coordinates, dimensions, fill, stroke and
  stroke width. On a text label these colors apply to the letters.
- Click the background to deselect. Choose Pan to move the view over
  shapes and Select to resume editing.

Drag the background with the left or
middle mouse button to pan. Scroll to zoom around the pointer. The buttons
below the canvas and in View zoom around the center from 10% to 800%.
Reset view returns to the origin at 100% and preserves grid visibility.
Toggle the dot grid from the controls or the Properties panel.

## Connect shapes

1. Place two shapes apart. Choose Connector in the left toolbox.
2. Choose Straight or Orthogonal in the top toolbar.
3. Click a port on the source shape and then a port on the destination.
   The arrow points to the second port and follows both shapes as they change.

Click a line to change its route or use the trash button to delete it.
Deleting a shape also removes its incoming and outgoing arrows. Orthogonal
lines use horizontal and vertical segments and may cross shapes.

## Edit the canvas

Shift-click or Ctrl-click shapes and arrows to toggle membership in the
selection. Drag a selected shape to move all selected shapes together.
Choose **View → Snap to Grid** to align new shapes, dragged positions and
resize handles to 20-unit intervals. Numeric inspector fields stay exact.

| Edit command | Shortcut |
| --- | --- |
| Undo | Ctrl+Z |
| Redo | Ctrl+Y or Ctrl+Shift+Z |
| Duplicate Selection | Ctrl+D |
| Delete Selection | Delete or Backspace |
| Select All | Ctrl+A |

Command can replace Ctrl. Input fields keep their native editing shortcuts.
Duplicated shapes move one grid step down and right. Connections between
copied shapes follow the copies. An arrow copied alone shares its original
ports and overlaps the original.

**Edit → Clear Canvas** asks for confirmation and removes all shapes and
arrows in one undoable step. Zoom, pan, grid visibility and snapping stay
unchanged. Other diagrams are unaffected.

## Import and export

- Choose **File → Export JSON** to save an editable copy of the active
  diagram, including its viewport and grid settings. Selection and undo
  history stay in the browser session.
- Choose **Import JSON** from File or the empty workspace. A valid
  DiagramForge version 1 file opens in a new tab with a fresh document ID.
  Existing diagrams remain untouched. Name collisions receive a suffix.
- Choose **Export** in the toolbar or **File → Export SVG** or **Export PNG**.
  Set the padding in pixels and leave the background transparent or choose
  a solid color. Both formats include the complete diagram, including
  offscreen content, without editor controls or grid dots.

Image exports default to 24 pixels of padding. PNG generation is limited
to 32,767 pixels per side and 64 million pixels total to bound memory use.
SVG is available for larger diagrams.

## Known limitations

- Offline editing requires the locally served app to be loaded. The browser
  must allow IndexedDB for changes to survive reloads.
- Undo history is session-only. Concurrent browser windows can overwrite
  each other's changes.
- Routing does not avoid obstacles. Labels are single-line. Table rows
  and decision labels in the demos are separate editable shapes.
- Editable imports accept DiagramForge JSON version 1. SVG and PNG are
  image exports only.

## Run locally

Use Node.js 24 and npm 12.1.0. From the repository root, run

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. The app uses system fonts and local assets.
Once dependencies are installed, the server can run without internet access.

## Verify

Install the Playwright browser once while online. On Linux, install any
required Chromium system libraries as well.

```sh
npm exec -- playwright install chromium --only-shell
```

| Command | Purpose |
| --- | --- |
| `npm run check` | Check Svelte and strict TypeScript |
| `npm test` | Run Vitest integration and unit tests |
| `npm run test:e2e` | Start Vite on port 4173 and test in headless Chromium |
| `npm run build` | Generate production files in `dist/` |
| `npm run preview` | Serve the production build locally |

Stop the preview server before running the browser tests. Both use port 4173.

See the [architecture](docs/architecture.md), [roadmap](docs/roadmap.md)
and [milestone checklist](TASKS.md).

## License

Free and open source under the [MIT License](LICENSE).
