# Strata: specification

| | |
|---|---|
| Project | Synent Technologies web development internship, Task 6 (API Integration Project) |
| Author | Parfait Ahouanto |
| Version | 1.0.0 |
| Status | Delivered |

## 1. Context and objective

Task 6 asks for a page that fetches and displays data from a public API with the Fetch API, with
data displayed dynamically, a loading state and error handling. The suggested APIs are weather,
quotes and GitHub.

Strata answers the brief with the **GitHub REST API**, used without authentication. A visitor
enters a username and reads that person's public work: profile, repositories and languages.

- **Audience:** recruiters, developers and students who want a quick, readable picture of what
  someone builds in public.
- **Primary job:** turn a username into a clear summary in a few seconds, and explain precisely
  what to do when that is not possible (typo, quota, network).

## 2. Functional requirements

| ID | Requirement | Where |
|---|---|---|
| F1 | The visitor searches a username. It is validated against GitHub's rules (1 to 39 characters, letters, digits and single hyphens, no leading or trailing hyphen) before any request. A leading `@` is accepted. | `SearchForm.tsx`, `lib/github/username.ts` |
| F2 | The profile shows avatar, name, login, bio, location, company, website, followers, following, public repositories, join date and a link to the profile. | `ProfilePanel.tsx` |
| F3 | The repository list shows name, description, topics, language, stars, forks, last push, and fork and archived badges. Each row links to the repository. | `RepositoryRow.tsx` |
| F4 | Repositories can be sorted by most recent update, most stars, or name. | `lib/repo-filters.ts` |
| F5 | Repositories can be filtered by language (including "no language") and by text matched against name, description and topics. Forks are hidden by default and can be shown. | `RepositoryToolbar.tsx`, `lib/repo-filters.ts` |
| F6 | "Load more" fetches the next page of 30, using the `Link` header to know whether one exists. Duplicates across pages are dropped. | `useGitHubUser.ts`, `lib/github/link-header.ts` |
| F7 | A language breakdown of the user's own repositories is drawn as a core sample, with a text legend carrying the same data. | `CoreSample.tsx`, `lib/language-breakdown.ts` |
| F8 | While loading, skeletons mirror the final layout. | `ExplorerSkeleton.tsx` |
| F9 | Each failure has its own message and recovery action (see section 3.3). | `error-copy.ts`, `ExplorerError.tsx` |
| F10 | Empty states: an account without public repositories, filters that match nothing (with "Reset filters", or "Show forks" when every loaded repository is a fork). | `RepositorySection.tsx` |
| F11 | Starting a new search aborts the in-flight requests of the previous one. | `useGitHubUser.ts` |
| F12 | The current user is kept in `?user=`. Links are shareable; back and forward move between searches. Invalid values in the URL are ignored. | `useUsernameRoute.ts`, `lib/url-state.ts` |
| F13 | The last six successful searches are kept in `localStorage`, validated on read, and can be cleared. | `useRecentSearches.ts`, `lib/recent-searches.ts` |
| F14 | Light and dark themes follow the system until the visitor chooses one, which is remembered. | `useTheme.ts` |
| F15 | The header shows the remaining request quota and when it resets. | `SiteHeader.tsx` |

**Out of scope.** Authenticated requests (they would need a token, which must never ship to the
browser; a server-side proxy would be the right place), private repositories, and language shares
by bytes (one extra request per repository, see 3.2).

## 3. API usage

### 3.1 Endpoints

| Call | Endpoint | When |
|---|---|---|
| Profile | `GET https://api.github.com/users/{username}` | Each search, in parallel with the first page |
| Repositories | `GET https://api.github.com/users/{username}/repos?sort=pushed&per_page=30&page={n}` | Each search (page 1) and each "Load more" |

Requests send only `Accept: application/vnd.github+json`. It is a CORS-safelisted header, so every
call is a simple request with no preflight. No token, cookie or custom header is sent.

