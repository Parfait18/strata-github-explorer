import type { CSSProperties } from 'react'
import { computeLanguageBreakdown } from '@/lib/language-breakdown'
import type { Repository } from '@/lib/github/types'
import { pluralize } from '@/lib/format'
import { cn } from '@/lib/utils'
import { layerClass } from './strata'


interface CoreSampleProps {
  repositories: Repository[]
  /** True when more pages exist, so the caption can say the sample is partial. */
  isPartial: boolean
}

/**
 * The language breakdown drawn as a drill core: each language is a layer
 * whose thickness is its share of the repositories. The drawing is hidden
 * from assistive technology; the list next to it carries the same data.
 */
export function CoreSample({ repositories, isPartial }: CoreSampleProps) {
  const ownRepositories = repositories.filter((repo) => !repo.isFork)
  const { layers, classifiedCount, unclassifiedCount } = computeLanguageBreakdown(ownRepositories)

  return (
    <section aria-labelledby="core-heading" className="flex flex-col gap-4">
      <div>
        <h3 id="core-heading" className="type-heading text-lg">
          Languages
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Primary language of {pluralize(classifiedCount, 'own repository', 'own repositories')}
          {isPartial ? ' loaded so far' : ''}, forks excluded.
        </p>
      </div>

      {layers.length === 0 ? (
        <p className="text-sm">No language detected in the repositories loaded.</p>
      ) : (
        <div className="flex gap-5">
          <div
            aria-hidden="true"
            className="core-casing flex h-64 w-14 shrink-0 flex-col gap-[3px] bg-card p-[3px]"
          >
            {layers.map((layer, index) => (
              <div
                key={layer.language}
                className={cn('stratum core-layer min-h-1.5', layerClass(layer, index))}
                style={{ flexGrow: layer.percent, '--layer-index': layers.length - index } as CSSProperties}
              />
            ))}
          </div>
          <ol className="flex min-w-0 flex-1 flex-col justify-center gap-3 text-sm">
            {layers.map((layer, index) => (
              <li key={layer.language} className="flex items-center gap-2.5">
                <span aria-hidden="true" className={cn('stratum size-4 shrink-0 rounded-sm', layerClass(layer, index))} />
                <span className="min-w-0 flex-1 truncate font-medium" title={layer.language}>
                  {layer.language}
                </span>
                <span className="tabular text-muted-foreground">
                  <span className="sr-only">{pluralize(layer.repositoryCount, 'repository', 'repositories')}, </span>
                  {layer.percent}%
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {unclassifiedCount > 0 && (
        <p className="text-sm text-muted-foreground">
          {pluralize(unclassifiedCount, 'repository has', 'repositories have')} no detected language.
        </p>
      )}
    </section>
  )
}
