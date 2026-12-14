import { emptyContent, type Content } from './editing'

export interface History {
  past: Content[]
  current: Content
  future: Content[]
  group?: symbol
}

export function history(current = emptyContent()): History {
  return { past: [], current, future: [] }
}

// A drag or a single input session shares one undo step across live updates.
export function record(state: History, current: Content, group?: symbol): History {
  const merge = group !== undefined && group === state.group
  const past = merge ? state.past : [...state.past, state.current]
  return { past, current, future: [], group }
}

export function undo({ past, current, future }: History): History {
  const previous = past.at(-1)
  if (!previous) return { past, current, future }
  return { past: past.slice(0, -1), current: previous, future: [...future, current] }
}

export function redo({ past, current, future }: History): History {
  const next = future.at(-1)
  if (!next) return { past, current, future }
  return { past: [...past, current], current: next, future: future.slice(0, -1) }
}
