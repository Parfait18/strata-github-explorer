import { formatClockTime, formatRelativeTime } from '@/lib/format'
import type { GitHubApiError } from '@/lib/github/errors'

export interface ErrorCopy {
  title: string
  body: string
  /** The recovery the UI offers: retry the same search, or edit the username. */
  action: 'retry' | 'edit'
}

/**
 * One place for every error message. Each one says what happened and what to
 * do next; none of them apologises or stays vague.
 */
export function describeError(error: GitHubApiError, username: string, now: Date = new Date()): ErrorCopy {
  switch (error.code) {
    case 'NOT_FOUND':
      return {
        title: `No GitHub account is named “${username}”.`,
        body: 'Check the spelling. Case does not matter, but every hyphen does. The account may also have been renamed or deleted.',
        action: 'edit',
      }
    case 'INVALID_USERNAME':
      return {
        title: `“${username}” cannot be a GitHub username.`,
        body: 'Usernames use letters, digits and single hyphens, up to 39 characters.',
        action: 'edit',
      }
    case 'RATE_LIMITED': {
      const reset = error.resetAt
      const when =
        reset && reset.getTime() > now.getTime()
          ? `It resets at ${formatClockTime(reset)}, ${formatRelativeTime(reset, now)}.`
          : 'It resets within the hour.'
      return {
        title: 'The hourly limit of GitHub requests is used up.',
        body: `Without an account, GitHub allows 60 requests per hour from your network, and each search uses two. ${when}`,
        action: 'retry',
      }
    }
    case 'NETWORK':
      return typeof navigator !== 'undefined' && navigator.onLine === false
        ? { title: 'You are offline.', body: 'Reconnect to the internet, then try again.', action: 'retry' }
        : {
            title: 'GitHub could not be reached.',
            body: 'Check your connection. A firewall or content blocker can also stop requests to api.github.com.',
            action: 'retry',
          }
    case 'TIMEOUT':
      return {
        title: 'GitHub took too long to answer.',
        body: 'The request was stopped after 10 seconds. The connection may be slow; try again.',
        action: 'retry',
      }
    case 'SERVER':
      return {
        title: 'GitHub is having trouble right now.',
        body: `It answered with an error${error.status ? ` (HTTP ${error.status})` : ''}. This is usually brief; try again in a minute.`,
        action: 'retry',
      }
    case 'UNEXPECTED':
      return {
        title: 'GitHub sent an answer Strata cannot read.',
        body: `${error.message} Try again; if it keeps happening, try another username.`,
        action: 'retry',
      }
  }
}
