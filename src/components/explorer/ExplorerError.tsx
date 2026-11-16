import { CircleAlert, RotateCcw } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import type { GitHubApiError } from '@/lib/github/errors'
import { describeError } from './error-copy'

interface ExplorerErrorProps {
  error: GitHubApiError
  username: string
  onRetry: () => void
  onEdit: () => void
}

export function ExplorerError({ error, username, onRetry, onEdit }: ExplorerErrorProps) {
  const copy = describeError(error, username)
  const actionRef = useRef<HTMLButtonElement>(null)

  // The alert is announced by role="alert"; focus goes to the way out of it.
  useEffect(() => {
    actionRef.current?.focus({ preventScroll: true })
  }, [error])

  return (
    // Default variant on purpose: only the icon and the edge carry the alarm colour,
    // so the explanation stays at full reading contrast.
    <Alert className="max-w-2xl gap-1.5 rounded-xl border-l-4 border-l-destructive px-5 py-5 has-[>svg]:gap-x-3">
      <CircleAlert aria-hidden="true" className="size-5! text-destructive!" />
      <AlertTitle className="type-heading text-lg text-foreground">{copy.title}</AlertTitle>
      <AlertDescription className="text-base text-muted-foreground">
        <p>{copy.body}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {copy.action === 'retry' ? (
            <Button ref={actionRef} onClick={onRetry} className="h-10 px-4">
              <RotateCcw aria-hidden="true" />
              Try again
            </Button>
          ) : (
            <Button ref={actionRef} onClick={onEdit} className="h-10 px-4">
              Edit the username
            </Button>
          )}
        </div>
      </AlertDescription>
    </Alert>
  )
}
