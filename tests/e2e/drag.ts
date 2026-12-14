import type { Locator, Page } from '@playwright/test'

export async function drag(page: Page, element: Locator, dx: number, dy: number) {
  const box = await element.boundingBox()
  if (!box) throw new Error('Expected a visible drag target')
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 5 })
  await page.mouse.up()
}
