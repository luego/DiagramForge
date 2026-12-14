import { expect, test } from 'vitest'
import { createShape } from '../../src/engine/shapes'
import { createConnector } from '../../src/engine/connectors'
import { emptyContent } from '../../src/engine/editing'
import { record, undo } from '../../src/engine/history'
import {
  activeDiagram, addDiagram, closeTab, deleteDiagram, emptyWorkspace, openDiagram,
  restore, toStored, updateActive,
} from '../../src/features/workspace/workspace'

function populatedWorkspace() {
  const workspace = addDiagram(emptyWorkspace())
  const doc = activeDiagram(workspace)!
  const a = createShape('rectangle', { x: 50, y: 120 })
  const b = createShape('ellipse', { x: 280, y: 120 })
  const line = createConnector({ shapeId: a.id, side: 'right' }, { shapeId: b.id, side: 'left' }, 'straight')!
  return updateActive(workspace, {
    name: 'Design', view: { x: -30, y: 45, zoom: 2 }, snap: true, grid: false,
    edits: record(doc.edits, { shapes: [a, b], connectors: [line], selection: [b.id] }, Symbol()),
  })
}

test('new diagrams have independent defaults and unique identifiers', () => {
  const first = populatedWorkspace()
  const second = addDiagram(first)
  expect(second.documents[0]).toBe(first.documents[0])
  const doc = activeDiagram(second)!
  expect(doc.id).not.toBe(first.activeId)
  expect(doc).toMatchObject({ grid: true, snap: false, schemaVersion: 1, view: { x: 0, y: 0, zoom: 1 } })
  expect(Date.parse(doc.createdAt)).toBeLessThanOrEqual(Date.parse(doc.updatedAt))
  expect(doc.edits.current).toEqual(emptyContent())
  expect(second.tabs).toEqual([first.activeId, doc.id])
})

test('copies own all nested data and start with a fresh history', () => {
  const first = populatedWorkspace()
  const original = activeDiagram(first)!
  const next = addDiagram(first, original)
  const copy = activeDiagram(next)!
  expect(copy.id).not.toBe(original.id)
  expect(copy.name).toBe('Design copy')
  expect(copy.view).toEqual(original.view)
  expect(copy.view).not.toBe(original.view)
  expect(copy.edits.current.shapes).toEqual(original.edits.current.shapes)
  expect(copy.edits.current.shapes[0]).not.toBe(original.edits.current.shapes[0])
  expect(copy.edits.current.connectors[0].from).not.toBe(original.edits.current.connectors[0].from)
  expect(copy.edits.past).toHaveLength(0)
  const cleared = updateActive(next, { edits: record(copy.edits, emptyContent()) })
  expect(cleared.documents[0]).toBe(original)
  expect(activeDiagram(cleared)!.edits.current.shapes).toHaveLength(0)
  expect(undo(activeDiagram(cleared)!.edits).current).toEqual(copy.edits.current)
})

test('closing, reopening and deleting tabs preserve the remaining document', () => {
  const first = populatedWorkspace()
  const id = first.activeId!
  const second = addDiagram(first)
  const closed = closeTab(second, id)
  expect(closed.activeId).toBe(second.activeId)
  expect(closed.documents).toHaveLength(2)
  const reopened = openDiagram(closed, id)
  expect(activeDiagram(reopened)).toBe(first.documents[0])
  expect(openDiagram(reopened, id).tabs).toHaveLength(2)
  const removed = deleteDiagram(closed, closed.activeId!)
  expect(removed).toEqual(first)
  expect(deleteDiagram(removed, id)).toEqual(emptyWorkspace())
})

test('stored data keeps content and settings but excludes selection and undo history', () => {
  const doc = activeDiagram(populatedWorkspace())!
  const data = structuredClone(toStored(doc))
  expect(data).not.toHaveProperty('edits')
  const loaded = restore(data)
  expect(toStored(loaded)).toEqual(data)
  expect(loaded.edits).toMatchObject({ past: [], future: [], current: { selection: [] } })
  expect(loaded.edits.current.connectors[0].to.shapeId).toBe(loaded.edits.current.shapes[1].id)
})
