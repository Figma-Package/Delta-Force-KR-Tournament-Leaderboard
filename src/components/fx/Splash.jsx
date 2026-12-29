import { useCallback, useEffect, useRef, useState } from 'react'

const SEEN_KEY = 'splash-seen'
const FADE = 240
const IMPORT_LIMIT = 2400 // 3D 묶음이 이보다 늦으면 기다리지 않습니다.
const TOTAL_LIMIT = 5000

// 저장소가 막힌 브라우저에서는 매번 보여 줄 뿐, 멈추지 않습니다.
function wasSeen() {
  try {
    return sessionStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}
function markSeen() {
  try {
    sessionStorage.setItem(SEEN_KEY, '1')
  } catch {
    // 다음에 한 번 더 보일 뿐입니다.
  }
}

/** 첫 방문에만 나오는 3D 로딩. 누르거나 Enter·Esc로 건너뜁니다. */
export default function Splash({ ready }) {
  // playing → leaving(구멍으로 페이지가 보임) 또는 fading → done
  const [phase, setPhase] = useState(() => (wasSeen() ? 'done' : 'playing'))
  const hostRef = useRef(null)
  const sceneRef = useRef(null)
  const readyRef = useRef(ready)

  const fade = useCallback(() => setPhase((now) => (now === 'done' ? now : 'fading')), [])

  useEffect(() => {
    readyRef.current = ready
    if (ready) sceneRef.current?.release()
  }, [ready])

  const done = phase === 'done'
  useEffect(() => {
    if (done) markSeen()
  }, [done])

  useEffect(() => {
    if (phase !== 'fading') return
    const timer = setTimeout(() => setPhase('done'), FADE)
    return () => clearTimeout(timer)
  }, [phase])

  useEffect(() => {
    if (done) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      fade()
      return
    }

    let cancelled = false
    const importTimer = setTimeout(() => {
      if (!sceneRef.current) fade()
    }, IMPORT_LIMIT)
    const totalTimer = setTimeout(fade, TOTAL_LIMIT - FADE - 60)
    // 데이터가 늦어도 구멍을 지나는 장면까지 제한 시간 안에 끝냅니다.
    const releaseTimer = setTimeout(() => sceneRef.current?.release(), TOTAL_LIMIT - 1300)

    import('./splashScene')
      .then(({ createSplashScene }) => {
        if (cancelled) return
        sceneRef.current = createSplashScene(hostRef.current, {
          onLeave: () => setPhase((now) => (now === 'playing' ? 'leaving' : now)),
          onDone: () => setPhase('done'),
        })
        if (readyRef.current) sceneRef.current.release()
      })
      .catch(() => {
        if (!cancelled) fade()
      })

    const onKeyDown = (event) => {
      if (event.key !== 'Enter' && event.key !== 'Escape') return
      event.preventDefault()
      fade()
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      cancelled = true
      clearTimeout(importTimer)
      clearTimeout(totalTimer)
      clearTimeout(releaseTimer)
      window.removeEventListener('keydown', onKeyDown)
      sceneRef.current?.dispose()
      sceneRef.current = null
    }
  }, [done, fade])

  if (done) return null

  return (
    <div className="splash" data-phase={phase} onClick={fade}>
      <div ref={hostRef} className="splashscene" aria-hidden="true" />
      <div className="splashbar">
        <p role="status">{ready ? '순위를 불러왔습니다' : '순위를 불러오는 중'}</p>
        <button type="button">건너뛰기</button>
      </div>
    </div>
  )
}
