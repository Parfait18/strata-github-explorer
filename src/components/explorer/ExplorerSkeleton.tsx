import { Skeleton } from '@/components/ui/skeleton'

/** Mirrors the loaded layout block for block, so nothing jumps when the data arrives. */
export function ExplorerSkeleton({ username }: { username: string }) {
  return (
    <div role="status" aria-live="polite" className="grid gap-10 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-12">
      <span className="sr-only">Loading {username} from GitHub</span>
      <div aria-hidden="true" className="flex flex-col gap-6">
        <div className="flex items-center gap-4 lg:flex-col lg:items-start">
          <Skeleton className="size-20 rounded-2xl sm:size-24 lg:size-28" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-9 w-48" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-[4.5rem] w-full" />
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-52" />
        </div>
        <div className="flex gap-5 pt-4">
          <Skeleton className="h-64 w-14 rounded-full" />
          <div className="flex flex-1 flex-col justify-center gap-3">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-4 w-full" />
            ))}
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="flex flex-col gap-5">
        <div className="flex justify-between">
          <Skeleton className="h-7 w-36" />
          <Skeleton className="h-4 w-44" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_11rem_12rem]">
          <Skeleton className="h-10 sm:col-span-2 lg:col-span-1" />
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
        <div className="divide-y rounded-xl border bg-card">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex flex-col gap-2.5 px-5 py-4">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-4 w-full max-w-md" />
              <Skeleton className="h-4 w-56" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
