import { expect, test } from 'vitest'
import { createConnector } from '../../src/engine/connectors'
import { createShape } from '../../src/engine/shapes'
import { deleteSelection, dragShapes, duplicateSelection, emptyContent, select, selectAll } from '../../src/engine/editing'
import { history, record, redo, undo } from '../../src/engine/history'

function diagram() {
  const a = createShape('rectangle', { x: -30, y: 10 })
  const b = createShape('diamond', { x: 200, y: 90 })
  const line = createConnector({ shapeId: a.id, side: 'right' }, { shapeId: b.id, side: 'left' }, 'orthogonal')!
  return { shapes: [a, b], connectors: [line], selection: [a.id, b.id] }
}

test('toggle and delete a mixed selection with incident connections', () => {
  const data = diagram()
  const line = data.connectors[0]
  const single = select(data, data.shapes[1].id, true)
  expect(single.selection).toEqual([data.shapes[0].id])
  const mixed = select(single, line.id, true)
  expect(deleteSelection(mixed)).toEqual({ shapes: [data.shapes[1]], connectors: [], selection: [] })
  expect(deleteSelection(selectAll(data))).toEqual(emptyContent())
})

test('duplicates internal edges only once and maps both ports to the copies', () => {
  const data = diagram()
  for (const selection of [data, selectAll(data)]) {
    const copy = duplicateSelection(selection)
    expect(copy.shapes).toHaveLength(4)
    expect(copy.connectors).toHaveLength(2)
    const [a, b] = copy.shapes.slice(2)
    const line = copy.connectors[1]
    expect(copy.selection).toEqual([a.id, b.id, line.id])
    expect(new Set(selectAll(copy).selection).size).toBe(6)
    expect(a.x).toBe(data.shapes[0].x + 20)
    expect(line.from.shapeId).toBe(a.id)
    expect(line.to.shapeId).toBe(b.id)
    expect(line.route).toBe('orthogonal')
  }
})

test('an explicitly copied connector keeps endpoints that were not copied', () => {
  const data = diagram()
  const line = data.connectors[0]
  const copy = duplicateSelection(select(data, line.id))
  expect(copy.connectors[1]).toEqual({ ...line, id: copy.selection[0] })
  expect(copy.selection[0]).not.toBe(line.id)
  expect(duplicateSelection(select(data, data.shapes[0].id)).connectors).toEqual([line])
})

test('snaps the anchor and moves the group by a common delta', () => {
  const { shapes, selection } = diagram()
  const [a, b] = shapes
  const moved = dragShapes(shapes, selection, a, { x: 16, y: 12 }, true)
  expect(moved[0]).toMatchObject({ x: -80, y: -20 })
  expect(moved[1].x - moved[0].x).toBe(b.x - a.x)
  expect(moved[1].y - moved[0].y).toBe(b.y - a.y)
  const [resized] = dragShapes(shapes, [a.id], a, { x: 17, y: 13 }, true, 'se')
  expect(resized.x + resized.width).toBe(60)
  expect(resized.y + resized.height).toBe(60)
})

test('clear and undo affect only the active content and preserve metadata and settings', () => {
  const first = { name: 'First', settings: { grid: false, snap: true }, edits: history(diagram()) }
  const other = { name: 'Second', settings: { grid: true, snap: false }, edits: history(diagram()) }
  const before = structuredClone(other)
  const cleared = { ...first, edits: record(first.edits, emptyContent()) }
  expect(cleared.name).toBe('First')
  expect(cleared.settings).toEqual(first.settings)
  expect(cleared.edits.current).toEqual(emptyContent())
  const restored = undo(cleared.edits)
  expect(restored.current).toEqual(first.edits.current)
  expect(redo(restored).current).toEqual(emptyContent())
  expect(other).toEqual(before)
})

test('one gesture undoes in one step and a new edit drops the redo branch', () => {
  const start = history(diagram())
  const group = Symbol()
  const step = record(start, duplicateSelection(start.current), group)
  const end = record(step, duplicateSelection(step.current), group)
  const reverted = undo(end)
  expect(reverted.current).toEqual(start.current)
  expect(redo(reverted).current).toEqual(end.current)
  const branch = record(reverted, emptyContent())
  expect(redo(branch).current).toEqual(emptyContent())
})
