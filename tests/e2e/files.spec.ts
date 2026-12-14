import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { createShape } from '../../src/engine/shapes'
import { createConnector } from '../../src/engine/connectors'
import { addDiagram, emptyWorkspace, toStored } from '../../src/features/workspace/workspace'
import { fileMenu } from './fileMenu'

function example() {
  const left = createShape('rectangle', { x: -600, y: 50 })
  const right = createShape('ellipse', { x: 1200, y: 250 })
  left.text = 'Input <A> & B'
  const link = createConnector({ shapeId: left.id, side: 'right' }, { shapeId: right.id, side: 'left' }, 'orthogonal')!
  return {
    ...toStored(addDiagram(emptyWorkspace()).documents[0]), name: 'Order flow',
    shapes: [left, right], connectors: [link], view: { x: 20, y: 30, zoom: 2 },
    grid: true, snap: true,
  }
}

async function load(page: Page, json: string, empty = false) {
  const chooser = page.waitForEvent('filechooser')
  if (empty) await page.getByRole('button', { name: 'Import JSON' }).click()
  else await fileMenu(page, 'Import JSON')
  await (await chooser).setFiles({ name: 'input.json', mimeType: 'application/json', buffer: Buffer.from(json) })
}

async function save(page: Page, format: string) {
  const pending = page.waitForEvent('download')
  if (format === 'json') await fileMenu(page, 'Export JSON')
  else await page.getByRole('button', { name: 'Download' }).click()
  const download = await pending
  expect(download.suggestedFilename()).toBe('Order flow.' + format)
  return readFile(await download.path())
}

test('JSON download and reimport preserve the original and persist an independent tab', async ({ page }) => {
  await page.goto('/')
  const input = example()
  await load(page, JSON.stringify(input), true)
  await expect(page.locator('[data-route]')).toHaveCount(1)
  const first = await save(page, 'json')
  const output = JSON.parse(first.toString())
  expect(output.id).not.toBe(input.id)
  expect(output).toEqual({ ...input, id: output.id })
  await load(page, first.toString())
  const tabs = page.getByRole('navigation', { name: 'Document tabs' })
  await expect(tabs.locator('[aria-current]')).toHaveText('Order flow (2)')
  await page.keyboard.press('Control+a')
  await page.keyboard.press('Delete')
  await expect(page.locator('[data-shape]')).toHaveCount(0)
  await expect(page.getByRole('status')).toHaveText('Saved locally')
  await page.reload()
  await tabs.getByRole('button', { name: 'Order flow', exact: true }).click()
  expect(await save(page, 'json')).toEqual(first)
})

test('invalid files show an error and leave the active diagram untouched', async ({ page }) => {
  await page.goto('/')
  await load(page, JSON.stringify(example()), true)
  await expect(page.locator('[data-route]')).toHaveCount(1)
  for (const input of ['{', '{"schemaVersion":404}']) {
    await load(page, input)
    await expect(page.getByRole('alert')).toContainText(/JSON|schema version/)
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  }
  await expect(page.locator('[data-route]')).toHaveCount(1)
  await expect(page.getByRole('complementary', { name: 'Diagram manager' }).getByRole('button')).toHaveCount(1)
})

test('a solid SVG measures a long label without including its editor hit area', async ({ page }) => {
  await page.goto('/')
  const label = createShape('text', { x: -900, y: -500 })
  label.text = 'A long label that extends beyond the original box'
  await load(page, JSON.stringify({ ...example(), shapes: [label], connectors: [] }), true)
  await expect(page.locator('[data-shape="text"]')).toBeVisible()
  await fileMenu(page, 'Export SVG')
  await page.getByLabel('Padding (px)').fill('0')
  await page.getByLabel('Transparent background').uncheck()
  await page.getByLabel('Background color').fill('#ffeecc')
  const svg = (await save(page, 'svg')).toString()
  const result = await page.evaluate(xml => {
    const doc = new DOMParser().parseFromString(xml, 'image/svg+xml')
    return {
      width: Number(doc.documentElement.getAttribute('width')),
      rectangles: [...doc.querySelectorAll('rect')].map(node => node.getAttribute('fill')),
      label: doc.querySelector('text')?.textContent,
    }
  }, svg)
  expect(result.label).toBe(label.text)
  expect(result.width).toBeGreaterThan(label.width)
  expect(result.rectangles).toEqual(['#ffeecc'])
})

test('SVG and PNG include offscreen content and exclude editor UI without changing state', async ({ page }) => {
  await page.goto('/')
  await load(page, JSON.stringify(example()), true)
  await expect(page.locator('[data-route]')).toHaveCount(1)
  await page.keyboard.press('Control+a')
  const before = await save(page, 'json')
  await fileMenu(page, 'Export SVG')
  await page.getByLabel('Padding (px)').fill('12')
  const svg = (await save(page, 'svg')).toString()
  const details = await page.evaluate(async xml => {
    const doc = new DOMParser().parseFromString(xml, 'image/svg+xml')
    const image = new Image()
    image.src = 'data:image/svg+xml,' + encodeURIComponent(xml)
    await image.decode()
    return {
      width: image.naturalWidth, height: image.naturalHeight,
      labels: doc.querySelector('text')?.textContent,
      shapes: doc.querySelectorAll('rect, ellipse').length,
      lines: doc.querySelectorAll('polyline[marker-end]').length,
      overlays: doc.querySelectorAll('pattern, [data-corner], [role], button, circle, [aria-pressed], parsererror').length,
    }
  }, svg)
  expect(details).toMatchObject({ labels: 'Input <A> & B', shapes: 2, lines: 1, overlays: 0 })
  expect(details.width).toBeGreaterThan(1944)
  expect(details.height).toBeGreaterThan(280)
  await page.getByRole('button', { name: 'Export', exact: true }).click()
  await page.getByLabel('Format').selectOption('PNG')
  const transparent = await save(page, 'png')
  await fileMenu(page, 'Export PNG')
  await page.getByLabel('Transparent background').uncheck()
  await page.getByLabel('Background color').fill('#123456')
  await page.getByLabel('Padding (px)').fill('32')
  const solid = await save(page, 'png')

  async function pixels(buffer: Buffer) {
    expect([...buffer.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10])
    return page.evaluate(async base64 => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + base64
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const context = canvas.getContext('2d')!
      context.drawImage(image, 0, 0)
      const pixel = (x: number, y: number) => [...context.getImageData(x, y, 1, 1).data]
      return {
        width: image.width, height: image.height, corner: pixel(0, 0),
        left: pixel(80, 60), right: pixel(image.width - 80, image.height - 60),
      }
    }, buffer.toString('base64'))
  }
  const png = await pixels(transparent)
  expect(png.width).toBe(details.width)
  expect(png.height).toBe(details.height)
  expect(png.corner[3]).toBe(0)
  expect(png.left[3]).toBe(255)
  expect(png.right[3]).toBe(255)
  const background = await pixels(solid)
  expect(background.corner).toEqual([18, 52, 86, 255])
  expect(background.width).toBe(png.width + 40)
  expect(await save(page, 'json')).toEqual(before)
  await expect(page.locator('[data-shape][aria-pressed=true]')).toHaveCount(2)
})
