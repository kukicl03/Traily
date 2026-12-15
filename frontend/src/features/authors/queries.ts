import { queryOptions } from '@tanstack/react-query'
import { api } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import type { AuthorProfile } from '../../types/api'

/** Public profile (API.md §6). Answers 404 for a hiker: only authors and admins have one. */
export const authorQuery = (id: number) =>
  queryOptions({
    queryKey: queryKeys.authors.detail(id),
    queryFn: ({ signal }) => api.get<AuthorProfile>(`/authors/${id}`, undefined, signal),
  })
