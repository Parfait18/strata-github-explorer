import { describe, expect, it } from 'vitest'
import { makeRepository } from '@/test/factories'
import { computeLanguageBreakdown, roundToHundred } from './language-breakdown'

function repos(language: string | null, n: number) {
  return Array.from({ length: n }, () => makeRepository({ language }))
}

describe('computeLanguageBreakdown', () => {
  it('should count repositories per language, largest first', () => {
    const result = computeLanguageBreakdown([...repos('Go', 1), ...repos('Rust', 3)])
    expect(result.layers.map((l) => [l.language, l.repositoryCount, l.percent])).toEqual([
      ['Rust', 3, 75],
      ['Go', 1, 25],
    ])
  })

  it('should merge the tail into "Other" beyond the layer limit', () => {
    const list = ['A', 'B', 'C', 'D', 'E', 'F'].flatMap((lang, i) => repos(lang, 6 - i))
    const result = computeLanguageBreakdown(list, 5)
    expect(result.layers).toHaveLength(5)
    expect(result.layers[4]).toMatchObject({ language: 'Other', repositoryCount: 3, isOther: true })
  })

  it('should keep unclassified repositories out of the percentages', () => {
    const result = computeLanguageBreakdown([...repos('Go', 2), ...repos(null, 5)])
    expect(result).toMatchObject({ classifiedCount: 2, unclassifiedCount: 5 })
    expect(result.layers[0].percent).toBe(100)
  })

  it('should return no layers for an empty list', () => {
    expect(computeLanguageBreakdown([]).layers).toEqual([])
  })
})

describe('roundToHundred', () => {
  it('should always sum to 100', () => {
    const result = roundToHundred([1, 1, 1], 3)
    expect(result.reduce((a, b) => a + b, 0)).toBe(100)
    expect(result).toEqual([34, 33, 33])
  })
})
