import { expect, test, type Locator, type Page } from '@playwright/test'

async function drag(page: Page, element: Locator, dx: number, dy: number) {
  const box = await element.boundingBox()
  if (!box) throw new Error('Expected a visible drag target')
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 5 })
  await page.mouse.up()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('creates each type and switches back to canvas settings on deselection', async ({ page }) => {
  for (const name of ['Rectangle', 'Rounded rectangle', 'Ellipse', 'Diamond', 'Text']) {
    await page.getByRole('complementary', { name: 'Shapes' }).getByRole('button', { name, exact: true }).click()
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
  }
  await expect(page.locator('[data-shape]')).toHaveCount(5)
  await expect(page.locator('[data-shape="rounded"] rect')).toHaveAttribute('rx', '14')
  await expect(page.locator('[data-shape] ellipse')).toHaveCount(1)
  await expect(page.locator('[data-shape] polygon')).toHaveCount(1)
  await expect(page.locator('[data-shape="text"] text')).toHaveText('Text')
  await page.getByRole('img', { name: 'Diagram canvas' }).click({ position: { x: 20, y: 20 } })
  await expect(page.getByLabel('Show grid')).toBeVisible()
  await expect(page.locator('[data-corner]')).toHaveCount(0)
})

test('moving and resizing use world units at 125% zoom and survive reset', async ({ page }) => {
  await page.getByRole('button', { name: 'Zoom in' }).click()
  await page.getByRole('button', { name: 'Ellipse' }).click()
  const x = page.getByLabel('X', { exact: true })
  const y = page.getByLabel('Y', { exact: true })
  const left = Number(await x.inputValue())
  const top = Number(await y.inputValue())
  await drag(page, page.locator('[data-shape="ellipse"]'), 50, -25)
  await expect(x).toHaveValue(String(left + 40))
  await expect(y).toHaveValue(String(top - 20))
  await drag(page, page.locator('[data-corner="se"]'), 50, 25)
  await page.getByRole('button', { name: 'Reset view' }).click()
  await expect(page.getByLabel('Width', { exact: true })).toHaveValue('184')
  await expect(page.getByLabel('Height')).toHaveValue('100')
  await expect(x).toHaveValue(String(left + 40))
  await expect(y).toHaveValue(String(top - 20))
})

test('edits a label and validates dimensions in the inspector', async ({ page }) => {
  await page.getByRole('button', { name: 'Text' }).click()
  await page.getByRole('textbox', { name: 'Text' }).fill('Review')
  const width = page.getByLabel('Width', { exact: true })
  await width.fill('180')
  await width.press('Tab')
  await expect(page.locator('[data-shape="text"] rect')).toHaveAttribute('width', '180')
  await width.fill('-5')
  await width.press('Tab')
  await expect(width).toHaveValue('180')
  await expect(page.locator('[data-shape="text"] text')).toHaveText('Review')
})

test('edits text and styling independently and reselects a moved shape', async ({ page }) => {
  await page.getByRole('button', { name: 'Rectangle', exact: true }).click()
  const rectangle = page.locator('[data-shape="rectangle"]')
  await drag(page, rectangle, -180, -80)
  await page.getByRole('button', { name: 'Diamond' }).click()
  await rectangle.dblclick()
  const text = page.getByRole('textbox', { name: 'Text' })
  await expect(text).toBeFocused()
  await text.fill('Gateway')
  await page.getByLabel('Fill', { exact: true }).fill('#aabbcc')
  await page.getByLabel('Stroke', { exact: true }).fill('#112233')
  await page.getByLabel('Stroke width').fill('4')
  await page.getByLabel('Stroke width').press('Tab')
  const graphic = rectangle.locator('g')
  await expect(graphic).toHaveAttribute('fill', '#aabbcc')
  await expect(graphic).toHaveAttribute('stroke', '#112233')
  await expect(graphic).toHaveAttribute('stroke-width', '4')
  await expect(rectangle.locator('text')).toHaveText('Gateway')
  await page.locator('[data-shape="diamond"]').click()
  await expect(text).toHaveValue('')
  await expect(page.getByLabel('Stroke width')).toHaveValue('2')
})