### 3.2 Decisions forced by the API

- **Sorting by stars is done in the browser.** The endpoint sorts by `created`, `updated`,
  `pushed` or `full_name` only. Strata fetches by most recent push, then sorts and filters what is
  loaded. The summary line says how many repositories are loaded out of the public total, so the
  partial view is never hidden.
- **Languages are counted per repository, not per byte.** Bytes would need
  `/repos/{owner}/{repo}/languages` once per repository, which would exhaust the 60-request quota
  in a single search.
- **The `Link` header only provides a page number.** The client extracts `page` from `rel="next"`
  and rebuilds the URL itself, so a header can never point the app at another origin.

### 3.3 Error mapping

All failures become a `GitHubApiError` with a `code`. A request cancelled by the app (new search)
stays a native `AbortError` and is ignored silently by design: it is not a failure.

| Situation | Detection | Code | Message (title) | Action |
|---|---|---|---|---|
| Username breaks GitHub's rules | Local check, no request | `INVALID_USERNAME` | Inline field error, e.g. "A username cannot contain two hyphens in a row." | Fix the field |
| Unknown user | HTTP 404 | `NOT_FOUND` | No GitHub account is named “x”. | Edit the username (focuses the field) |
| Quota used up | HTTP 403 with `x-ratelimit-remaining: 0`, or HTTP 429 | `RATE_LIMITED` | The hourly limit of GitHub requests is used up. Body gives the reset time from `x-ratelimit-reset` (or `retry-after`). | Try again |
| Forbidden for another reason | HTTP 403 with quota left, other 4xx | `UNEXPECTED` | GitHub sent an answer Strata cannot read. | Try again |
| GitHub down | HTTP 5xx | `SERVER` | GitHub is having trouble right now. | Try again |
| Offline / blocked | `fetch` rejects with `TypeError` | `NETWORK` | "You are offline." when `navigator.onLine` is false, otherwise "GitHub could not be reached." | Try again |
| Too slow | No answer within 10 s (`AbortController` timer) | `TIMEOUT` | GitHub took too long to answer. | Try again |
| Malformed body | Invalid JSON or missing required fields | `UNEXPECTED` | GitHub sent an answer Strata cannot read. | Try again |

A failure while loading more pages keeps the repositories already loaded and shows the message
under the list, with a "Try loading again" button.

## 4. Architecture

```
components  ──>  hooks  ──>  lib/github (client)  ──>  fetch
    │              │
    └──────────────┴──>  lib (pure helpers: filters, breakdown, URL, storage, format)
```

- **`lib/github`** knows HTTP and GitHub, not React. `createGitHubClient` takes `fetchFn`,
  `timeoutMs` and an `onRateLimit` callback as options (dependency injection), so tests replace the
  network without global mocks. Raw JSON goes through mappers that validate its shape and return
  domain types (`Profile`, `Repository`) with app-friendly names.
- **Hooks** hold state. `useGitHubUser` is a reducer with four states (`idle`, `loading`, `error`,
  `success`) so impossible combinations (data and error at once) cannot be represented. It owns the
  `AbortController` of each search.
- **Components** render state and forward intents. `App` receives an optional client, which the
  component tests use to drive every state.
- **Pure helpers** (`repo-filters`, `language-breakdown`, `url-state`, `recent-searches`, `format`)
  have no DOM dependency and are unit tested directly.

TanStack Query was considered and not used: one query per search, no cache sharing between views
and an explicit cancellation rule are simpler as one reducer.

## 5. Design

### 5.1 Direction

The product reads a developer's work the way a geologist reads a drill core: one look at the layers
tells you what something is made of. The core sample is the single memorable element. It stands
beside the headline on the home view (lying on its side on phones), and becomes the real language
breakdown once a profile loads. Every language keeps the same texture in the core, its legend and
the repository rows. Everything around it stays quiet: one typeface, flat surfaces, hairline rules
and lists rather than a grid of cards.

