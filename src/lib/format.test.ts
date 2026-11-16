import { describe, expect, it } from 'vitest'
import { formatCompactNumber, formatRelativeTime, pluralize } from './format'

describe('format', () => {
  it('should compact large numbers', () => {
    expect(formatCompactNumber(1234)).toBe('1.2K')
    expect(formatCompactNumber(980)).toBe('980')
  })

  it('should describe a past date relative to now', () => {
    const now = new Date('2024-06-10T12:00:00Z')
    expect(formatRelativeTime(new Date('2024-06-07T12:00:00Z'), now)).toBe('3 days ago')
    expect(formatRelativeTime(new Date('2024-06-10T11:59:40Z'), now)).toBe('just now')
    expect(formatRelativeTime(new Date('2024-06-10T12:12:00Z'), now)).toBe('in 12 minutes')
  })

  it('should pluralise', () => {
    expect(pluralize(1, 'repository', 'repositories')).toBe('1 repository')
    expect(pluralize(1200, 'repository', 'repositories')).toBe('1,200 repositories')
  })
})
