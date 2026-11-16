import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createGitHubClient, readRateLimit, REPOSITORIES_PER_PAGE } from './client'
import { GitHubApiError } from './errors'

const user = { login: 'octo', html_url: 'https://github.com/octo', created_at: '2012-01-01T00:00:00Z' }

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' }, ...init })
}

async function captureError(promise: Promise<unknown>): Promise<GitHubApiError> {
  try {
    await promise
  } catch (error) {
    if (error instanceof GitHubApiError) return error
    throw error
  }
  throw new Error('Expected the promise to reject')
}

describe('createGitHubClient', () => {
  it('should call the users endpoint with only the safelisted Accept header (no token, no preflight)', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(user))
    const profile = await createGitHubClient({ fetchFn }).getProfile('octo')

    expect(profile.login).toBe('octo')
    const [url, init] = fetchFn.mock.calls[0]
    expect(url).toBe('https://api.github.com/users/octo')
    expect(new Headers(init?.headers).get('accept')).toBe('application/vnd.github+json')
    expect([...new Headers(init?.headers).keys()]).toEqual(['accept'])
  })

  it('should reject an invalid username before any request', async () => {
    const fetchFn = vi.fn<typeof fetch>()
    const error = await captureError(createGitHubClient({ fetchFn }).getProfile('../admin'))
    expect(error.code).toBe('INVALID_USERNAME')
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('should map 404 to NOT_FOUND', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ message: 'Not Found' }, { status: 404 }))
    const error = await captureError(createGitHubClient({ fetchFn }).getProfile('ghost-user'))
    expect(error).toMatchObject({ code: 'NOT_FOUND', status: 404 })
  })

  it('should map 403 with an empty quota to RATE_LIMITED and read the reset time', async () => {
    const headers = { 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1700000000' }
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({}, { status: 403, headers }))
    const error = await captureError(createGitHubClient({ fetchFn }).getProfile('octo'))
    expect(error.code).toBe('RATE_LIMITED')
    expect(error.resetAt?.getTime()).toBe(1_700_000_000_000)
  })

  it('should map 429 to RATE_LIMITED using retry-after when no reset header is sent', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(new Response('', { status: 429, headers: { 'retry-after': '60' } }))
    const error = await captureError(createGitHubClient({ fetchFn }).getProfile('octo'))
    expect(error.code).toBe('RATE_LIMITED')
    expect(error.resetAt).toBeInstanceOf(Date)
  })

  it('should not treat a 403 with quota left as a rate limit', async () => {
    const headers = { 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': '42', 'x-ratelimit-reset': '1700000000' }
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({}, { status: 403, headers }))
    const error = await captureError(createGitHubClient({ fetchFn }).getProfile('octo'))
    expect(error.code).toBe('UNEXPECTED')
  })

  it('should map 5xx to SERVER', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(new Response('', { status: 502 }))
    const error = await captureError(createGitHubClient({ fetchFn }).getProfile('octo'))
    expect(error).toMatchObject({ code: 'SERVER', status: 502 })
  })

  it('should map a rejected fetch to NETWORK', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch'))
    const error = await captureError(createGitHubClient({ fetchFn }).getProfile('octo'))
    expect(error.code).toBe('NETWORK')
  })

  it('should map invalid JSON to UNEXPECTED', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(new Response('<html>', { status: 200 }))
    const error = await captureError(createGitHubClient({ fetchFn }).getProfile('octo'))
    expect(error.code).toBe('UNEXPECTED')
  })

  it('should report the quota after each response', async () => {
    const onRateLimit = vi.fn()
    const headers = { 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': '58', 'x-ratelimit-reset': '1700000000' }
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(user, { headers }))
    await createGitHubClient({ fetchFn, onRateLimit }).getProfile('octo')
    expect(onRateLimit).toHaveBeenCalledWith({ limit: 60, remaining: 58, resetAt: new Date(1_700_000_000_000) })
  })

  it('should request a repository page and read the next page from the Link header', async () => {
    const link = '<https://api.github.com/user/1/repos?page=3>; rel="next"'
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse([{ id: 1, name: 'one' }], { headers: { link } }))
    const page = await createGitHubClient({ fetchFn }).getRepositories('octo', 2)

    expect(fetchFn.mock.calls[0][0]).toBe(
      `https://api.github.com/users/octo/repos?sort=pushed&per_page=${REPOSITORIES_PER_PAGE}&page=2`,
    )
    expect(page.repositories).toHaveLength(1)
    expect(page.nextPage).toBe(3)
  })

  it('should let a caller abort pass through as an AbortError, not a typed error', async () => {
    const fetchFn = vi.fn<typeof fetch>((_url, init) => rejectOnAbort(init?.signal))
    const controller = new AbortController()
    const pending = createGitHubClient({ fetchFn }).getProfile('octo', { signal: controller.signal })
    controller.abort()
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
  })

  describe('timeouts', () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    it('should map a request slower than the timeout to TIMEOUT', async () => {
      const fetchFn = vi.fn<typeof fetch>((_url, init) => rejectOnAbort(init?.signal))
      const pending = captureError(createGitHubClient({ fetchFn, timeoutMs: 5000 }).getProfile('octo'))
      await vi.advanceTimersByTimeAsync(5000)
      expect((await pending).code).toBe('TIMEOUT')
    })
  })
})

describe('readRateLimit', () => {
  it('should return null when the headers are absent', () => {
    expect(readRateLimit(new Headers())).toBeNull()
  })
})

function rejectOnAbort(signal: AbortSignal | null | undefined): Promise<Response> {
  return new Promise((_resolve, reject) => {
    signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
  })
}