Strata does not imitate GitHub's look: no GitHub logo, colours or language colour table. The
footer credits the data source and states the independence.

### 5.2 Colour tokens

| Token | Light | Dark | Role |
|---|---|---|---|
| `limestone` / background | `#EEF0EA` | `#101716` | Page |
| `paper` / card | `#FBFCF9` | `#17201E` | Lists, fields, panels |
| `basalt` / foreground | `#17211F` | `#E3E9E4` | Text, core casing |
| `shale` / muted foreground | `#4A5753` | `#9DABA5` | Secondary text |
| `malachite` / primary | `#0B6650` | `#5FC9A6` | Links, primary buttons, focus ring |
| `cinnabar` / destructive | `#A8281E` | `#FF8A7A` | Errors only |
| `rule` / border | `#D3D8CF` | `#2A3532` | Dividers |
| input border | `#77827C` | `#66736E` | Field outlines |

Core layers (`--stratum-1` to `--stratum-5`, `--stratum-other`): malachite, ochre `#D9A62E`, lapis
`#3A55A0`, jasper `#A6473A`, olivine `#7F9160` and a grey for "Other". Each layer also has a
texture (horizontal lines, dots, diagonals, cross-hatch, vertical lines, fine dots), so no layer
relies on hue alone, and layers are separated by 3 px gaps.

Measured WCAG 2.x contrast ratios:

| Text or element | Background | Ratio | Level |
|---|---|---|---|
| Foreground, light | limestone / paper | 14.36 / 16.01 | AAA |
| Muted, light | limestone / paper | 6.58 / 7.34 | AA (AAA on paper) |
| Primary (links), light | limestone / paper | 6.03 / 6.73 | AA |
| Primary button text, light | malachite | 6.60 | AA |
| Destructive, light | limestone / paper | 6.12 / 6.83 | AA |
| Input border, light (non-text) | limestone / paper | 3.47 / 3.87 | AA (3:1) |
| Foreground, dark | background / card | 14.74 / 13.51 | AAA |
| Muted, dark | background / card | 7.61 / 6.98 | AA, AAA on background |
| Primary, dark | background / card | 8.99 / 8.24 | AAA |
| Primary button text, dark | `#5FC9A6` | 8.20 | AAA |
| Destructive, dark | card | 7.27 | AAA |
| Input border, dark (non-text) | card | 3.36 | AA (3:1) |

### 5.3 Typography

One variable family, **Geologica**, self-hosted through Fontsource. Its sharpness axis (`SHRP`)
cuts the rounded corners of the letters into facets, like split stone, and is used as the display
voice.

| Utility | Weight | Sharpness | Use |
|---|---|---|---|
| `type-display` | 760 | 100 | Home headline, profile name |
| `type-heading` | 650 | 60 | Section headings, repository names, counts |
| body | 400 | 0 | Running text, kept under about 75 characters per line |

Numbers use tabular figures (`tabular` utility) so counts line up.

### 5.4 Components

shadcn/ui components are used as generated by the CLI (`radix-nova` style): Button, Input, Label,
NativeSelect, Switch, Skeleton, Alert and Badge. The Strata tokens are mapped onto the shadcn CSS
variables (`--primary`, `--card`, `--ring`, …) in `src/index.css`, so components take the identity
without being restyled one by one.

The Radix-based Select was replaced by **NativeSelect**: its scroll lock injects a `<style>` element
at runtime, which the strict `style-src 'self'` policy blocks. Native menus are also the most
usable option on phones.

### 5.5 Motion

One orchestrated moment: when a core sample appears, its layers settle from the bottom up, one
after the other (clip-path reveal, 520 ms, 70 ms stagger). The loading skeleton pulses. Everything
else responds only to the visitor's actions. `prefers-reduced-motion` disables all of it.

## 6. Security

