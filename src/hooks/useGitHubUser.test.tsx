import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { GitHubApiError } from '@/lib/github/errors'
import { createControllableClient } from '@/test/fake-client'
import { makeProfile, makeRepository } from '@/test/factories'
import { useGitHubUser } from './useGitHubUser'

describe('useGitHubUser', () => {
  it('should stay idle without a username', () => {
    const { client } = createControllableClient()
    const { result } = renderHook(() => useGitHubUser(client, null))
    expect(result.current.state.status).toBe('idle')
    expect(client.getProfile).not.toHaveBeenCalled()
  })

  it('should load the profile and the first page in parallel', async () => {
    const { client, profileCalls, repoCalls } = createControllableClient()
    const { result } = renderHook(() => useGitHubUser(client, 'octo'))
    expect(result.current.state.status).toBe('loading')
    expect(repoCalls[0].page).toBe(1)

    act(() => {
      profileCalls[0].resolve(makeProfile())
      repoCalls[0].resolve({ repositories: [makeRepository()], nextPage: 2 })
    })
    await waitFor(() => expect(result.current.state.status).toBe('success'))
  })

  it('should abort the previous search when the username changes', async () => {
    const { client, profileCalls, repoCalls } = createControllableClient()
    const { result, rerender } = renderHook(({ name }) => useGitHubUser(client, name), {
      initialProps: { name: 'alice' },
    })
    rerender({ name: 'bob' })

    expect(profileCalls[0].signal?.aborted).toBe(true)
    expect(repoCalls[0].signal?.aborted).toBe(true)
    act(() => {
      profileCalls[1].resolve(makeProfile({ login: 'bob' }))
      repoCalls[1].resolve({ repositories: [], nextPage: null })
    })
    await waitFor(() => expect(result.current.state.status).toBe('success'))
    expect(result.current.state.status === 'success' && result.current.state.profile.login).toBe('bob')
  })

  it('should expose a typed error and retry on demand', async () => {
    const { client, profileCalls, repoCalls } = createControllableClient()
    const { result } = renderHook(() => useGitHubUser(client, 'ghost'))
    act(() => profileCalls[0].reject(new GitHubApiError('NOT_FOUND', 'No account')))
    await waitFor(() => expect(result.current.state.status).toBe('error'))
    expect(result.current.state.status === 'error' && result.current.state.error.code).toBe('NOT_FOUND')
    expect(repoCalls[0].signal?.aborted).toBe(false)

    act(() => result.current.retry())
    expect(result.current.state.status).toBe('loading')
    expect(client.getProfile).toHaveBeenCalledTimes(2)
  })

  it('should append the next page without duplicates', async () => {
    const { client, profileCalls, repoCalls } = createControllableClient()
    const { result } = renderHook(() => useGitHubUser(client, 'octo'))
    const shared = makeRepository()
    act(() => {
      profileCalls[0].resolve(makeProfile())
      repoCalls[0].resolve({ repositories: [makeRepository(), shared], nextPage: 2 })
    })
    await waitFor(() => expect(result.current.state.status).toBe('success'))

    act(() => result.current.loadMore())
    expect(repoCalls[1].page).toBe(2)
    act(() => repoCalls[1].resolve({ repositories: [shared, makeRepository()], nextPage: null }))
    await waitFor(() => expect(result.current.state.status === 'success' && result.current.state.nextPage).toBeNull())
    expect(result.current.state.status === 'success' && result.current.state.repositories).toHaveLength(3)
  })

  it('should keep loaded repositories when loading more fails', async () => {
    const { client, profileCalls, repoCalls } = createControllableClient()
    const { result } = renderHook(() => useGitHubUser(client, 'octo'))
    act(() => {
      profileCalls[0].resolve(makeProfile())
      repoCalls[0].resolve({ repositories: [makeRepository()], nextPage: 2 })
    })
    await waitFor(() => expect(result.current.state.status).toBe('success'))
    act(() => result.current.loadMore())
    act(() => repoCalls[1].reject(new GitHubApiError('TIMEOUT', 'slow')))
    await waitFor(() => expect(result.current.state.status === 'success' && result.current.state.loadMoreError?.code).toBe('TIMEOUT'))
    expect(result.current.state.status === 'success' && result.current.state.repositories).toHaveLength(1)
  })
})
