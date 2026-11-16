import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Theme } from '@/hooks/useTheme'
import type { RateLimit } from '@/lib/github/types'
import { formatClockTime } from '@/lib/format'
import { StrataMark } from './StrataMark'

interface SiteHeaderProps {
  theme: Theme
  onToggleTheme: () => void
  rateLimit: RateLimit | null
  onHome: () => void
}

export function SiteHeader({ theme, onToggleTheme, rateLimit, onHome }: SiteHeaderProps) {
  const nextTheme = theme === 'dark' ? 'light' : 'dark'
  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
      <a
        href="/"
        onClick={(event) => {
          // Stay in the single page: going home clears ?user= without a reload.
          event.preventDefault()
          onHome()
        }}
        className="flex items-center gap-2 rounded-md text-lg font-semibold tracking-tight"
      >
        <StrataMark className="size-6" />
        Strata
      </a>
      <div className="flex items-center gap-3">
        {rateLimit && (
          <p className="hidden text-sm text-muted-foreground sm:block tabular">
            {rateLimit.remaining} of {rateLimit.limit} requests left
            {rateLimit.remaining < rateLimit.limit && <> until {formatClockTime(rateLimit.resetAt)}</>}
          </p>
        )}
        <Button
          variant="ghost"
          size="icon-lg"
          onClick={onToggleTheme}
          aria-label={`Switch to ${nextTheme} theme`}
          title={`Switch to ${nextTheme} theme`}
        >
          {theme === 'dark' ? <Sun /> : <Moon />}
        </Button>
      </div>
    </header>
  )
}
