/**
 * Domain types. They hold only the fields the UI uses, under app-friendly
 * names, so a change in GitHub's payload is absorbed in one mapping function.
 */
export interface Profile {
  login: string
  name: string | null
  avatarUrl: string
  bio: string | null
  location: string | null
  company: string | null
  blog: string | null
  followers: number
  following: number
  publicRepos: number
  createdAt: Date
  profileUrl: string
  kind: 'User' | 'Organization'
}

export interface Repository {
  id: number
  name: string
  description: string | null
  url: string
  language: string | null
  stars: number
  forks: number
  isFork: boolean
  isArchived: boolean
  updatedAt: Date
  topics: string[]
}

export interface RepositoryPage {
  repositories: Repository[]
  /** Page to request next, or null when this was the last page. */
  nextPage: number | null
}

/** Remaining unauthenticated quota, read from the x-ratelimit-* headers. */
export interface RateLimit {
  limit: number
  remaining: number
  resetAt: Date
}
