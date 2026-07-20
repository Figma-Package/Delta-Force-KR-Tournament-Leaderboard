import { useCallback, useMemo, useState } from 'react'
import { filterPlayers, INITIAL_FILTERS } from '../lib/filters'

/**
 * 리더보드 필터 상태를 한 덩어리로 들고 있습니다.
 *
 * 상태를 개별 useState로 흩어 두면 필터가 하나 늘 때마다 App과 TopBar의
 * 프롭이 함께 늘어납니다. 객체 하나 + 범용 setFilter로 두면 필터를 추가해도
 * 바뀌는 곳은 lib/filters.js와 드롭다운 한 줄뿐입니다.
 */
export function usePlayerFilters(players, view) {
  const [filters, setFilters] = useState(INITIAL_FILTERS)

  const setFilter = useCallback((key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }, [])

  const reset = useCallback(() => setFilters(INITIAL_FILTERS), [])

  const visible = useMemo(() => filterPlayers(players, view, filters), [players, view, filters])

  return { filters, setFilter, reset, visible }
}
