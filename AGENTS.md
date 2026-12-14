# Working on DiagramForge

- Implement only the explicitly requested milestone. Stop after its commit.
- Use npm exclusively and commit package-lock.json with dependency changes.
- Keep code, documentation, comments and interface labels in English.
- Use strict TypeScript and small Svelte 5 components. Keep geometry, history
  and diagram operations independent of the UI and document management.
- Keep runtime assets local. Avoid external APIs and third-party diagram engines.
- Add relevant tests and run npm run check, npm test, npm run test:e2e and
  npm run build before committing. Update TASKS.md and affected documentation.
- Report the checks actually run and any known limitations.
