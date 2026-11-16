import { GitHubApiError, isAbortError } from './errors'
import { parseNextPage } from './link-header'
import { toProfile, toRepositoryList } from './mappers'
import type { Profile, RateLimit, RepositoryPage } from './types'
import { isValidUsername } from './username'

export const GITHUB_API_ORIGIN = 'https://api.github.com'
export const DEFAULT_TIMEOUT_MS = 10_000
export const REPOSITORIES_PER_PAGE = 30

export interface GitHubClientOptions {
  /** Injected so tests can replace the network; defaults to the global fetch. */
  fetchFn?: typeof fetch
  timeoutMs?: number
  /** Called after every response that carries quota headers. */
  onRateLimit?: (rateLimit: RateLimit) => void
}

export interface RequestOptions {
  signal?: AbortSignal
}

export interface GitHubClient {
  getProfile(username: string, options?: RequestOptions): Promise<Profile>
  getRepositories(username: string, page: number, options?: RequestOptions): Promise<RepositoryPage>
}

/** Reads x-ratelimit-* headers. Returns null when GitHub did not send them. */
export function readRateLimit(headers: Headers): RateLimit | null {
  const limit = Number(headers.get('x-ratelimit-limit'))
  const remaining = Number(headers.get('x-ratelimit-remaining'))
  const reset = Number(headers.get('x-ratelimit-reset'))
  if (!headers.has('x-ratelimit-remaining') || [limit, remaining, reset].some(Number.isNaN)) return null
  return { limit, remaining, resetAt: new Date(reset * 1000) }
}

/**
 * Turns a non-2xx response into a typed error.
 * GitHub signals an exhausted quota with 403 + x-ratelimit-remaining: 0, or
 * with 429 (secondary limit). A 403 with quota left is a real permission
 * problem and is reported as unexpected, not as a rate limit.
 */
export function errorFromResponse(response: Response, what: string): GitHubApiError {
  const { status } = response
  const rateLimit = readRateLimit(response.headers)
  if (status === 404) {
    return new GitHubApiError('NOT_FOUND', `No GitHub account matches ${what}.`, { status })
  }
  if (status === 429 || (status === 403 && rateLimit?.remaining === 0)) {
    const retryAfter = Number(response.headers.get('retry-after'))
    const resetAt =
      rateLimit?.resetAt ?? (Number.isFinite(retryAfter) && retryAfter > 0 ? new Date(Date.now() + retryAfter * 1000) : undefined)
    return new GitHubApiError('RATE_LIMITED', 'The hourly limit of GitHub requests is used up.', { status, resetAt })
  }
  if (status >= 500) {
    return new GitHubApiError('SERVER', `GitHub could not answer right now (HTTP ${status}).`, { status })
  }
  return new GitHubApiError('UNEXPECTED', `GitHub refused the request (HTTP ${status}).`, { status })
}

/**
 * Builds a client for the public, unauthenticated GitHub REST API.
 * No token is ever sent: anything shipped to the browser is public.
 */
export function createGitHubClient(options: GitHubClientOptions = {}): GitHubClient {
  const fetchFn = options.fetchFn ?? ((input, init) => globalThis.fetch(input, init))
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS

  async function request(path: string, what: string, { signal }: RequestOptions): Promise<Response> {
    // One controller per request: it fires on our timeout or when the caller aborts.
    const controller = new AbortController()
    let hasTimedOut = false
    const timer = setTimeout(() => {
      hasTimedOut = true
      controller.abort()
    }, timeoutMs)
    const forwardAbort = () => controller.abort()
    if (signal?.aborted) controller.abort()
    signal?.addEventListener('abort', forwardAbort, { once: true })

    try {
      const response = await fetchFn(`${GITHUB_API_ORIGIN}${path}`, {
        // Accept is a CORS-safelisted header: the call stays a "simple" request with no
        // preflight. A custom header such as X-GitHub-Api-Version would double the round trips.
        headers: { Accept: 'application/vnd.github+json' },
        signal: controller.signal,
      })
      const rateLimit = readRateLimit(response.headers)
      if (rateLimit) options.onRateLimit?.(rateLimit)
      if (!response.ok) throw errorFromResponse(response, what)
      return response
    } catch (error) {
      if (error instanceof GitHubApiError) throw error
      if (isAbortError(error) || controller.signal.aborted) {
        if (hasTimedOut) {
          throw new GitHubApiError('TIMEOUT', `GitHub took more than ${timeoutMs / 1000} seconds to answer.`, { cause: error })
        }
        // The caller cancelled on purpose (a newer search started): let the AbortError through.
        throw error
      }
      // fetch only rejects with TypeError when the request never reached a server.
      throw new GitHubApiError('NETWORK', 'The request did not reach GitHub.', { cause: error })
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort', forwardAbort)
    }
  }

  async function readJson(response: Response): Promise<unknown> {
    try {
      return await response.json()
    } catch (error) {
      if (isAbortError(error)) throw error
      throw new GitHubApiError('UNEXPECTED', 'GitHub sent a response that is not valid JSON.', { cause: error })
    }
  }

  function assertUsername(username: string): void {
    if (!isValidUsername(username)) {
      throw new GitHubApiError('INVALID_USERNAME', `"${username}" is not a valid GitHub username.`)
    }
  }

  return {
    async getProfile(username, requestOptions = {}) {
      assertUsername(username)
      const response = await request(`/users/${username}`, `"${username}"`, requestOptions)
      return toProfile(await readJson(response))
    },

    async getRepositories(username, page, requestOptions = {}) {
      assertUsername(username)
      if (!Number.isInteger(page) || page < 1) throw new RangeError(`Invalid page: ${page}`)
      // sort=pushed: the API cannot sort by stars, so the server order is "most recently worked on"
      // and the other orders are applied client side to what is loaded.
      const query = new URLSearchParams({ sort: 'pushed', per_page: String(REPOSITORIES_PER_PAGE), page: String(page) })
      const response = await request(`/users/${username}/repos?${query}`, `"${username}"`, requestOptions)
      const repositories = toRepositoryList(await readJson(response))
      return { repositories, nextPage: parseNextPage(response.headers.get('link')) }
    },
  }
}
