import type { ReadmeResult } from './api'
import { local, useStoredState } from './useStoredState'

export interface HistoryItem extends ReadmeResult {
  saved: boolean
}

/** Saved READMEs are always kept; of the rest, only the latest ones. */
const MAX_UNSAVED = 30

function trim(items: HistoryItem[]) {
  const unsaved = items.filter((item) => !item.saved).slice(MAX_UNSAVED)
  return items.filter((item) => !unsaved.includes(item))
}

/** READMEs kept in this browser, newest first. `createdAt` identifies each one. */
export function useHistory() {
  const [items, setItems] = useStoredState<HistoryItem[]>('gitdocs_history', [], local)

  return {
    items,
    add: (result: ReadmeResult) =>
      setItems((current) => 
        // The same README can arrive twice if it was recovered in two tabs.
        current.some((item) => item.createdAt === result.createdAt)
          ? current
          : trim([{ ...result, saved: false }, ...current]),
      ),
    toggleSaved: (createdAt: number) =>
      setItems((current) =>
        trim(
          current.map((item) =>
            item.createdAt === createdAt ? { ...item, saved: !item.saved } : item,
          ),
        ),
      ),
    remove: (createdAt: number) =>
      setItems((current) => current.filter((item) => item.createdAt !== createdAt)),
    clearUnsaved: () => setItems((current) => current.filter((item) => item.saved)),
  }
}

export type History = ReturnType<typeof useHistory>
