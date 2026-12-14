import { expect, test } from '@playwright/test'

test('the shell opens locally and toggles the diagram manager', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })

  await page.goto('/')
  await expect(page).toHaveTitle('DiagramForge')
  await expect(page.getByRole('heading', { name: 'No diagram open' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'New diagram' })).toBeDisabled()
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
