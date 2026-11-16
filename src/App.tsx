import { useCallback, useEffect, useRef, useState } from 'react'
import { CoreSample } from '@/components/explorer/CoreSample'
import { ExplorerError } from '@/components/explorer/ExplorerError'
import { ExplorerSkeleton } from '@/components/explorer/ExplorerSkeleton'
import { ProfilePanel } from '@/components/explorer/ProfilePanel'
import { RecentSearches } from '@/components/explorer/RecentSearches'
import { RepositorySection } from '@/components/explorer/RepositorySection'
import { SearchForm } from '@/components/explorer/SearchForm'
import { DecorativeCore, Suggestions } from '@/components/explorer/Welcome'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { useGitHubUser } from '@/hooks/useGitHubUser'
import { useRecentSearches } from '@/hooks/useRecentSearches'
import { useTheme } from '@/hooks/useTheme'
import { useUsernameRoute } from '@/hooks/useUsernameRoute'
import { createGitHubClient, type GitHubClient } from '@/lib/github'
import type { RateLimit } from '@/lib/github/types'

interface AppProps {
  /** Injected in tests; the real app builds one client for its lifetime. */
  client?: GitHubClient
}

export default function App({ client: injectedClient }: AppProps) {
  const [rateLimit, setRateLimit] = useState<RateLimit | null>(null)
  const [client] = useState(() => injectedClient ?? createGitHubClient({ onRateLimit: setRateLimit }))
  const [username, navigate] = useUsernameRoute()
  const { state, retry, loadMore } = useGitHubUser(client, username)
  const { recentSearches, remember, clear } = useRecentSearches()
  const { theme, toggleTheme } = useTheme()
  const searchInputRef = useRef<HTMLInputElement>(null)
  const profileHeadingRef = useRef<HTMLHeadingElement>(null)

  const loadedLogin = state.status === 'success' ? state.profile.login : null

  // Only usernames that really exist are remembered, under GitHub's own casing.
  useEffect(() => {
    if (loadedLogin) remember(loadedLogin)
  }, [loadedLogin, remember])

  useEffect(() => {
    document.title = loadedLogin ? `${loadedLogin} on Strata` : 'Strata, a GitHub profile explorer'
  }, [loadedLogin])

  // Move focus to the result once, so keyboard and screen reader users land on it.
  useEffect(() => {
    if (loadedLogin) profileHeadingRef.current?.focus({ preventScroll: true })
  }, [loadedLogin])

  const handleSearch = useCallback(
    (next: string) => {
      if (next.toLowerCase() === username?.toLowerCase() && state.status === 'error') retry()
      else navigate(next)
    },
    [navigate, retry, username, state.status],
  )

  const isIdle = state.status === 'idle'

  const searchForm = (
    <SearchForm
      key={username ?? ''}
      initialValue={username ?? ''}
      onSearch={handleSearch}
      isBusy={state.status === 'loading'}
      size={isIdle ? 'hero' : 'compact'}
      inputRef={searchInputRef}
    />
  )
  const recent = (
    <RecentSearches usernames={recentSearches} onSelect={handleSearch} onClear={clear} current={username} />
  )

  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <SiteHeader theme={theme} onToggleTheme={toggleTheme} rateLimit={rateLimit} onHome={() => navigate(null)} />

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6">
        {isIdle ? (
          <div className="grid items-center gap-x-20 pt-8 sm:pt-14 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div className="flex flex-col">
              <div className="mb-8 lg:hidden">
                <DecorativeCore orientation="horizontal" />
              </div>
              <h1 className="type-display max-w-[15ch] text-[2.6rem] sm:text-6xl lg:text-7xl">
                Read a developer’s public work, layer by layer.
              </h1>
              <p className="mt-5 max-w-[50ch] text-lg text-pretty text-muted-foreground">
                Enter a GitHub username to see the profile, the repositories and the languages they are written in.
              </p>
              <div className="mt-9 flex max-w-2xl flex-col gap-6">
                {searchForm}
                {recentSearches.length > 0 ? recent : <Suggestions onPick={handleSearch} />}
              </div>
            </div>
            <div className="hidden lg:block">
              <DecorativeCore orientation="vertical" />
            </div>
          </div>
        ) : (
          <>
            <h1 className="sr-only">Strata, a GitHub profile explorer</h1>
            <div className="mt-2 flex flex-col gap-3 md:flex-row md:items-center md:gap-6">
              <div className="md:w-96 md:shrink-0">{searchForm}</div>
              {recent}
            </div>
          </>
        )}

        <div className={isIdle ? '' : 'mt-12'}>
          {state.status === 'loading' && <ExplorerSkeleton username={state.username} />}
          {state.status === 'error' && (
            <ExplorerError
              error={state.error}
              username={state.username}
              onRetry={retry}
              onEdit={() => {
                searchInputRef.current?.focus()
                searchInputRef.current?.select()
              }}
            />
          )}
          {state.status === 'success' && (
            <div className="grid gap-12 lg:grid-cols-[20rem_minmax(0,1fr)]">
              <aside className="flex flex-col gap-10 lg:sticky lg:top-6 lg:self-start">
                <ProfilePanel profile={state.profile} headingRef={profileHeadingRef} />
                <CoreSample repositories={state.repositories} isPartial={state.nextPage !== null} />
              </aside>
              <RepositorySection
                key={state.profile.login}
                profile={state.profile}
                repositories={state.repositories}
                hasMore={state.nextPage !== null}
                isLoadingMore={state.isLoadingMore}
                loadMoreError={state.loadMoreError}
                onLoadMore={loadMore}
              />
            </div>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
