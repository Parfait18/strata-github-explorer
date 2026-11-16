/**
 * Reads the page number of rel="next" from a GitHub Link header, e.g.
 * `<https://api.github.com/user/1/repos?page=2&per_page=30>; rel="next", <...>; rel="last"`.
 *
 * Only the page number is kept: the client rebuilds the URL itself, so a
 * header can never redirect the app to another origin.
 */
export function parseNextPage(linkHeader: string | null): number | null {
  if (!linkHeader) return null
  for (const part of linkHeader.split(',')) {
    const match = part.match(/<([^>]+)>\s*;\s*rel="next"/)
    if (!match) continue
    try {
      const page = Number(new URL(match[1]).searchParams.get('page'))
      return Number.isInteger(page) && page > 0 ? page : null
    } catch {
      // A malformed URL means there is no usable next page; treat it as the last one.
      return null
    }
  }
  return null
}
