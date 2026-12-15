import { useRef, useState } from 'react'

/** Page of a list inside a longer page: a page change returns the reader to the top of that list. */
export function usePagedList() {
  const [page, setPage] = useState(1)
  const top = useRef<HTMLDivElement>(null)
  const changePage = (next: number) => {
    setPage(next)
    top.current?.focus({ preventScroll: true })
    top.current?.scrollIntoView({ block: 'start' })
  }
  return { page, changePage, top }
}
