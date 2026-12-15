import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { fileMenu } from './fileMenu'
import { drag } from './drag'

const demos = [
  ['Software architecture', 10, 9],
  ['Purchase approval', 8, 6],
  ['Database relationships', 17, 3],
  ['Release pipeline', 32, 36],
] as const

test('all four examples open locally, fit the canvas and persist as separate tabs', async ({ page }, info) => {
  const external: string[] = []
  page.on('request', request => {
    if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== info.project.use.baseURL) {
      external.push(request.url())
    }
  })
  await page.goto('/')
  for (const [index, [name, count, links]] of demos.entries()) {
    if (index === 0) await page.getByRole('button', { name: 'Open Demo' }).click()
    else await fileMenu(page, 'Open Demo')
    await page.getByRole('dialog').getByText(name, { exact: true }).click()
    await expect(page.locator('[data-shape]')).toHaveCount(count)
    await expect(page.locator('[data-route]')).toHaveCount(links)
    await expect(page.getByRole('status')).toHaveText('Saved locally')
    const outside = await page.getByRole('img', { name: 'Diagram canvas' }).evaluate(canvas => {
      const bounds = canvas.getBoundingClientRect()
      return [...canvas.querySelectorAll('[data-shape]')].filter(shape => {
        const box = shape.getBoundingClientRect()
        return box.left < bounds.left || box.top < bounds.top ||
          box.right > bounds.right || box.bottom > bounds.bottom - 60
      }).map(shape => shape.textContent)
    })
    expect(outside).toEqual([])
  }
  await page.reload()
  await expect(page.locator('[data-shape]')).toHaveCount(32)
  const tabs = page.getByRole('navigation', { name: 'Document tabs' })
  for (const [name, count] of demos) {
    await tabs.getByRole('button', { name, exact: true }).click()
    await expect(page.locator('[data-shape]')).toHaveCount(count)
  }
  expect(external).toEqual([])
})

test('the large demo exports every shape and connector after a reload', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Open Demo' }).click()
  await page.getByRole('dialog').getByText('Release pipeline').click()
  await expect(page.locator('[data-shape]')).toHaveCount(32)
  await expect(page.getByRole('status')).toHaveText('Saved locally')
  await page.reload()
  await expect(page.locator('[data-route]')).toHaveCount(36)
  await page.keyboard.press('Control+a')
  await fileMenu(page, 'Export SVG')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download' }).click()
  const xml = await readFile(await (await download).path(), 'utf8')
  const counts = await page.evaluate(source => {
    const svg = new DOMParser().parseFromString(source, 'image/svg+xml')
    return {
      shapes: svg.querySelectorAll('rect, ellipse').length,
      lines: svg.querySelectorAll('polyline').length,
      selection: svg.querySelectorAll('[aria-pressed], [data-corner]').length,
    }
  }, xml)
  expect(counts).toEqual({ shapes: 32, lines: 36, selection: 0 })
})

test('edit, export and reopen a demo offline without replacing the original', async ({ page, context }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Open Demo' }).click()
  await context.setOffline(true)
  await page.getByRole('dialog').getByText('Software architecture').click()
  const client = page.getByRole('button', { name: 'Web client' })
  await drag(page, client, 0, 25)
  await page.getByRole('textbox', { name: 'Text' }).fill('Storefront')
  await expect(page.getByRole('status')).toHaveText('Saved locally')
  const download = page.waitForEvent('download')
  await fileMenu(page, 'Export JSON')
  const file = await download
  const buffer = await readFile(await file.path())
  const chooser = page.waitForEvent('filechooser')
  await fileMenu(page, 'Import JSON')
  await (await chooser).setFiles({ name: file.suggestedFilename(), mimeType: 'application/json', buffer })
  await expect(page.getByRole('navigation', { name: 'Document tabs' }).locator('[aria-current]')).toHaveText('Software architecture (2)')
  await expect(page.getByRole('button', { name: 'Storefront' })).toBeVisible()
  await page.getByRole('button', { name: 'Storefront' }).click()
  await page.keyboard.press('Delete')
  await expect(page.locator('[data-route]')).toHaveCount(8)
  await page.getByRole('navigation', { name: 'Document tabs' }).getByText('Software architecture', { exact: true }).click()
  await expect(page.locator('[data-route]')).toHaveCount(9)
  await expect(page.getByRole('button', { name: 'Storefront' })).toBeVisible()
})
