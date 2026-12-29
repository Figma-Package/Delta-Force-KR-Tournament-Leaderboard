import { useLayoutEffect, useRef } from 'react'

/**
 * 순위가 바뀌면 행이 옛 자리에서 새 자리로 미끄러지게 합니다.
 * 필터나 검색으로 목록 자체가 달라진 때는 움직이지 않습니다.
 */
export function useRankFlip(bodyRef, order) {
  const previous = useRef(new Map())

  useLayoutEffect(() => {
    const next = new Map()
    for (const row of bodyRef.current?.rows ?? []) next.set(row.dataset.key, row.offsetTop)

    const before = previous.current
    previous.current = next
    if (next.size !== before.size || [...next.keys()].some((key) => !before.has(key))) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    for (const row of bodyRef.current?.rows ?? []) {
      const dy = before.get(row.dataset.key) - next.get(row.dataset.key)
      if (dy)
        row.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], {
          duration: 480,
          easing: 'cubic-bezier(0.77, 0, 0.175, 1)',
        })
    }
  }, [bodyRef, order])
}
