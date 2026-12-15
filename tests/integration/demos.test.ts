import { expect, test } from 'vitest'
import { connectorPoints } from '../../src/engine/connectors'
import { emptyContent, selectAll, duplicateSelection } from '../../src/engine/editing'
import { record, redo, undo } from '../../src/engine/history'
import { worldToScreen } from '../../src/engine/viewport'
import { createDemo, demoView, examples } from '../../src/features/demos/diagrams'
import { parseDiagram, serializeDiagram } from '../../src/features/files/diagramJson'
import {
  activeDiagram, emptyWorkspace, insertDiagram, restore, toStored, updateActive,
} from '../../src/features/workspace/workspace'

test.each(examples)('$name fits the initial view and survives file and storage round trips', example => {
  const diagram = createDemo(example)
  const stored = toStored(restore(parseDiagram(serializeDiagram(diagram))))
  expect(stored).toEqual(diagram)
  expect(stored.connectors.length).toBeGreaterThan(0)
  const shapes = new Map(stored.shapes.map(shape => [shape.id, shape]))
  const view = demoView(stored.shapes, 744, 540)
  for (const line of stored.connectors) {
    const points = connectorPoints(line, shapes.get(line.from.shapeId)!, shapes.get(line.to.shapeId)!)
    for (const point of points) {
      const { x, y } = worldToScreen(view, point)
      expect(x).toBeGreaterThan(0)
      expect(x).toBeLessThan(744)
      expect(y).toBeGreaterThan(0)
      expect(y).toBeLessThan(540 - 64)
    }
  }
})

test('a large example can be duplicated, cleared and restored without affecting another instance', () => {
  const example = examples.find(item => item.name === 'Release pipeline')!
  const original = createDemo(example)
  expect(original.shapes.length).toBeGreaterThanOrEqual(30)
  const first = insertDiagram(emptyWorkspace(), original)
  const second = insertDiagram(first, createDemo(example))
  const { edits } = activeDiagram(second)!
  expect(edits.current.shapes[0].id).not.toBe(original.shapes[0].id)
  const doubled = record(edits, duplicateSelection(selectAll(edits.current)))
  expect(doubled.current.shapes).toHaveLength(2 * original.shapes.length)
  expect(doubled.current.connectors).toHaveLength(2 * original.connectors.length)
  const cleared = updateActive(second, { edits: record(doubled, emptyContent()) })
  const reverted = undo(activeDiagram(cleared)!.edits)
  expect(reverted.current).toEqual(doubled.current)
  expect(redo(reverted).current).toEqual(emptyContent())
  expect(cleared.documents[0]).toEqual(first.documents[0])
  expect(cleared.documents[0].edits.current.shapes).toHaveLength(original.shapes.length)
})
