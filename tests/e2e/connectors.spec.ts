import { expect, test, type Page } from '@playwright/test'
import { drag } from './drag'


async function connect(page: Page, from: string, to: string, route = 'straight') {
  await page.getByRole('button', { name: 'Connector', exact: true }).click()
  await page.getByLabel('Connector type').selectOption(route)
  await page.getByRole('button', { name: from }).click()
  await page.getByRole('button', { name: to }).click()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create Diagram' }).click()
  await page.getByRole('button', { name: 'Rectangle', exact: true }).click()
  await drag(page, page.locator('[data-shape="rectangle"]'), -190, 0)
  await page.getByRole('button', { name: 'Ellipse' }).click()
  await drag(page, page.locator('[data-shape="ellipse"]'), 90, 0)
})

test('a straight arrow tracks both ends, can be reselected, rerouted and removed', async ({ page }) => {
  await connect(page, 'Rectangle 1 right port', 'Ellipse 2 left port')
  const line = page.locator('[data-route]')
  await expect(line).toHaveAttribute('data-route', 'straight')
  await expect(line).toHaveAttribute('marker-end', 'url(#arrow-selected)')
  const points = () => line.evaluate(element => Array.from((element as SVGPolylineElement).points, p => [p.x, p.y]))
  const [[x1, y1], [x2, y2]] = await points()
  await drag(page, page.locator('[data-shape="rectangle"]'), -20, 40)
  await page.locator('[data-shape="ellipse"]').click()
  await drag(page, page.locator('[data-corner="nw"]'), -20, -20)
  expect(await points()).toEqual([[x1 - 20, y1 + 40], [x2 - 20, y2 - 10]])
  await page.getByRole('button', { name: 'straight connector' }).click()
  await page.getByLabel('Connector type').selectOption('orthogonal')
  await expect(line).toHaveAttribute('data-route', 'orthogonal')
  await page.getByRole('button', { name: 'Delete connector' }).click()
  await expect(line).toHaveCount(0)
  await expect(page.locator('[data-shape]')).toHaveCount(2)
})

test('deleting a connected shape preserves unrelated orthogonal arrows', async ({ page }) => {
  await connect(page, 'Rectangle 1 right port', 'Ellipse 2 left port')
  await page.getByRole('button', { name: 'Diamond' }).click()
  await drag(page, page.locator('[data-shape="diamond"]'), 90, 150)
  await connect(page, 'Ellipse 2 bottom port', 'Diamond 3 top port', 'orthogonal')
  await page.locator('[data-shape="rectangle"]').click()
  await page.getByRole('button', { name: 'Delete shape' }).click()
  await expect(page.locator('[data-route="straight"]')).toHaveCount(0)
  await expect(page.locator('[data-route="orthogonal"]')).toHaveCount(1)
  await expect(page.locator('[data-shape]')).toHaveCount(2)
})
