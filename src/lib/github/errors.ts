/**
 * Every failure the GitHub client can produce, as a closed set of codes.
 * Components switch on the code to choose the copy and the recovery action,
 * so a new failure mode is a compile error in the UI rather than a blank screen.
 */
export type GitHubErrorCode =
  | 'INVALID_USERNAME'
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'NETWORK'
  | 'TIMEOUT'
  | 'SERVER'
  | 'UNEXPECTED'

interface GitHubApiErrorOptions {
  /** HTTP status, when the server answered. */
  status?: number
  /** When the unauthenticated quota refills (rate limit only). */
  resetAt?: Date
  cause?: unknown
}

/** A typed error raised by the GitHub client. Never thrown for an aborted request. */
export class GitHubApiError extends Error {
  readonly code: GitHubErrorCode
  readonly status?: number
  readonly resetAt?: Date

  constructor(code: GitHubErrorCode, message: string, options: GitHubApiErrorOptions = {}) {
    super(message, { cause: options.cause })
    this.name = 'GitHubApiError'
    this.code = code
    this.status = options.status
    this.resetAt = options.resetAt
  }
}

export function isGitHubApiError(value: unknown): value is GitHubApiError {
  return value instanceof GitHubApiError
}

/** True for the DOMException fetch throws when its signal is aborted by the caller. */
export function isAbortError(value: unknown): boolean {
  return value instanceof DOMException && value.name === 'AbortError'
}
