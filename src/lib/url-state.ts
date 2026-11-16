import { isValidUsername, normalizeUsername } from './github/username'

export const USER_QUERY_PARAM = 'user'

/** Reads `?user=` from a query string. Invalid values are ignored, never sent to the API. */
export function readUsernameFromSearch(search: string): string | null {
  const raw = new URLSearchParams(search).get(USER_QUERY_PARAM)
  if (raw === null) return null
  const username = normalizeUsername(raw)
  return isValidUsername(username) ? username : null
}

/** Returns the URL to push for a username (or for the home view when null), keeping other params. */
export function buildUrlForUsername(currentHref: string, username: string | null): string {
  const url = new URL(currentHref)
  if (username) url.searchParams.set(USER_QUERY_PARAM, username)
  else url.searchParams.delete(USER_QUERY_PARAM)
  return `${url.pathname}${url.search}${url.hash}`
}
