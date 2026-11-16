import { describe, expect, it } from 'vitest'
import { parseNextPage } from './link-header'

describe('parseNextPage', () => {
  it('should return the page of rel="next"', () => {
    const header =
      '<https://api.github.com/user/1/repos?sort=pushed&per_page=30&page=3>; rel="next", ' +
      '<https://api.github.com/user/1/repos?sort=pushed&per_page=30&page=9>; rel="last"'
    expect(parseNextPage(header)).toBe(3)
  })

  it('should return null when there is no next link', () => {
    expect(parseNextPage('<https://api.github.com/user/1/repos?page=1>; rel="prev"')).toBeNull()
  })

  it('should return null when the header is missing or malformed', () => {
    expect(parseNextPage(null)).toBeNull()
    expect(parseNextPage('<not a url>; rel="next"')).toBeNull()
    expect(parseNextPage('<https://api.github.com/x?page=abc>; rel="next"')).toBeNull()
  })
})
