import { render } from 'svelte/server'
import { expect, test } from 'vitest'
import App from '../../src/App.svelte'

test('the initial shell waits for browser storage before allowing edits', () => {
  const { body } = render(App)
  expect(body).toContain('Loading workspace')
  expect(body).toContain('Document tabs')
  expect(body).not.toContain('Diagram canvas')
})
