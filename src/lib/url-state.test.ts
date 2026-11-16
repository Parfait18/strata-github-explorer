import { describe, expect, it } from 'vitest'
import { buildUrlForUsername, readUsernameFromSearch } from './url-state'

describe('readUsernameFromSearch', () => {
  it('should read a valid username', () => {
    expect(readUsernameFromSearch('?user=torvalds')).toBe('torvalds')
  })

  it('should return null when the parameter is missing or invalid', () => {
    expect(readUsernameFromSearch('')).toBeNull()
    expect(readUsernameFromSearch('?user=%3Cscript%3E')).toBeNull()
    expect(readUsernameFromSearch('?user=a--b')).toBeNull()
  })
})

describe('buildUrlForUsername', () => {
  it('should set the user and keep other parameters', () => {
    expect(buildUrlForUsername('https://x.test/?ref=cv', 'octo')).toBe('/?ref=cv&user=octo')
  })

  it('should remove the user when null', () => {
    expect(buildUrlForUsername('https://x.test/?user=octo', null)).toBe('/')
  })
})
