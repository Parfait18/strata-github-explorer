import type { Repository } from './github/types'

export interface LanguageLayer {
  /** Language name, or "Other" for the merged tail. */
  language: string
  repositoryCount: number
  /** Share of classified repositories, 0 to 100, rounded so the layers add up to 100. */
  percent: number
  isOther: boolean
}

export interface LanguageBreakdown {
  layers: LanguageLayer[]
  /** Repositories with a detected language (the denominator). */
  classifiedCount: number
  /** Repositories GitHub could not classify; listed in the text, not in the column. */
  unclassifiedCount: number
}

/** Beyond five distinct layers, colours and patterns stop being told apart at a glance. */
export const MAX_LAYERS = 5

/**
 * Counts repositories by primary language. Counting repositories (not bytes)
 * keeps it to the data already loaded: bytes would cost one request per
 * repository against a 60-per-hour quota.
 */
export function computeLanguageBreakdown(repositories: Repository[], maxLayers = MAX_LAYERS): LanguageBreakdown {
  const counts = new Map<string, number>()
  let unclassifiedCount = 0
  for (const repo of repositories) {
    if (repo.language) counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1)
    else unclassifiedCount += 1
  }
  const classifiedCount = repositories.length - unclassifiedCount
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))

  const head = sorted.length > maxLayers ? sorted.slice(0, maxLayers - 1) : sorted
  const tail = sorted.length > maxLayers ? sorted.slice(maxLayers - 1) : []
  const entries: Array<{ language: string; repositoryCount: number; isOther: boolean }> = head.map(
    ([language, repositoryCount]) => ({ language, repositoryCount, isOther: false }),
  )
  if (tail.length > 0) {
    entries.push({ language: 'Other', repositoryCount: tail.reduce((sum, [, n]) => sum + n, 0), isOther: true })
  }

  const percents = roundToHundred(entries.map((entry) => entry.repositoryCount), classifiedCount)
  return {
    layers: entries.map((entry, index) => ({ ...entry, percent: percents[index] })),
    classifiedCount,
    unclassifiedCount,
  }
}

/** Largest-remainder rounding: integer percentages that always sum to exactly 100. */
export function roundToHundred(values: number[], total: number): number[] {
  if (total === 0) return values.map(() => 0)
  const raw = values.map((value) => (value / total) * 100)
  const floored = raw.map(Math.floor)
  let missing = 100 - floored.reduce((sum, n) => sum + n, 0)
  const order = raw.map((value, index) => ({ index, remainder: value - Math.floor(value) })).sort((a, b) => b.remainder - a.remainder)
  for (const { index } of order) {
    if (missing <= 0) break
    floored[index] += 1
    missing -= 1
  }
  return floored
}
