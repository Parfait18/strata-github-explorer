import { isValidUsername } from './github/username'

export const RECENT_SEARCHES_KEY = 'strata:recent-searches'
export const RECENT_SEARCHES_LIMIT = 6

/**
 * localStorage is user-controlled and may hold anything (an old format, a
 * hand-edited value). Every read is validated: only valid usernames survive,
 * duplicates (case-insensitive, as on GitHub) are dropped, the list is capped.
 */
export function sanitizeRecentSearches(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const result: string[] = []
  for (const item of value) {
    if (typeof item !== 'string' || !isValidUsername(item)) continue
    const key = item.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    result.push(item)
    if (result.length === RECENT_SEARCHES_LIMIT) break
  }
  return result
}

/** Moves (or inserts) a username to the front of the list. */
export function addRecentSearch(list: string[], username: string): string[] {
  const rest = list.filter((item) => item.toLowerCase() !== username.toLowerCase())
  return sanitizeRecentSearches([username, ...rest])
}

export function loadRecentSearches(storage: Storage | undefined = safeLocalStorage()): string[] {
  if (!storage) return []
  const raw = storage.getItem(RECENT_SEARCHES_KEY)
  if (raw === null) return []
  try {
    return sanitizeRecentSearches(JSON.parse(raw))
  } catch (error) {
    // Corrupted entry: drop it so the next save starts clean, but leave a trace for debugging.
    console.warn('Ignoring unreadable recent searches in localStorage.', error)
    storage.removeItem(RECENT_SEARCHES_KEY)
    return []
  }
}

export function saveRecentSearches(list: string[], storage: Storage | undefined = safeLocalStorage()): void {
  if (!storage) return
  try {
    storage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(sanitizeRecentSearches(list)))
  } catch (error) {
    // Quota exceeded or storage disabled: history is a convenience, the search itself still works.
    console.warn('Could not save recent searches.', error)
  }
}

/** Accessing localStorage throws in some privacy modes; treat that as "no storage". */
function safeLocalStorage(): Storage | undefined {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}
