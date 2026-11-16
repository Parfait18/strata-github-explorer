# Strata: a GitHub profile explorer

Look up any GitHub user and read their public work layer by layer: profile, repositories and the
languages they are written in. Built for the **Synent Technologies web development internship,
Task 6: API Integration Project**.

> Strata is an independent project. It reads public data from the GitHub REST API and is not
> affiliated with GitHub.

## Features

- **Search any username.** The input is checked against GitHub's username rules before any
  request, so a typo never costs one of the 60 hourly requests.
- **Profile panel:** avatar, name, bio, location, company, website, followers, following, public
  repositories, join date and a link to the profile on GitHub.
- **Repository list** with sorting (recently updated, most stars, name), a language filter, a text
  filter on name, description and topics, a forks toggle, and **Load more** pagination driven by
  the `Link` header.
- **Language core sample.** The share of each primary language is drawn as layers of a drill core,
  with a matching text legend for screen readers.
- **Loading state** with skeletons that mirror the final layout, so nothing jumps.
- **Error handling** with a typed error per case: unknown user (404), rate limit (403/429, with the
  reset time read from `x-ratelimit-reset`), offline or blocked network, timeout (10 s, through
  `AbortController`), GitHub server error and unreadable responses. Empty accounts and filters
  that match nothing have their own states.
- **Cancellation.** Starting a new search aborts the requests of the previous one.
- **Shareable URLs.** The current user lives in `?user=`, so a result can be shared and the
  browser's back and forward buttons move between searches.
- **Recent searches** saved in `localStorage`, validated on every read and capped at six.
- **Light and dark themes**, following the system setting until the visitor picks one.
- **Remaining quota** shown in the header, read from the `x-ratelimit-*` headers.

## Tech stack

| Tool | Role |
|---|---|
| [React 19](https://react.dev) and TypeScript | UI and type safety |
| Native `fetch` | All API calls (no HTTP library) |
| [Tailwind CSS v4](https://tailwindcss.com) | Utility classes and design tokens |
| [shadcn/ui](https://ui.shadcn.com) | Button, Input, Label, NativeSelect, Switch, Skeleton, Alert, Badge |
| [Geologica](https://fontsource.org/fonts/geologica) (Fontsource) | Self-hosted variable font |
| [Lucide](https://lucide.dev) | Icons |
| [Vite](https://vite.dev) | Dev server and production build |
| [Vitest](https://vitest.dev) and Testing Library | Unit and component tests |

## Getting started

Requires Node.js 20 or later. No API token is needed (and none should ever be added: anything
shipped to the browser is public).

```bash
npm install
npm run dev       # http://localhost:5174
```

| Command | What it does |
|---|---|
| `npm run dev` | Starts the dev server with hot reload on port 5174 |
| `npm test` | Runs the test suite once |
| `npm run test:watch` | Runs the tests in watch mode |
| `npm run build` | Type-checks and builds the production site into `dist/` |
| `npm run preview` | Serves `dist/` on port 4174 with the production security headers |
| `npm run lint` | Lints with oxlint |

Try `?user=torvalds` or `?user=sindresorhus`. Without a token, GitHub allows 60 requests per hour
per IP address, and each search uses two.

## Project structure

```
.
├── index.html
├── public/favicon.svg
├── src/
│   ├── main.tsx                     # Entry: applies the theme, mounts <App>
│   ├── App.tsx                      # Composition: routes state to the views
│   ├── index.css                    # Tokens, shadcn theme mapping, core sample styles
│   ├── lib/
│   │   ├── github/                  # API layer, no React
│   │   │   ├── client.ts            # fetch, timeout, abort, error mapping, pagination
│   │   │   ├── errors.ts            # GitHubApiError and its codes
│   │   │   ├── mappers.ts           # Raw JSON to domain types, with validation
│   │   │   ├── link-header.ts       # rel="next" parsing
│   │   │   ├── username.ts          # GitHub username rules
│   │   │   └── types.ts             # Profile, Repository, RateLimit
│   │   ├── repo-filters.ts          # Sort and filter (pure)
│   │   ├── language-breakdown.ts    # Language shares (pure)
│   │   ├── recent-searches.ts       # localStorage history, validated
│   │   ├── url-state.ts             # ?user= read and write
│   │   └── format.ts                # Numbers, dates, relative time
│   ├── hooks/
│   │   ├── useGitHubUser.ts         # Load profile + repos, abort, retry, load more
│   │   ├── useUsernameRoute.ts      # URL and history sync
│   │   ├── useRecentSearches.ts
│   │   └── useTheme.ts
│   ├── components/
│   │   ├── explorer/                # Search, profile, core sample, repositories, states
│   │   ├── layout/                  # Header, footer, logo mark
│   │   └── ui/                      # shadcn/ui components
│   └── test/                        # Test setup, factories, controllable fake client
├── docs/SPECIFICATION.md            # Requirements, API usage, architecture, design, security
├── vercel.json                      # Security headers for production
└── vite.config.ts                   # Also applies the headers to `vite preview`
```

## Documentation

The full specification is in [`docs/SPECIFICATION.md`](docs/SPECIFICATION.md): functional
requirements, API usage and error mapping, architecture, design tokens with measured contrast
ratios, security, accessibility, responsive behaviour and testing.

## Deployment

Strata is a static site. On Vercel, import the repository and keep the defaults: build command
`npm run build`, output directory `dist`. `vercel.json` adds the Content-Security-Policy and the
other security headers. Run `npm run build && npm run preview` first to test the production build
under the same policy.

## Author

**Parfait Ahouanto**, [github.com/Parfait18](https://github.com/Parfait18)

## License

[MIT](LICENSE)
