import { useCallback, useState } from 'react'
import { addRecentSearch, loadRecentSearches, saveRecentSearches } from '@/lib/recent-searches'

/** The last few usernames that loaded successfully, persisted in localStorage. */
export function useRecentSearches() {
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches())

  const remember = useCallback((username: string) => {
    setRecentSearches((current) => {
      const next = addRecentSearch(current, username)
      saveRecentSearches(next)
      return next
    })
  }, [])

  const clear = useCallback(() => {
    saveRecentSearches([])
    setRecentSearches([])
  }, [])

  return { recentSearches, remember, clear }
}
