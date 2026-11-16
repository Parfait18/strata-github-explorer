import { describe, expect, it } from 'vitest'
import { makeRepository } from '@/test/factories'
import { applyRepositoryFilters, DEFAULT_FILTERS, listLanguages, NO_LANGUAGE } from './repo-filters'

const alpha = makeRepository({ name: 'alpha', stars: 5, language: 'Go', updatedAt: new Date('2024-03-01') })
const beta = makeRepository({ name: 'Beta', stars: 50, language: 'Rust', updatedAt: new Date('2024-01-01'), topics: ['cli'] })
const fork = makeRepository({ name: 'forked', stars: 999, isFork: true, language: 'Go' })
const docs = makeRepository({ name: 'notes', language: null, description: 'Personal notes', updatedAt: new Date('2024-02-01') })
const all = [alpha, beta, fork, docs]

describe('applyRepositoryFilters', () => {
  it('should hide forks by default and sort by most recent update', () => {
    expect(applyRepositoryFilters(all, DEFAULT_FILTERS).map((r) => r.name)).toEqual(['alpha', 'notes', 'Beta'])
  })

  it('should include forks when asked and sort by stars', () => {
    const result = applyRepositoryFilters(all, { ...DEFAULT_FILTERS, includeForks: true, sort: 'stars' })
    expect(result.map((r) => r.name)).toEqual(['forked', 'Beta', 'alpha', 'notes'])
  })

  it('should sort by name without regard to case', () => {
    expect(applyRepositoryFilters(all, { ...DEFAULT_FILTERS, sort: 'name' }).map((r) => r.name)).toEqual([
      'alpha',
      'Beta',
      'notes',
    ])
  })

  it('should filter by language, including repositories without one', () => {
    expect(applyRepositoryFilters(all, { ...DEFAULT_FILTERS, language: 'Rust' })).toEqual([beta])
    expect(applyRepositoryFilters(all, { ...DEFAULT_FILTERS, language: NO_LANGUAGE })).toEqual([docs])
  })

  it('should match the text query against name, description and topics', () => {
    expect(applyRepositoryFilters(all, { ...DEFAULT_FILTERS, query: ' CLI ' })).toEqual([beta])
    expect(applyRepositoryFilters(all, { ...DEFAULT_FILTERS, query: 'personal' })).toEqual([docs])
  })

  it('should not mutate the input array', () => {
    const copy = [...all]
    applyRepositoryFilters(all, { ...DEFAULT_FILTERS, sort: 'name' })
    expect(all).toEqual(copy)
  })
})

describe('listLanguages', () => {
  it('should list languages by frequency', () => {
    expect(listLanguages(all)).toEqual(['Go', 'Rust'])
  })
})
