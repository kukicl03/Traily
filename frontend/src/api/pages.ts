import type { PageParams, Paginated } from '../types/api'

/** The Engine's maximum page size (backend utils/pagination.py, API.md §1). */
export const MAX_PER_PAGE = 100

/**
 * Every item of a paginated list, in server order. For the user's own lists (favourites, followed
 * trails, crossings): one request for up to 100 items, and figures counted from them are complete.
 */
export async function loadAll<T extends { id: number }>(load: (page: PageParams) => Promise<Paginated<T>>): Promise<T[]> {
  const first = await load({ page: 1, per_page: MAX_PER_PAGE })
  const pages = Math.ceil(first.total / MAX_PER_PAGE)
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pages - 1) }, (_, i) => load({ page: i + 2, per_page: MAX_PER_PAGE })),
  )
  // A row added between two requests can move another one onto the next page.
  return [...new Map([first, ...rest].flatMap((p) => p.items).map((item) => [item.id, item])).values()]
}
