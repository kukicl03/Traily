import { queryOptions } from '@tanstack/react-query'
import { api } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import type { AuthorProfile, TopAuthor } from '../../types/api'

/** Best rated authors (API.md §6). */
export const topAuthorsQuery = (limit: number) =>
  queryOptions({
    queryKey: queryKeys.authors.top(limit),
    queryFn: ({ signal }) => api.get<TopAuthor[]>('/authors/top', { limit }, signal),
  })

/** Public profile (API.md §6). Answers 404 for a hiker: only authors and admins have one. */
export const authorQuery = (id: number) =>
  queryOptions({
    queryKey: queryKeys.authors.detail(id),
    queryFn: ({ signal }) => api.get<AuthorProfile>(`/authors/${id}`, undefined, signal),
  })
