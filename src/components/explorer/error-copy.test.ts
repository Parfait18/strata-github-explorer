import { describe, expect, it, vi } from 'vitest'
import { GitHubApiError, type GitHubErrorCode } from '@/lib/github/errors'
import { describeError } from './error-copy'

describe('describeError', () => {
  it('should offer to edit the username when the account does not exist', () => {
    const copy = describeError(new GitHubApiError('NOT_FOUND', ''), 'ghost')
    expect(copy.title).toBe('No GitHub account is named “ghost”.')
    expect(copy.action).toBe('edit')
  })

  it('should state when the rate limit resets', () => {
    const now = new Date('2024-06-10T12:00:00Z')
    const resetAt = new Date('2024-06-10T12:23:00Z')
    const copy = describeError(new GitHubApiError('RATE_LIMITED', '', { resetAt }), 'octo', now)
    expect(copy.body).toContain('in 23 minutes')
    expect(copy.action).toBe('retry')
  })

  it.each<GitHubErrorCode>(['NETWORK', 'TIMEOUT', 'SERVER', 'UNEXPECTED', 'INVALID_USERNAME'])(
    'should give a title and a body for %s',
    (code) => {
      const copy = describeError(new GitHubApiError(code, 'Detail.'), 'octo')
      expect(copy.title.length).toBeGreaterThan(10)
      expect(copy.body.length).toBeGreaterThan(10)
    },
  )

  it('should say the visitor is offline when the browser reports no connection', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    expect(describeError(new GitHubApiError('NETWORK', ''), 'octo').title).toBe('You are offline.')
  })
})
