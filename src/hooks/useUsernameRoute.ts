import { useCallback, useEffect, useState } from 'react'
import { buildUrlForUsername, readUsernameFromSearch } from '@/lib/url-state'

/**
 * Keeps the explored username in `?user=`, so a result can be shared as a
 * link and the browser's back and forward buttons move between searches.
 */
export function useUsernameRoute(): [string | null, (username: string | null) => void] {
  const [username, setUsername] = useState(() => readUsernameFromSearch(window.location.search))

  useEffect(() => {
    const onPopState = () => setUsername(readUsernameFromSearch(window.location.search))
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const navigate = useCallback((next: string | null) => {
    const url = buildUrlForUsername(window.location.href, next)
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`
    // Searching the same user again must not stack duplicate history entries.
    if (url !== current) window.history.pushState(null, '', url)
    setUsername(next)
  }, [])

  return [username, navigate]
}
