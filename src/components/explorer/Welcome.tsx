import type { CSSProperties } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const SUGGESTIONS = [
  { username: 'torvalds', who: 'Linux and Git' },
  { username: 'sindresorhus', who: 'over a thousand small packages' },
  { username: 'gaearon', who: 'React and Redux' },
]

/** Illustrative layers for the idle state only; real data replaces them once a user loads. */
const DECORATIVE_LAYERS = [
  { className: 'stratum-2', grow: 14 },
  { className: 'stratum-4', grow: 9 },
  { className: 'stratum-3', grow: 22 },
  { className: 'stratum-5', grow: 12 },
  { className: 'stratum-1', grow: 33 },
  { className: 'stratum-other', grow: 10 },
]

export function Suggestions({ onPick }: { onPick: (username: string) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-sm text-muted-foreground">Or start with one of these</h2>
      <ul className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:gap-x-6">
        {SUGGESTIONS.map(({ username, who }) => (
          <li key={username}>
            <Button
              variant="link"
              onClick={() => onPick(username)}
              className="h-auto flex-wrap justify-start gap-x-2 gap-y-0 px-0 py-1 text-left text-base whitespace-normal"
            >
              <span className="font-semibold">@{username}</span>
              <span className="font-normal text-muted-foreground">{who}</span>
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * The brand's core sample, drawn without data: standing beside the headline
 * on wide screens, lying on its side above it on phones.
 */
export function DecorativeCore({ orientation }: { orientation: 'vertical' | 'horizontal' }) {
  const isVertical = orientation === 'vertical'
  return (
    <div
      aria-hidden="true"
      className={cn(
        'core-casing flex gap-[3px] bg-card p-[3px]',
        isVertical ? 'h-[30rem] w-32 flex-col' : 'core-casing-horizontal h-9 w-full flex-row-reverse',
      )}
    >
      {DECORATIVE_LAYERS.map(({ className, grow }, index) => (
        <div
          key={className}
          className={cn('stratum core-layer', className)}
          style={{ flexGrow: grow, flexBasis: 0, '--layer-index': DECORATIVE_LAYERS.length - index } as CSSProperties}
        />
      ))}
    </div>
  )
}
