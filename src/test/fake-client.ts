import { vi } from 'vitest'
import type { GitHubClient, RequestOptions } from '@/lib/github/client'
import type { Profile, RepositoryPage } from '@/lib/github/types'

interface Deferred<T> {
  promise: Promise<T>
  resolve: (value: T) => void
  reject: (error: unknown) => void
  signal?: AbortSignal
}

function deferred<T>(signal?: AbortSignal): Deferred<T> {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  // Behave like fetch: an aborted request rejects with an AbortError.
  signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
  return { promise, resolve, reject, signal }
}

/** A GitHub client whose calls stay pending until the test settles them. */
export function createControllableClient() {
  const profileCalls: Array<Deferred<Profile> & { username: string }> = []
  const repoCalls: Array<Deferred<RepositoryPage> & { username: string; page: number }> = []

  const client: GitHubClient = {
    getProfile: vi.fn((username: string, options: RequestOptions = {}) => {
      const call = Object.assign(deferred<Profile>(options.signal), { username })
      profileCalls.push(call)
      return call.promise
    }),
    getRepositories: vi.fn((username: string, page: number, options: RequestOptions = {}) => {
      const call = Object.assign(deferred<RepositoryPage>(options.signal), { username, page })
      repoCalls.push(call)
      return call.promise
    }),
  }
  return { client, profileCalls, repoCalls }
}
