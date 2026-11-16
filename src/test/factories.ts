import type { Profile, Repository } from '@/lib/github/types'

let nextId = 1

export function makeRepository(overrides: Partial<Repository> = {}): Repository {
  const id = nextId++
  return {
    id,
    name: `repo-${id}`,
    description: null,
    url: `https://github.com/octo/repo-${id}`,
    language: 'TypeScript',
    stars: 0,
    forks: 0,
    isFork: false,
    isArchived: false,
    updatedAt: new Date('2024-01-01T00:00:00Z'),
    topics: [],
    ...overrides,
  }
}

export function makeProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    login: 'octo',
    name: 'Octo Cat',
    avatarUrl: 'https://avatars.githubusercontent.com/u/1',
    bio: 'Builds small tools.',
    location: 'Cotonou',
    company: null,
    blog: null,
    followers: 1200,
    following: 4,
    publicRepos: 2,
    createdAt: new Date('2012-05-01T00:00:00Z'),
    profileUrl: 'https://github.com/octo',
    kind: 'User',
    ...overrides,
  }
}
