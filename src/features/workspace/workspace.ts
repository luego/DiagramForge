import { history, type History } from '../../engine/history'
import { initialViewport, type Viewport } from '../../engine/viewport'
import type { Shape } from '../../engine/shapes'
import type { Connector } from '../../engine/connectors'

export const SCHEMA_VERSION = 1

interface Metadata {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  schemaVersion: number
  view: Viewport
  grid: boolean
  snap: boolean
}

export interface Diagram extends Metadata {
  edits: History
}

export interface StoredDiagram extends Metadata {
  shapes: Shape[]
  connectors: Connector[]
}

export interface Workspace {
  documents: Diagram[]
  tabs: string[]
  activeId: string | null
}

export function emptyWorkspace(): Workspace {
  return { documents: [], tabs: [], activeId: null }
}

export function toStored({ edits, ...metadata }: Diagram): StoredDiagram {
  const { shapes, connectors } = edits.current
  return { ...metadata, shapes, connectors }
}

export function restore({ shapes, connectors, ...metadata }: StoredDiagram): Diagram {
  return { ...metadata, edits: history({ shapes, connectors, selection: [] }) }
}

export function activeDiagram(workspace: Workspace) {
  return workspace.documents.find(doc => doc.id === workspace.activeId)
}

export function openDiagram(workspace: Workspace, id: string): Workspace {
  if (!workspace.documents.some(doc => doc.id === id)) return workspace
  const tabs = workspace.tabs.includes(id) ? workspace.tabs : [...workspace.tabs, id]
  return { ...workspace, tabs, activeId: id }
}

function uniqueName(workspace: Workspace, base: string): string {
  const names = new Set(workspace.documents.map(doc => doc.name))
  let name = base
  let number = 2
  while (names.has(name)) name = `${base} (${number++})`
  return name
}

export function addDiagram(workspace: Workspace, original?: Diagram): Workspace {
  const now = new Date().toISOString()
  const name = original ? `${original.name} copy` : 'Untitled'
  const data = original ? structuredClone(toStored(original)) : {
    schemaVersion: SCHEMA_VERSION, shapes: [], connectors: [], view: initialViewport(), grid: true, snap: false,
  }
  return insertDiagram(workspace, { ...data, name, createdAt: now, updatedAt: now })
}

export function insertDiagram(workspace: Workspace, data: Omit<StoredDiagram, 'id'>): Workspace {
  const doc = restore({ ...data, id: crypto.randomUUID(), name: uniqueName(workspace, data.name) })
  return openDiagram({ ...workspace, documents: [...workspace.documents, doc] }, doc.id)
}

export type DiagramChange = Partial<Pick<Diagram, 'name' | 'view' | 'grid' | 'snap' | 'edits'>>

export function hasStoredChanges(active: Diagram, change: DiagramChange): boolean {
  const before = active.edits.current
  const after = change.edits?.current ?? before
  return before.shapes !== after.shapes || before.connectors !== after.connectors ||
    (change.name ?? active.name) !== active.name || (change.view ?? active.view) !== active.view ||
    (change.grid ?? active.grid) !== active.grid || (change.snap ?? active.snap) !== active.snap
}

export function updateActive(workspace: Workspace, change: DiagramChange): Workspace {
  const active = activeDiagram(workspace)
  if (!active) return workspace
  const doc = { ...active, ...change }
  if (hasStoredChanges(active, change)) doc.updatedAt = new Date().toISOString()
  return { ...workspace, documents: workspace.documents.map(item => item === active ? doc : item) }
}

export function closeTab(workspace: Workspace, id: string): Workspace {
  const index = workspace.tabs.indexOf(id)
  if (index < 0) return workspace
  const tabs = workspace.tabs.filter(tab => tab !== id)
  const next = tabs[index] ?? tabs[index - 1] ?? null
  return { ...workspace, tabs, activeId: workspace.activeId === id ? next : workspace.activeId }
}

export function deleteDiagram(workspace: Workspace, id: string): Workspace {
  const documents = workspace.documents.filter(doc => doc.id !== id)
  const next = closeTab({ ...workspace, documents }, id)
  if (workspace.activeId === id && !next.activeId && documents.length) {
    return openDiagram(next, documents[0].id)
  }
  return next
}
