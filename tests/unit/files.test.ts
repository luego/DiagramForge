import { expect, test } from 'vitest'
import { createShape } from '../../src/engine/shapes'
import { createConnector } from '../../src/engine/connectors'
import { parseDiagram, serializeDiagram } from '../../src/features/files/diagramJson'
import { filename } from '../../src/features/files/download'
import { addDiagram, emptyWorkspace, insertDiagram, toStored } from '../../src/features/workspace/workspace'

const workspace = addDiagram(emptyWorkspace())
const a = createShape('rounded', { x: -450, y: 60 })
const b = createShape('text', { x: 700, y: 500 })
const line = createConnector({ shapeId: a.id, side: 'right' }, { shapeId: b.id, side: 'top' }, 'orthogonal')!
const data = {
  ...toStored(workspace.documents[0]), shapes: [a, b], connectors: [line],
  grid: false, snap: true, view: { x: -124, y: 571, zoom: 1.25 },
}

test('JSON round trip preserves all stored properties and import creates a new document', () => {
  const restored = parseDiagram(serializeDiagram(data))
  expect(restored).toEqual(data)
  const next = insertDiagram(workspace, restored)
  expect(next.documents[0]).toBe(workspace.documents[0])
  expect(next.activeId).not.toBe(data.id)
  expect(toStored(next.documents[1])).toEqual({ ...data, id: next.activeId, name: 'Untitled (2)' })
})

test.each([
  ['schema version', { schemaVersion: 2 }],
  ['diagram name', { name: '' }],
  ['shape type', { shapes: [{ ...a, kind: 'constructor' }] }],
  ['shape width', { shapes: [{ ...a, width: -1 }] }],
  ['colors', { shapes: [{ ...a, fill: 'url(https://invalid.example)' }] }],
  ['zoom level', { view: { ...data.view, zoom: 0 } }],
  ['Duplicate element IDs', { connectors: [{ ...line, id: a.id }] }],
  ['unknown shape or port', { shapes: [a] }],
  ['unknown shape or port', { connectors: [{ ...line, to: { ...line.to, side: 'middle' } }] }],
  ['different shapes', { connectors: [{ ...line, to: line.from }] }],
  ['connector route', { connectors: [{ ...line, route: 'curve' }] }],
  ['canvas settings', { snap: 'yes' }],
] as const)('rejects invalid %s', (message, changes) => {
  expect(() => parseDiagram(JSON.stringify({ ...data, ...changes }))).toThrow(message)
})

test('malformed JSON has a readable error', () => {
  expect(() => parseDiagram('{')).toThrow('Invalid JSON')
})

test('filenames preserve readable Unicode and avoid reserved characters and device names', () => {
  expect(filename('  Diseño: A/B?  ', 'SVG')).toBe('Diseño- A-B-.svg')
  expect(filename('NUL', 'JSON')).toBe('_NUL.json')
  expect(filename('...', 'PNG')).toBe('Diagram.png')
})
