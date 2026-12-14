import { emptyWorkspace, restore, toStored, type Workspace, type StoredDiagram } from '../workspace/workspace'

interface StoredWorkspace {
  documents: StoredDiagram[]
  tabs: string[]
  activeId: string | null
}

export function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('DiagramForge', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('workspace')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => db.close()
      resolve(db)
    }
  })
}

export async function loadWorkspace(db: IDBDatabase): Promise<Workspace> {
  const data = await new Promise<StoredWorkspace | undefined>((resolve, reject) => {
    const request = db.transaction('workspace').objectStore('workspace').get('local')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  if (!data) return emptyWorkspace()
  return { ...data, documents: data.documents.map(restore) }
}

// One transaction keeps the tab list and active ID consistent with the diagram data.
export function saveWorkspace(db: IDBDatabase, workspace: Workspace): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('workspace', 'readwrite')
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error)
    const data: StoredWorkspace = { ...workspace, documents: workspace.documents.map(toStored) }
    transaction.objectStore('workspace').put(data, 'local')
  })
}
