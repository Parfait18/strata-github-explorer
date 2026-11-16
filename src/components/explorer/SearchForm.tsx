import { Search } from 'lucide-react'
import { useId, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { describeUsernameProblem, normalizeUsername, USERNAME_MAX_LENGTH } from '@/lib/github/username'
import { cn } from '@/lib/utils'

interface SearchFormProps {
  /** Username shown in the field (the one in the URL). */
  initialValue: string
  onSearch: (username: string) => void
  isBusy: boolean
  size?: 'hero' | 'compact'
  inputRef?: React.Ref<HTMLInputElement>
}

/**
 * The username field. It validates against GitHub's rules on submit, so an
 * impossible username never costs one of the 60 hourly requests.
 */
export function SearchForm({ initialValue, onSearch, isBusy, size = 'compact', inputRef }: SearchFormProps) {
  const [value, setValue] = useState(initialValue)
  const [problem, setProblem] = useState<string | null>(null)
  const fallbackRef = useRef<HTMLInputElement>(null)
  const id = useId()
  const errorId = `${id}-error`
  const isHero = size === 'hero'

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const username = normalizeUsername(value)
    const nextProblem = describeUsernameProblem(username)
    setProblem(nextProblem)
    if (nextProblem) {
      fallbackRef.current?.focus()
      return
    }
    setValue(username)
    onSearch(username)
  }

  return (
    <form role="search" onSubmit={handleSubmit} noValidate className="w-full">
      <label htmlFor={id} className={cn('mb-2 block font-medium', isHero ? 'text-base' : 'sr-only')}>
        GitHub username
      </label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground',
              isHero && 'left-4 text-lg',
            )}
          >
            @
          </span>
          <Input
            id={id}
            ref={(node) => {
              fallbackRef.current = node
              if (typeof inputRef === 'function') inputRef(node)
              else if (inputRef) inputRef.current = node
            }}
            name="username"
            value={value}
            onChange={(event) => {
              setValue(event.target.value)
              if (problem) setProblem(null)
            }}
            placeholder="torvalds"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={USERNAME_MAX_LENGTH + 1}
            aria-invalid={problem ? true : undefined}
            aria-describedby={problem ? errorId : undefined}
            className={cn(
              'bg-card dark:bg-card',
              isHero ? 'h-14 rounded-xl pl-9 text-lg md:text-lg' : 'h-10 pl-7 text-base',
            )}
          />
        </div>
        <Button
          type="submit"
          disabled={isBusy}
          className={cn(isHero ? 'h-14 rounded-xl px-6 text-base' : 'h-10 px-4')}
        >
          <Search aria-hidden="true" />
          Explore
        </Button>
      </div>
      {problem && (
        <p id={errorId} className="mt-2 text-sm font-medium text-destructive">
          {problem}
        </p>
      )}
    </form>
  )
}
