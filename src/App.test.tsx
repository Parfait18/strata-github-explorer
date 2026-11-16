import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from '@/App'
import { GitHubApiError } from '@/lib/github/errors'
import { RECENT_SEARCHES_KEY } from '@/lib/recent-searches'
import { createControllableClient } from '@/test/fake-client'
import { makeProfile, makeRepository } from '@/test/factories'

function setup(url = '/') {
  window.history.replaceState(null, '', url)
  const fake = createControllableClient()
  const user = userEvent.setup()
  render(<App client={fake.client} />)
  return { ...fake, user }
}

describe('App', () => {
  it('should validate the username locally without calling GitHub', async () => {
    const { client, user } = setup()
    await user.type(screen.getByLabelText('GitHub username'), 'bad--name')
    await user.click(screen.getByRole('button', { name: 'Explore' }))

    expect(screen.getByText('A username cannot contain two hyphens in a row.')).toBeInTheDocument()
    expect(screen.getByLabelText('GitHub username')).toHaveAttribute('aria-invalid', 'true')
    expect(client.getProfile).not.toHaveBeenCalled()
  })

  it('should show a skeleton, then the profile and repositories, and update the URL', async () => {
    const { profileCalls, repoCalls, user } = setup()
    await user.type(screen.getByLabelText('GitHub username'), '@octo')
    await user.click(screen.getByRole('button', { name: 'Explore' }))

    expect(screen.getByRole('status')).toHaveTextContent('Loading octo from GitHub')
    expect(window.location.search).toBe('?user=octo')

    await act(async () => {
      profileCalls[0].resolve(makeProfile({ name: 'Octo Cat' }))
      repoCalls[0].resolve({
        repositories: [
          makeRepository({ name: 'rocket', language: 'Rust', stars: 10 }),
          makeRepository({ name: 'website', language: 'TypeScript', stars: 99 }),
        ],
        nextPage: null,
      })
    })

    expect(screen.getByRole('heading', { name: 'Octo Cat' })).toHaveFocus()
    const list = screen.getByRole('heading', { name: 'Repositories' }).closest('section')!
    expect(within(list).getAllByRole('listitem').length).toBeGreaterThanOrEqual(2)
    expect(JSON.parse(window.localStorage.getItem(RECENT_SEARCHES_KEY)!)).toEqual(['octo'])

    await user.selectOptions(screen.getByLabelText('Sort by'), 'stars')
    const names = within(list).getAllByRole('link').map((link) => link.textContent)
    expect(names[0]).toContain('website')
  })

  it('should read ?user= on load and explain a missing account', async () => {
    const { profileCalls, client } = setup('/?user=ghost')
    expect(client.getProfile).toHaveBeenCalledWith('ghost', expect.anything())

    await act(async () => profileCalls[0].reject(new GitHubApiError('NOT_FOUND', '', { status: 404 })))

    expect(screen.getByRole('alert')).toHaveTextContent('No GitHub account is named “ghost”.')
    expect(screen.getByRole('button', { name: 'Edit the username' })).toHaveFocus()
  })

  it('should show the rate limit reset time', async () => {
    const { profileCalls } = setup('/?user=octo')
    const resetAt = new Date(Date.now() + 10 * 60 * 1000)
    await act(async () => profileCalls[0].reject(new GitHubApiError('RATE_LIMITED', '', { status: 403, resetAt })))
    expect(screen.getByRole('alert')).toHaveTextContent(/resets at .*in 10 minutes/)
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })

  it('should explain an empty account', async () => {
    const { profileCalls, repoCalls } = setup('/?user=octo')
    await act(async () => {
      profileCalls[0].resolve(makeProfile({ publicRepos: 0 }))
      repoCalls[0].resolve({ repositories: [], nextPage: null })
    })
    expect(screen.getByText('octo has no public repositories yet.')).toBeInTheDocument()
  })
})
