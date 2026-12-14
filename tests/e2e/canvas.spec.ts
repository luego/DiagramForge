import { expect, test, type Page } from '@playwright/test'

async function openCanvas(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create Diagram' }).click()
  const canvas = page.getByRole('img', { name: 'Diagram canvas' })
  await expect(canvas).toBeVisible()
  const bounds = await canvas.evaluate(element => element.getBoundingClientRect().toJSON())
  return { canvas, bounds, world: canvas.locator('g') }
}

test('pan follows the pointer beyond the edge and reset preserves grid visibility', async ({ page }) => {
  const { canvas, bounds, world } = await openCanvas(page)
  await page.mouse.move(bounds.x + 100, bounds.y + 100)
  await page.mouse.down()
  await page.mouse.move(bounds.x - 30, bounds.y + 150, { steps: 4 })
  await page.mouse.up()
  await expect(world).toHaveAttribute('transform', 'translate(-130 50) scale(1)')
  await expect(canvas.locator('pattern')).toHaveAttribute('x', '-12')
  await page.getByRole('button', { name: 'Toggle grid' }).click()
  await expect(canvas.locator('pattern')).toHaveCount(0)
  await page.getByRole('button', { name: 'Reset view' }).click()
  await expect(world).toHaveAttribute('transform', 'translate(0 0) scale(1)')
  await expect(page.getByLabel('Show grid')).not.toBeChecked()
  await page.getByLabel('Show grid').check()
  await expect(canvas.locator('pattern')).toHaveCount(1)
})

test('wheel zoom keeps the world point under the cursor after a layout change', async ({ page }) => {
  const { canvas, world } = await openCanvas(page)
  await page.getByRole('button', { name: 'Diagram manager' }).click()
  const bounds = await canvas.evaluate(element => element.getBoundingClientRect().toJSON())
  await page.mouse.move(bounds.x + 167, bounds.y + 123)
  await page.mouse.wheel(0, -120)
  await expect(canvas.locator('pattern')).not.toHaveAttribute('width', '20')
  const point = await world.evaluate(element => {
    const matrix = (element as SVGGraphicsElement).getCTM()!
    return new DOMPoint(167, 123).matrixTransform(matrix.inverse()).toJSON()
  })
  expect(point.x).toBeCloseTo(167)
  expect(point.y).toBeCloseTo(123)
})

test('zoom controls anchor at the canvas center and the View menu shares state', async ({ page }) => {
  const { bounds, world } = await openCanvas(page)
  await page.getByRole('button', { name: 'Zoom in' }).click()
  await expect(world).toHaveAttribute('transform',
    `translate(${-bounds.width / 8} ${-bounds.height / 8}) scale(1.25)`)
  await page.getByRole('button', { name: 'View', exact: true }).click()
  const menu = page.locator('#view-menu')
  await expect(menu).toContainText('125%')
  await menu.getByRole('button', { name: 'Zoom out' }).click()
  await expect(world).toHaveAttribute('transform', 'translate(0 0) scale(1)')
})
