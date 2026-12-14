# DiagramForge

DiagramForge is an offline-first browser editor project for architecture diagrams,
flowcharts and process maps.

**H1 delivers an interactive SVG canvas.** Drag the canvas with the left or
middle mouse button to pan. Scroll to zoom around the pointer. The buttons
below the canvas and in View zoom around the center from 10% to 800%.
Reset view returns to the origin at 100% and preserves grid visibility.
Toggle the dot grid from the controls or the Properties panel.

The viewport lasts until reload. Shape editing, document management,
saving and exporting are unavailable at this stage.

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
