import { Search } from 'lucide-react'
import { useId } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Switch } from '@/components/ui/switch'
import {
  ALL_LANGUAGES,
  NO_LANGUAGE,
  SORT_LABELS,
  type RepositoryFilters,
  type RepositorySort,
} from '@/lib/repo-filters'

/** NativeSelect styles its wrapper; these reach the <select> to match the 40px field height. */
const SELECT_CLASSES =
  'w-full lg:w-48 [&>select]:h-10 [&>select]:bg-card [&>select]:text-sm dark:[&>select]:bg-card'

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

      {/* Native selects (shadcn NativeSelect): the Radix Select injects a <style> element
          for its scroll lock, which the strict style-src CSP blocks. Native menus are also
          the most usable option on phones. */}
      <div>
        <Label htmlFor={`${id}-language`} className="sr-only">
          Language
        </Label>
        <NativeSelect
          id={`${id}-language`}
          value={filters.language}
          onChange={(event) => update({ language: event.target.value })}
          className={SELECT_CLASSES}
        >
          <NativeSelectOption value={ALL_LANGUAGES}>All languages</NativeSelectOption>
          {languages.map((language) => (
            <NativeSelectOption key={language} value={language}>
              {language}
            </NativeSelectOption>
          ))}
          {hasUnclassified && <NativeSelectOption value={NO_LANGUAGE}>No language</NativeSelectOption>}
        </NativeSelect>
      </div>

      <div>
        <Label htmlFor={`${id}-sort`} className="sr-only">
          Sort by
        </Label>
        <NativeSelect
          id={`${id}-sort`}
          value={filters.sort}
          onChange={(event) => update({ sort: event.target.value as RepositorySort })}
          className={SELECT_CLASSES}
        >
          {(Object.keys(SORT_LABELS) as RepositorySort[]).map((sort) => (
            <NativeSelectOption key={sort} value={sort}>
              {SORT_LABELS[sort]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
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
