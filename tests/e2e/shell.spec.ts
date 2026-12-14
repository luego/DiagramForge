import { expect, test } from '@playwright/test'

test('the shell opens locally and toggles the diagram manager', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })

  await page.goto('/')
  await expect(page).toHaveTitle('DiagramForge')
  await page.getByRole('button', { name: 'Create Diagram' }).click()
  await expect(page.getByRole('img', { name: 'Diagram canvas' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'New diagram' })).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Export' })).toBeDisabled()

  const toggle = page.getByRole('button', { name: 'Diagram manager' })
  const manager = page.getByRole('complementary', { name: 'Diagram manager' })
  await expect(manager).toBeVisible()
  await toggle.click()
  await expect(manager).toBeHidden()
  await toggle.click()
  await expect(manager).toBeVisible()
  expect(errors).toEqual([])
})

test('blocked IndexedDB never reports that changes were saved', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', {
      get() { throw new DOMException('Storage blocked', 'SecurityError') },
    })
  })
  await page.goto('/')
  await expect(page.getByRole('status')).toContainText('Changes are not saved')
  await page.getByRole('button', { name: 'Create Diagram' }).click()
  await page.getByRole('button', { name: 'Diamond' }).click()
  await expect(page.locator('[data-shape]')).toHaveCount(1)
  await expect(page.getByRole('status')).toContainText('Changes are not saved')
})
