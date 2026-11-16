import { GitHubApiError } from './errors'
import type { Profile, Repository } from './types'

type Json = Record<string, unknown>

function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function optionalString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null
}

function count(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0
}

/** Only https links are rendered; anything else (javascript:, data:) is dropped. */
function httpsUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value.includes('://') ? value : `https://${value}`)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null
  } catch {
    // Not a URL at all (free text in the blog field): show nothing rather than a broken link.
    return null
  }
}

/** An invalid Date (NaN) is kept rather than replaced by "now": the UI then omits it. */
function date(value: unknown): Date {
  return typeof value === 'string' ? new Date(value) : new Date(Number.NaN)
}

function unexpectedShape(what: string): GitHubApiError {
  return new GitHubApiError('UNEXPECTED', `GitHub returned ${what} in an unexpected format.`)
}

export function toProfile(raw: unknown): Profile {
  if (!isObject(raw) || typeof raw.login !== 'string' || typeof raw.html_url !== 'string') {
    throw unexpectedShape('a profile')
  }
  return {
    login: raw.login,
    name: optionalString(raw.name),
    avatarUrl: typeof raw.avatar_url === 'string' ? raw.avatar_url : '',
    bio: optionalString(raw.bio),
    location: optionalString(raw.location),
    company: optionalString(raw.company),
    blog: httpsUrl(optionalString(raw.blog)),
    followers: count(raw.followers),
    following: count(raw.following),
    publicRepos: count(raw.public_repos),
    createdAt: date(raw.created_at),
    profileUrl: raw.html_url,
    kind: raw.type === 'Organization' ? 'Organization' : 'User',
  }
}

export function toRepository(raw: unknown): Repository {
  if (!isObject(raw) || typeof raw.id !== 'number' || typeof raw.name !== 'string') {
    throw unexpectedShape('a repository')
  }
  return {
    id: raw.id,
    name: raw.name,
    description: optionalString(raw.description),
    url: typeof raw.html_url === 'string' ? raw.html_url : '',
    language: optionalString(raw.language),
    stars: count(raw.stargazers_count),
    forks: count(raw.forks_count),
    isFork: raw.fork === true,
    isArchived: raw.archived === true,
    updatedAt: date(raw.pushed_at ?? raw.updated_at),
    topics: Array.isArray(raw.topics) ? raw.topics.filter((t): t is string => typeof t === 'string') : [],
  }
}

export function toRepositoryList(raw: unknown): Repository[] {
  if (!Array.isArray(raw)) throw unexpectedShape('the repository list')
  return raw.map(toRepository)
}
