import { get, set, del } from 'idb-keyval'
import type { StateStorage } from 'zustand/middleware'

/** IndexedDB-backed storage for zustand/persist, with a localStorage fallback. */
export const idbStorage: StateStorage = {
  getItem: async (name) => {
    try {
      const v = await get<string>(name)
      if (v !== undefined) return v
    } catch { /* fall through */ }
    try { return localStorage.getItem(name) } catch { return null }
  },
  setItem: async (name, value) => {
    try {
      await set(name, value)
    } catch {
      try { localStorage.setItem(name, value) } catch { /* storage unavailable */ }
    }
  },
  removeItem: async (name) => {
    try { await del(name) } catch { /* ignore */ }
    try { localStorage.removeItem(name) } catch { /* ignore */ }
  },
}
