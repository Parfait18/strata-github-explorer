import type { Repository } from './github/types'

export type RepositorySort = 'stars' | 'updated' | 'name'

export const SORT_LABELS: Record<RepositorySort, string> = {
  updated: 'Recently updated',
  stars: 'Most stars',
  name: 'Name (A to Z)',
}

/** Sentinel used by the language filter for "every language". */
export const ALL_LANGUAGES = 'all'
/** Repositories GitHub could not classify (docs, configs, empty repos). */
export const NO_LANGUAGE = 'none'

export interface RepositoryFilters {
  query: string
  language: string
  sort: RepositorySort
  includeForks: boolean
}

export const DEFAULT_FILTERS: RepositoryFilters = {
  query: '',
  language: ALL_LANGUAGES,
  sort: 'updated',
  includeForks: false,
}

const COMPARATORS: Record<RepositorySort, (a: Repository, b: Repository) => number> = {
  stars: (a, b) => b.stars - a.stars || a.name.localeCompare(b.name),
  updated: (a, b) => (b.updatedAt.getTime() || 0) - (a.updatedAt.getTime() || 0),
  name: (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
}

/** Pure: returns a new, filtered and sorted array; the input is never mutated. */
export function applyRepositoryFilters(repositories: Repository[], filters: RepositoryFilters): Repository[] {
  const query = filters.query.trim().toLowerCase()
  return repositories
    .filter((repo) => filters.includeForks || !repo.isFork)
    .filter((repo) => {
      if (filters.language === ALL_LANGUAGES) return true
      if (filters.language === NO_LANGUAGE) return repo.language === null
      return repo.language === filters.language
    })
    .filter((repo) => {
      if (!query) return true
      const haystack = [repo.name, repo.description ?? '', ...repo.topics].join(' ').toLowerCase()
      return haystack.includes(query)
    })
    .sort(COMPARATORS[filters.sort])
}

/** Languages present in the list, most frequent first, for the filter menu. */
export function listLanguages(repositories: Repository[]): string[] {
  const counts = new Map<string, number>()
  for (const repo of repositories) {
    if (repo.language) counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1)
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([language]) => language)
}

export function hasActiveFilters(filters: RepositoryFilters): boolean {
  return filters.query.trim() !== '' || filters.language !== ALL_LANGUAGES
}
