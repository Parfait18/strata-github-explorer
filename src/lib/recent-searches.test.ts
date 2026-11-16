import { describe, expect, it, vi } from 'vitest'
import {
  addRecentSearch,
  loadRecentSearches,
  RECENT_SEARCHES_KEY,
  RECENT_SEARCHES_LIMIT,
  sanitizeRecentSearches,
  saveRecentSearches,
} from './recent-searches'

describe('sanitizeRecentSearches', () => {
  it('should keep only valid, unique usernames, capped', () => {
    const many = Array.from({ length: 10 }, (_, i) => `user${i}`)
    expect(sanitizeRecentSearches(['ok', 42, '<img>', 'OK', 'a--b', ...many])).toEqual(
      ['ok', ...many].slice(0, RECENT_SEARCHES_LIMIT),
    )
  })

  it('should return an empty list for anything that is not an array', () => {
    expect(sanitizeRecentSearches({ user: 'x' })).toEqual([])
  })
})

describe('addRecentSearch', () => {
  it('should move an existing username to the front, ignoring case', () => {
    expect(addRecentSearch(['a', 'Octo', 'b'], 'octo')).toEqual(['octo', 'a', 'b'])
  })
})

describe('loadRecentSearches', () => {
  it('should round-trip through localStorage', () => {
    saveRecentSearches(['torvalds', 'sindresorhus'])
    expect(loadRecentSearches()).toEqual(['torvalds', 'sindresorhus'])
  })

  it('should drop a corrupted entry and warn', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    window.localStorage.setItem(RECENT_SEARCHES_KEY, '{not json')
    expect(loadRecentSearches()).toEqual([])
    expect(window.localStorage.getItem(RECENT_SEARCHES_KEY)).toBeNull()
    expect(warn).toHaveBeenCalled()
  })

  it('should filter values that were tampered with', () => {
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(['ok', 'javascript:alert(1)']))
    expect(loadRecentSearches()).toEqual(['ok'])
  })
})
