import { LoaderCircle, SearchX } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { pluralize } from '@/lib/format'
import type { GitHubApiError } from '@/lib/github/errors'
import type { Profile, Repository } from '@/lib/github/types'
import { computeLanguageBreakdown } from '@/lib/language-breakdown'
import { applyRepositoryFilters, DEFAULT_FILTERS, hasActiveFilters, listLanguages, type RepositoryFilters } from '@/lib/repo-filters'
import { describeError } from './error-copy'
import { RepositoryRow } from './RepositoryRow'
import { RepositoryToolbar } from './RepositoryToolbar'
import { layerClassByLanguage } from './strata'

interface RepositorySectionProps {
  profile: Profile
  repositories: Repository[]
  hasMore: boolean
  isLoadingMore: boolean
  loadMoreError: GitHubApiError | null
  onLoadMore: () => void
}

/** Filters, list and pagination. Filters are local: they apply to what is loaded, without new requests. */
export function RepositorySection({
  profile,
  repositories,
  hasMore,
  isLoadingMore,
  loadMoreError,
  onLoadMore,
}: RepositorySectionProps) {
  const [filters, setFilters] = useState<RepositoryFilters>(DEFAULT_FILTERS)

  const visible = useMemo(() => applyRepositoryFilters(repositories, filters), [repositories, filters])
  const languages = useMemo(() => listLanguages(repositories), [repositories])
  const forkCount = repositories.filter((repo) => repo.isFork).length
  const hasUnclassified = repositories.some((repo) => repo.language === null)

  // Same ranking as the core sample, so a language keeps its texture in both places.
  const languageClasses = useMemo(
    () => layerClassByLanguage(computeLanguageBreakdown(repositories.filter((repo) => !repo.isFork)).layers),
    [repositories],
  )

  const loadMoreProblem = loadMoreError ? describeError(loadMoreError, profile.login) : null

  return (
    <section aria-labelledby="repositories-heading" className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 id="repositories-heading" className="type-heading text-2xl">
          Repositories
        </h3>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {summarize(visible.length, repositories.length, profile.publicRepos, hasMore)}
        </p>
      </div>

      {profile.publicRepos === 0 || repositories.length === 0 ? (
        <EmptyNotice title={`${profile.login} has no public repositories yet.`}>
          Their profile is public, but nothing has been published. Try another username.
        </EmptyNotice>
      ) : (
        <>
          <RepositoryToolbar
            filters={filters}
            onChange={setFilters}
            languages={languages}
            hasUnclassified={hasUnclassified}
            forkCount={forkCount}
          />

          {visible.length === 0 ? (
            <EmptyNotice title="No repository matches these filters.">
              {describeEmptyCause(filters, forkCount === repositories.length)}{' '}
              {!filters.includeForks && forkCount === repositories.length ? (
                <Button
                  variant="link"
                  className="h-auto p-0 align-baseline"
                  onClick={() => setFilters({ ...DEFAULT_FILTERS, includeForks: true })}
                >
                  Show forks
                </Button>
              ) : (
                <Button variant="link" className="h-auto p-0 align-baseline" onClick={() => setFilters(DEFAULT_FILTERS)}>
                  Reset filters
                </Button>
              )}
            </EmptyNotice>
          ) : (
            <ul className="divide-y overflow-hidden rounded-xl border bg-card">
              {visible.map((repository) => (
                <RepositoryRow
                  key={repository.id}
                  repository={repository}
                  languageClass={repository.language ? (languageClasses.get(repository.language) ?? null) : null}
                />
              ))}
            </ul>
          )}

          {loadMoreProblem && (
            <Alert variant="destructive">
              <AlertTitle>{loadMoreProblem.title}</AlertTitle>
              <AlertDescription>{loadMoreProblem.body}</AlertDescription>
            </Alert>
          )}

          {hasMore && (
            <div className="flex flex-col items-start gap-2">
              <Button variant="outline" className="h-10 bg-card" onClick={onLoadMore} disabled={isLoadingMore}>
                {isLoadingMore && <LoaderCircle className="animate-spin" aria-hidden="true" />}
                {isLoadingMore ? 'Loading repositories' : loadMoreError ? 'Try loading again' : 'Load more repositories'}
              </Button>
              {hasActiveFilters(filters) && (
                <p className="text-sm text-muted-foreground">Filters also apply to the repositories you load next.</p>
              )}
            </div>
          )}
        </>
      )}
    </section>
  )
}

function summarize(visibleCount: number, loadedCount: number, publicCount: number, hasMore: boolean): string {
  if (loadedCount === 0) return ''
  const shown = `Showing ${visibleCount} of ${pluralize(loadedCount, 'repository', 'repositories')} loaded`
  return hasMore ? `${shown}, ${publicCount.toLocaleString('en')} public in total` : shown
}

function describeEmptyCause(filters: RepositoryFilters, everythingIsAFork: boolean): string {
  if (!filters.includeForks && everythingIsAFork) return 'Every repository loaded is a fork, and forks are hidden.'
  if (filters.query.trim()) return `Nothing loaded mentions “${filters.query.trim()}”.`
  return 'Try another language, or show forks.'
}

function EmptyNotice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-xl border border-dashed bg-card/60 px-5 py-8">
      <SearchX aria-hidden="true" className="size-6 text-muted-foreground" />
      <p className="type-heading text-lg">{title}</p>
      <p className="text-sm text-muted-foreground">{children}</p>
    </div>
  )
}
