import { describe, expect, it } from 'vitest'
import { describeUsernameProblem, isValidUsername, normalizeUsername } from './username'

describe('isValidUsername', () => {
  it.each(['torvalds', 'sindresorhus', 'a', 'octo-cat', 'A1-b2-C3', 'x'.repeat(39)])(
    'should accept %s',
    (username) => expect(isValidUsername(username)).toBe(true),
  )

  it.each(['', '-start', 'end-', 'two--hyphens', 'has space', 'dot.name', 'x'.repeat(40), '../etc', 'ünï'])(
    'should reject "%s"',
    (username) => expect(isValidUsername(username)).toBe(false),
  )
})

describe('normalizeUsername', () => {
  it('should trim spaces and drop a leading @', () => {
    expect(normalizeUsername('  @torvalds ')).toBe('torvalds')
  })
})

describe('describeUsernameProblem', () => {
  it('should return null when the username is valid', () => {
    expect(describeUsernameProblem('octo-cat')).toBeNull()
  })

  it.each([
    ['', 'Enter a GitHub username.'],
    ['x'.repeat(40), 'GitHub usernames are 39 characters at most.'],
    ['john.doe', 'Use only letters, digits and single hyphens.'],
    ['-john', 'A username cannot start or end with a hyphen.'],
    ['jo--hn', 'A username cannot contain two hyphens in a row.'],
  ])('should explain what is wrong with "%s"', (username, message) => {
    expect(describeUsernameProblem(username)).toBe(message)
  })
})
