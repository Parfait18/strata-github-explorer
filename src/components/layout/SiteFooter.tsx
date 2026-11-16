export function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-6xl px-4 pt-16 pb-10 text-sm text-muted-foreground sm:px-6">
      <div className="flex flex-col gap-2 border-t pt-6 sm:flex-row sm:justify-between">
        <p>
          Data from the{' '}
          <a
            href="https://docs.github.com/en/rest"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-3 hover:text-foreground"
          >
            GitHub REST API
          </a>
          . Strata is an independent project, not affiliated with GitHub.
        </p>
        <p>
          Built by{' '}
          <a
            href="https://github.com/Parfait18"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-3 hover:text-foreground"
          >
            Parfait Ahouanto
          </a>
        </p>
      </div>
    </footer>
  )
}
