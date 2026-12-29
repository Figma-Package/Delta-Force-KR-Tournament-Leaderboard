import { useEffect, useRef } from 'react'

/** 첫 화면 아트 위의 불티. 장식이라 실패하면 조용히 비워 둡니다. */
export default function HeroScene() {
  const hostRef = useRef(null)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let scene
    let cancelled = false
    import('./emberScene')
      .then(({ createEmberScene }) => {
        if (!cancelled) scene = createEmberScene(hostRef.current)
      })
      .catch(() => {})
    return () => {
      cancelled = true
      scene?.dispose()
    }
  }, [])

  return <div ref={hostRef} className="embers" aria-hidden="true" />
}
