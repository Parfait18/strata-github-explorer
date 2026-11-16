import { Archive, GitFork, Star } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { formatCompactNumber, formatFullDate, formatNumber, formatRelativeTime, isValidDate } from '@/lib/format'
import type { Repository } from '@/lib/github/types'
import { cn } from '@/lib/utils'

interface RepositoryRowProps {
  repository: Repository
  /** Layer class of the language in the core sample, so a row and its layer match. */
  languageClass: string | null
}

export function RepositoryRow({ repository, languageClass }: RepositoryRowProps) {
  const { name, description, url, language, stars, forks, isFork, isArchived, updatedAt, topics } = repository
  return (
    <li className="group relative flex flex-col gap-2 px-4 py-4 sm:px-5">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <h4 className="type-heading min-w-0 text-base break-all">
          {/* The whole row is clickable through the ::after overlay, but only the name is announced. */}
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-none focus-visible:after:rounded-sm focus-visible:after:outline-2 focus-visible:after:outline-ring"
          >
            {name}
            <span className="sr-only"> (opens on GitHub in a new tab)</span>
          </a>
        </h4>
        {isFork && <Badge variant="outline">Fork</Badge>}
        {isArchived && (
          <Badge variant="secondary">
            <Archive aria-hidden="true" />
            Archived
          </Badge>
        )}
      </div>

      {description && <p className="max-w-prose text-sm text-pretty text-muted-foreground">{description}</p>}

      {topics.length > 0 && (
        <ul aria-label="Topics" className="flex flex-wrap gap-1.5">
          {topics.slice(0, 5).map((topic) => (
            <li key={topic}>
              <Badge variant="secondary" className="font-normal">
                {topic}
              </Badge>
            </li>
          ))}
        </ul>
      )}

      <dl className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
        {language && (
          <div className="flex items-center gap-1.5">
            <dt className="sr-only">Language</dt>
            <span aria-hidden="true" className={cn('stratum size-3 rounded-[3px]', languageClass ?? 'stratum-other')} />
            <dd className="text-foreground">{language}</dd>
          </div>
        )}
        <div className="flex items-center gap-1.5" title={`${formatNumber(stars)} stars`}>
          <dt>
            <Star className="size-4" aria-hidden="true" />
            <span className="sr-only">Stars</span>
          </dt>
          <dd className="tabular">{formatCompactNumber(stars)}</dd>
        </div>
        <div className="flex items-center gap-1.5" title={`${formatNumber(forks)} forks`}>
          <dt>
            <GitFork className="size-4" aria-hidden="true" />
            <span className="sr-only">Forks</span>
          </dt>
          <dd className="tabular">{formatCompactNumber(forks)}</dd>
        </div>
        {isValidDate(updatedAt) && (
          <div>
            <dt className="sr-only">Last push</dt>
            <dd>
              Updated <time dateTime={updatedAt.toISOString()} title={formatFullDate(updatedAt)}>{formatRelativeTime(updatedAt)}</time>
            </dd>
          </div>
        )}
      </dl>
    </li>
  )
}
