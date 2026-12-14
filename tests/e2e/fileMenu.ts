import type { Page } from '@playwright/test'

export async function fileMenu(page: Page, name: string) {
  await page.getByRole('button', { name: 'File', exact: true }).click()
  await page.locator('#file-menu').getByRole('button', { name, exact: true }).click()
}
