import { loadWorkspace, openDatabase, saveWorkspace } from '../persistence/indexedDB'
import {
  activeDiagram, addDiagram, closeTab, deleteDiagram, emptyWorkspace, hasStoredChanges, openDiagram,
  insertDiagram, updateActive, type DiagramChange, type StoredDiagram, type Workspace,
} from './workspace'

export class WorkspaceSession {
  workspace = $state.raw(emptyWorkspace())
  active = $derived(activeDiagram(this.workspace))
  status = $state<'loading' | 'saved' | 'saving' | 'error'>('loading')
  private db?: IDBDatabase
  private revision = 0

  async load() {
    try {
      const db = await openDatabase()
      this.workspace = await loadWorkspace(db)
      this.db = db
      this.status = 'saved'
    } catch {
      this.status = 'error'
    }
  }

  private set(next: Workspace, persist = true) {
    this.workspace = next
    if (!persist || !this.db) return
    const revision = ++this.revision
    this.status = 'saving'
    saveWorkspace(this.db, next).then(
      () => { if (revision === this.revision) this.status = 'saved' },
      () => { if (revision === this.revision) this.status = 'error' },
    )
  }

  create() { this.set(addDiagram(this.workspace)) }
  importDiagram(data: StoredDiagram) { this.set(insertDiagram(this.workspace, data)) }
  open(id: string) { this.set(openDiagram(this.workspace, id)) }
  close(id: string) { this.set(closeTab(this.workspace, id)) }

  update(change: DiagramChange) {
    if (!this.active) return
    this.set(updateActive(this.workspace, change), hasStoredChanges(this.active, change))
  }

  duplicate() {
    if (this.active) this.set(addDiagram(this.workspace, this.active))
  }

  rename(name: string) {
    if (name.trim() && name.trim() !== this.active?.name) this.update({ name: name.trim() })
  }

  remove() {
    if (this.active && window.confirm(`Delete “${this.active.name}” from this browser? This cannot be undone.`)) {
      this.set(deleteDiagram(this.workspace, this.active.id))
    }
  }
}
