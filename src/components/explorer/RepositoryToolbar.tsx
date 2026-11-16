import { Search } from 'lucide-react'
import { useId } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import {
  ALL_LANGUAGES,
  NO_LANGUAGE,
  SORT_LABELS,
  type RepositoryFilters,
  type RepositorySort,
} from '@/lib/repo-filters'

interface RepositoryToolbarProps {
  filters: RepositoryFilters
  onChange: (filters: RepositoryFilters) => void
  languages: string[]
  hasUnclassified: boolean
  forkCount: number
}

export function RepositoryToolbar({ filters, onChange, languages, hasUnclassified, forkCount }: RepositoryToolbarProps) {
  const id = useId()
  const update = (patch: Partial<RepositoryFilters>) => onChange({ ...filters, ...patch })

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_auto_auto]">
      <div className="relative sm:col-span-2 lg:col-span-1">
        <Label htmlFor={`${id}-query`} className="sr-only">
          Filter repositories by name, description or topic
        </Label>
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={`${id}-query`}
          type="search"
          value={filters.query}
          onChange={(event) => update({ query: event.target.value })}
          placeholder="Filter by name, description or topic"
          maxLength={100}
          className="h-10 bg-card pl-9 dark:bg-card"
        />
      </div>

      <div className="flex flex-col gap-1">
        <Label id={`${id}-language-label`} className="sr-only">
          Language
        </Label>
        <Select value={filters.language} onValueChange={(language) => update({ language })}>
          <SelectTrigger aria-labelledby={`${id}-language-label`} className="h-10! w-full bg-card lg:w-44 dark:bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value={ALL_LANGUAGES}>All languages</SelectItem>
            {languages.map((language) => (
              <SelectItem key={language} value={language}>
                {language}
              </SelectItem>
            ))}
            {hasUnclassified && <SelectItem value={NO_LANGUAGE}>No language</SelectItem>}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1">
        <Label id={`${id}-sort-label`} className="sr-only">
          Sort by
        </Label>
        <Select value={filters.sort} onValueChange={(sort) => update({ sort: sort as RepositorySort })}>
          <SelectTrigger aria-labelledby={`${id}-sort-label`} className="h-10! w-full bg-card lg:w-48 dark:bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            {(Object.keys(SORT_LABELS) as RepositorySort[]).map((sort) => (
              <SelectItem key={sort} value={sort}>
                {SORT_LABELS[sort]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-2.5 sm:col-span-2 lg:col-span-3">
        <Switch
          id={`${id}-forks`}
          checked={filters.includeForks}
          onCheckedChange={(includeForks) => update({ includeForks })}
          disabled={forkCount === 0}
        />
        <Label htmlFor={`${id}-forks`} className="font-normal">
          Show forks{forkCount > 0 ? ` (${forkCount} loaded)` : ' (none loaded)'}
        </Label>
      </div>
    </div>
  )
}
