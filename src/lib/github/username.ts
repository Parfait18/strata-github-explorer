/**
 * GitHub's own sign-up rules: 1 to 39 characters, ASCII letters, digits and
 * hyphens, no leading or trailing hyphen, no two hyphens in a row.
 * Checking them locally saves a request (the quota is 60 per hour) and keeps
 * arbitrary text out of the request path.
 */
const USERNAME_PATTERN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i

export const USERNAME_MAX_LENGTH = 39

export function normalizeUsername(input: string): string {
  // People paste "@login" or a profile URL fragment; accept the common "@" prefix.
  return input.trim().replace(/^@/, '')
}

export function isValidUsername(username: string): boolean {
  return USERNAME_PATTERN.test(username)
}

/** Returns a sentence explaining what is wrong, or null when the username is valid. */
export function describeUsernameProblem(username: string): string | null {
  if (username.length === 0) return 'Enter a GitHub username.'
  if (username.length > USERNAME_MAX_LENGTH) return 'GitHub usernames are 39 characters at most.'
  if (/[^a-z\d-]/i.test(username)) return 'Use only letters, digits and single hyphens.'
  if (username.startsWith('-') || username.endsWith('-'))
    return 'A username cannot start or end with a hyphen.'
  if (username.includes('--')) return 'A username cannot contain two hyphens in a row.'
  return null
}
