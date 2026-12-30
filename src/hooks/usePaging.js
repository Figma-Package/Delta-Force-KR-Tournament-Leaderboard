import { useMemo, useState } from 'react'

export const PAGE_SIZE = 10

/** 목록을 10개씩 나눕니다. pager는 <Pager>에 그대로 넘깁니다. 줄이 줄어 쪽이 사라지면 마지막 쪽을 보여줍니다. */
export function usePaging(items) {
  const [wanted, setPage] = useState(0)
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE))
  const page = Math.min(wanted, pages - 1)
  const visible = useMemo(
    () => items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
    [items, page]
  )
  return { visible, setPage, pager: { page, pages, total: items.length, setPage } }
}
