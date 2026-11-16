import { describe, expect, it } from 'vitest'
import { GitHubApiError } from './errors'
import { toProfile, toRepository, toRepositoryList } from './mappers'

const rawUser = {
  login: 'octo',
  name: 'Octo Cat',
  avatar_url: 'https://avatars.githubusercontent.com/u/1',
  bio: '',
  location: 'Cotonou',
  company: null,
  blog: 'example.com',
  followers: 12,
  following: 3,
  public_repos: 40,
  created_at: '2012-05-01T10:00:00Z',
  html_url: 'https://github.com/octo',
  type: 'User',
}

describe('toProfile', () => {
  it('should map the fields the UI needs', () => {
    const profile = toProfile(rawUser)
    expect(profile).toMatchObject({ login: 'octo', name: 'Octo Cat', publicRepos: 40, kind: 'User' })
    expect(profile.createdAt.getUTCFullYear()).toBe(2012)
  })

  it('should turn empty strings into null', () => {
    expect(toProfile(rawUser).bio).toBeNull()
  })

  it('should add https to a bare blog domain and drop unsafe schemes', () => {
    expect(toProfile(rawUser).blog).toBe('https://example.com/')
    expect(toProfile({ ...rawUser, blog: 'javascript:alert(1)' }).blog).toBeNull()
  })

  it('should throw an UNEXPECTED error when required fields are missing', () => {
    expect(() => toProfile({ name: 'x' })).toThrow(GitHubApiError)
  })
})

describe('toRepository', () => {
  it('should default counters and prefer pushed_at for the update date', () => {
    const repo = toRepository({ id: 1, name: 'r', pushed_at: '2024-01-02T00:00:00Z', updated_at: '2020-01-01T00:00:00Z' })
    expect(repo.stars).toBe(0)
    expect(repo.isFork).toBe(false)
    expect(repo.updatedAt.getUTCFullYear()).toBe(2024)
  })

  it('should reject a list that is not an array', () => {
    expect(() => toRepositoryList({})).toThrow(GitHubApiError)
  })
})
