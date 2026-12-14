import { render } from 'svelte/server'
import { expect, test } from 'vitest'
import App from '../../src/App.svelte'

test('the initial shell renders an empty workspace without browser services', () => {
  const { body } = render(App)
  expect(body).toContain('No diagram open')
  expect(body).toContain('No saved diagrams')
  expect(body).toContain('0 diagrams')
})