| Measure | Implementation |
|---|---|
| No token in the client | Requests are unauthenticated. A token in front-end code would be public. |
| Input validation | Usernames are checked against GitHub's rules before being placed in a request path. Values from `?user=` and `localStorage` go through the same check; anything else is ignored. |
| No HTML injection | API data is rendered as React text. `dangerouslySetInnerHTML` is never used. |
| Safe links | The profile website is kept only if it parses as an `http(s)` URL (`javascript:` and `data:` are dropped). External links use `target="_blank"` with `rel="noopener noreferrer"`. |
| Untrusted pagination | Only the page number is read from the `Link` header; the request URL is rebuilt from the fixed API origin. |
| Validated payloads | Mappers check the shape of every response and turn anything unexpected into an `UNEXPECTED` error instead of rendering `undefined`. |
| Content-Security-Policy | `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https://avatars.githubusercontent.com; connect-src 'self' https://api.github.com; font-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; upgrade-insecure-requests`. No `unsafe-inline`, no `unsafe-eval`. Fonts are self-hosted. |
| Other headers | HSTS (two years), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` disabling camera, microphone, geolocation and payment, `Cross-Origin-Opener-Policy: same-origin`. Avatars load with `referrerpolicy="no-referrer"`. |
| Single source | Headers are declared once in `vercel.json` and applied by `vite.config.ts` to `vite preview`, so the production policy is tested locally. |
| No silent failures | Every `catch` either maps the error, logs a warning (storage unavailable) or rethrows. |

## 7. Accessibility

- Landmarks (`header`, `main`, `footer`, `nav` for recent searches), a skip link, and a single `h1`
  in every state (visually hidden once a profile is shown).
- The search form has `role="search"` and a label. Validation errors are linked with
  `aria-describedby` and flagged with `aria-invalid`.
- Loading is announced through `role="status"`; errors through `role="alert"`. After a successful
  search, focus moves to the profile name. After an error, focus moves to its recovery button.
- The core sample drawing is `aria-hidden`; its ordered legend gives each language, the number of
  repositories and the percentage.
- Icon-only controls have accessible names. Counts expose the exact value in a `title`.
- Visible focus on every control (2 px ring in the primary colour). Colour is never the only
  carrier of information (textures in the core, text labels everywhere).

## 8. Responsive behaviour

Mobile first, checked at 360, 390 and 1440 px with no horizontal overflow.

| Width | Layout |
|---|---|
| < 640 px | Single column. The home core sample lies horizontally above the headline. Filters stack. |
| ≥ 640 px | Language and sort selects sit side by side. Suggestions wrap on one line. |
| ≥ 768 px | The compact search and recent searches share a row. |
| ≥ 1024 px | Home: headline and standing core sample side by side. Results: a 20 rem profile column (sticky) next to the repository list; filters on one row. |

## 9. Testing

89 tests (Vitest, jsdom, Testing Library), run with `npm test`.

| Area | What is covered |
|---|---|
| `lib/github/client` | URL and headers, every HTTP error mapping (404, 403 with and without quota, 429 with `retry-after`, 5xx), network failure, invalid JSON, timeout with fake timers, caller abort passing through, quota reporting, `Link` pagination |
| `lib/github` helpers | Username rules and messages, `Link` parsing, payload mapping and URL sanitising |
| Pure helpers | Sorting, filtering, language list, breakdown with "Other" and rounding to 100, URL state, recent searches (validation, cap, corrupted storage), formatting |
| `useGitHubUser` | Parallel load, abort on username change, typed error and retry, load more with de-duplication, load-more failure keeping data |
| `error-copy` | Copy and action for every code, rate-limit reset time, offline wording |
| `App` | Local validation without a request, skeleton then profile, URL update, focus, recent search saved, sorting; `?user=` on load, 404, rate limit, empty account |

Beyond the automated tests, the production build was checked under `vite preview` (same headers
as production) with real searches, a real 404, "Load more", filters and sorting, plus loading,
rate-limit, offline and empty states simulated by request interception, with no CSP violation
reported.
