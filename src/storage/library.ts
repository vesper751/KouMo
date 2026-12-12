import type { BackupV1, Essay, PracticeRound, Settings, Theme } from '../domain/types'
import { samples } from '../data/samples'
import { defaults, settingsSchema } from './formats'

export type Library = { essays: Essay[]; rounds: PracticeRound[]; settings: Settings }
const preferenceKey = 'koumo.preferences.v1'
const changesKey = 'koumo.library.changed'
export function cachedSettings(): Settings {
  try {
    return settingsSchema.parse(JSON.parse(localStorage.getItem(preferenceKey) ?? 'null'))
  } catch {
    return { ...defaults }
  }
}

let opening: Promise<IDBDatabase> | undefined
function open() {
  if (!opening) {
    opening = new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('koumo-library', 1)
      req.onupgradeneeded = () => req.result.createObjectStore('library')
      req.onerror = () => reject(req.error)
      req.onblocked = () => reject(new Error('请关闭其他叩墨窗口，再重新打开文库。'))
      req.onsuccess = () => {
        req.result.onversionchange = () => {
          req.result.close()
          opening = undefined
        }
        resolve(req.result)
      }
    }).catch((error) => {
      opening = undefined
      throw error
    })
  }
  return opening
}

// Read, compare and commit in the same IndexedDB transaction, including first-run seeding.
// Preferences are mirrored after commit so a failed restore cannot mix two libraries.
async function access(change?: (state: Library) => Library): Promise<Library> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('library', 'readwrite')
    const store = tx.objectStore('library')
    const request = store.get('current')
    let next: Library
    let failure: unknown
    request.onsuccess = () => {
      try {
        const previous: Library = request.result ?? {
          essays: samples,
          rounds: [],
          settings: cachedSettings(),
        }
        next = change ? change(previous) : previous
        if (change || !request.result) store.put(next, 'current')
      } catch (error) {
        failure = error
        tx.abort()
      }
    }
    tx.onabort = () => reject(failure ?? tx.error ?? new Error('文库写入未完成。'))
    tx.oncomplete = () => {
      try {
        localStorage.setItem(preferenceKey, JSON.stringify(next.settings))
        if (change) localStorage.setItem(changesKey, crypto.randomUUID())
      } catch {
        /* IndexedDB still contains the committed preferences. */
      }
      resolve(next)
    }
  })
}

export const readLibrary = () => access()
export function listenLibraryChange(refresh: () => void) {
  const listener = (event: StorageEvent) => {
    if (event.key === changesKey) refresh()
  }
  window.addEventListener('storage', listener)
  window.addEventListener('focus', refresh)
  return () => {
    window.removeEventListener('storage', listener)
    window.removeEventListener('focus', refresh)
  }
}
export const updateSettings = (patch: Partial<Settings>) =>
  access((state) => ({ ...state, settings: settingsSchema.parse({ ...state.settings, ...patch }) }))

export const setTheme = (theme: Theme) => updateSettings({ theme })

export function recordPracticeRound(round: PracticeRound) {
  return access((state) => {
    if (state.rounds.some((saved) => saved.id === round.id)) return state
    const essay = state.essays.find((item) => item.id === round.essayId)
    if (!essay || essay.revision !== round.revision) {
      throw new Error('范文已删除或正文版本已变更。请返回精读，从当前版本重新练习。')
    }
    return { ...state, rounds: [...state.rounds, round] }
  })
}

function compare(current: Essay | undefined, original?: Essay) {
  if (JSON.stringify(current) !== JSON.stringify(original))
    throw new Error('这篇范文已在其他窗口变更。请保留草稿内容，再打开最新版本。')
}

export function saveEssay(draft: Essay, original?: Essay) {
  return access((state) => {
    compare(
      state.essays.find((e) => e.id === draft.id),
      original,
    )
    const revised = !!original && JSON.stringify(original.sentences) !== JSON.stringify(draft.sentences)
    const essay = {
      ...draft,
      revision: (original?.revision ?? 1) + Number(revised),
      updatedAt: new Date().toISOString(),
    }
    return {
      ...state,
      essays: original
        ? state.essays.map((e) => (e.id === essay.id ? essay : e))
        : [essay, ...state.essays],
    }
  })
}

export const deleteEssay = (original: Essay) =>
  access((state) => {
    compare(
      state.essays.find((e) => e.id === original.id),
      original,
    )
    return {
      ...state,
      essays: state.essays.filter((e) => e.id !== original.id),
      rounds: state.rounds.filter((r) => r.essayId !== original.id),
    }
  })

export const restoreBackup = (backup: BackupV1) =>
  access(() => ({
    essays: backup.essays,
    rounds: backup.rounds,
    settings: backup.settings,
  }))

export async function makeBackup(): Promise<BackupV1> {
  return {
    format: 'koumo-backup',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    ...(await readLibrary()),
  }
}
