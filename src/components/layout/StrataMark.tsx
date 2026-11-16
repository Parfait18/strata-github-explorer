/** The Strata mark: three offset layers of a core sample. Decorative; the name sits beside it. */
export function StrataMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={className}>
      <rect x="5" y="2" width="14" height="5.5" rx="1.2" fill="var(--stratum-2)" />
      <rect x="5" y="9.25" width="14" height="5.5" rx="1.2" fill="var(--stratum-3)" />
      <rect x="5" y="16.5" width="14" height="5.5" rx="1.2" fill="var(--stratum-1)" />
    </svg>
  )
}
