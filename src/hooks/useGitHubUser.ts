import { useCallback, useEffect, useReducer, useRef } from 'react'
import { GitHubApiError, isAbortError, type GitHubClient } from '@/lib/github'
import type { Profile, Repository } from '@/lib/github/types'

export type UserState =
  | { status: 'idle' }
  | { status: 'loading'; username: string }
  | { status: 'error'; username: string; error: GitHubApiError }
  | {
      status: 'success'
      username: string
      profile: Profile
      repositories: Repository[]
      nextPage: number | null
      isLoadingMore: boolean
      loadMoreError: GitHubApiError | null
    }

type Action =
  | { type: 'reset' }
  | { type: 'start'; username: string }
  | { type: 'loaded'; username: string; profile: Profile; repositories: Repository[]; nextPage: number | null }
  | { type: 'failed'; username: string; error: GitHubApiError }
  | { type: 'moreStarted' }
  | { type: 'moreLoaded'; repositories: Repository[]; nextPage: number | null }
  | { type: 'moreFailed'; error: GitHubApiError }

function reducer(state: UserState, action: Action): UserState {
  switch (action.type) {
    case 'reset':
      return { status: 'idle' }
    case 'start':
      return { status: 'loading', username: action.username }
    case 'loaded':
      return {
        status: 'success',
        username: action.username,
        profile: action.profile,
        repositories: action.repositories,
        nextPage: action.nextPage,
        isLoadingMore: false,
        loadMoreError: null,
      }
    case 'failed':
      return { status: 'error', username: action.username, error: action.error }
    case 'moreStarted':
      return state.status === 'success' ? { ...state, isLoadingMore: true, loadMoreError: null } : state
    case 'moreLoaded': {
      if (state.status !== 'success') return state
      // Pages can shift while reading (a repo pushed in between moves to page 1): dedupe by id.
      const known = new Set(state.repositories.map((repo) => repo.id))
      const fresh = action.repositories.filter((repo) => !known.has(repo.id))
      return { ...state, repositories: [...state.repositories, ...fresh], nextPage: action.nextPage, isLoadingMore: false }
    }
    case 'moreFailed':
      return state.status === 'success' ? { ...state, isLoadingMore: false, loadMoreError: action.error } : state
  }
}

/** Anything that is not already typed (a bug, a RangeError) is surfaced as UNEXPECTED. */
function toGitHubError(error: unknown): GitHubApiError {
  if (error instanceof GitHubApiError) return error
  return new GitHubApiError('UNEXPECTED', error instanceof Error ? error.message : 'Unknown error.', { cause: error })
}

export interface UseGitHubUserResult {
  state: UserState
  /** Re-runs the last search (after an error). */
  retry: () => void
  /** Fetches the next repository page, if there is one. */
  loadMore: () => void
}

/**
 * Loads a profile and its first repository page in parallel, then more pages on demand.
 *
 * Every username change aborts the requests of the previous one, so a slow
 * answer for "alice" can never overwrite the result for "bob".
 */
export function useGitHubUser(client: GitHubClient, username: string | null): UseGitHubUserResult {
  const [state, dispatch] = useReducer(reducer, { status: 'idle' })
  const [attempt, bumpAttempt] = useReducer((n: number) => n + 1, 0)
  const loadMoreController = useRef<AbortController | null>(null)

  useEffect(() => {
    if (!username) {
      dispatch({ type: 'reset' })
      return
    }
    const controller = new AbortController()
    dispatch({ type: 'start', username })

    Promise.all([
      client.getProfile(username, { signal: controller.signal }),
      client.getRepositories(username, 1, { signal: controller.signal }),
    ]).then(
      ([profile, page]) => {
        dispatch({ type: 'loaded', username, profile, repositories: page.repositories, nextPage: page.nextPage })
      },
      (error: unknown) => {
        if (isAbortError(error)) return
        dispatch({ type: 'failed', username, error: toGitHubError(error) })
      },
    )

    return () => {
      controller.abort()
      loadMoreController.current?.abort()
    }
  }, [client, username, attempt])

  const nextPage = state.status === 'success' ? state.nextPage : null
  const isLoadingMore = state.status === 'success' && state.isLoadingMore

  const loadMore = useCallback(() => {
    if (!username || nextPage === null || isLoadingMore) return
    const controller = new AbortController()
    loadMoreController.current = controller
    dispatch({ type: 'moreStarted' })
    client.getRepositories(username, nextPage, { signal: controller.signal }).then(
      (page) => dispatch({ type: 'moreLoaded', repositories: page.repositories, nextPage: page.nextPage }),
      (error: unknown) => {
        if (isAbortError(error)) return
        dispatch({ type: 'moreFailed', error: toGitHubError(error) })
      },
    )
  }, [client, username, nextPage, isLoadingMore])

  return { state, retry: bumpAttempt, loadMore }
}
