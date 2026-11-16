import { Button } from '@/components/ui/button'

interface RecentSearchesProps {
  usernames: string[]
  onSelect: (username: string) => void
  onClear: () => void
  current?: string | null
}

export function RecentSearches({ usernames, onSelect, onClear, current }: RecentSearchesProps) {
  if (usernames.length === 0) return null
  return (
    <nav aria-label="Recent searches" className="flex flex-wrap items-center gap-x-1 gap-y-2 text-sm">
      <span className="mr-1 text-muted-foreground">Recent</span>
      <ul className="contents">
        {usernames.map((username) => (
          <li key={username}>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onSelect(username)}
              aria-current={username.toLowerCase() === current?.toLowerCase() ? 'page' : undefined}
              className="rounded-full bg-card aria-[current=page]:border-primary aria-[current=page]:text-primary"
            >
              {username}
            </Button>
          </li>
        ))}
      </ul>
      <Button variant="link" size="sm" onClick={onClear} className="text-muted-foreground">
        Clear
      </Button>
    </nav>
  )
}
