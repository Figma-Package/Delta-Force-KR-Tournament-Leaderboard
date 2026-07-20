import { useEffect, useState } from 'react'
import { DEFAULT_DATA } from '../data/seasons'
import { decode, encode } from '../lib/urlCodec'
import { validate } from '../lib/schema'

/** 주소 해시를 읽어 데이터로 바꿉니다. 실패하면 이유와 함께 기본 데이터로 되돌립니다. */
function readHash() {
  const hash = window.location.hash.replace(/^#/, '')
  if (!hash) return { data: DEFAULT_DATA, error: null }
  try {
    const parsed = decode(hash)
    const problem = validate(parsed)
    if (problem) throw new Error(problem)
    return { data: parsed, error: null }
  } catch (e) {
    return {
      data: DEFAULT_DATA,
      error: `주소의 데이터를 읽지 못해 기본 데이터로 되돌렸습니다 — ${e.message}`,
    }
  }
}

/**
 * 이 앱의 저장소는 주소창입니다. 해시가 진실의 원천이고,
 * 뒤로 가기·링크 붙여넣기 모두 hashchange로 동일하게 처리됩니다.
 * 읽기 전용입니다 — 데이터를 바꾸려면 src/data/seasons.js를 고칩니다.
 */
export function useHashData() {
  const [state, setState] = useState(readHash)

  // 빈 주소로 들어와도 데이터가 실려 있게 만듭니다.
  // replaceState라 뒤로 가기 기록은 늘지 않습니다.
  useEffect(() => {
    if (!window.location.hash.replace(/^#/, '')) {
      window.history.replaceState(null, '', `#${encode(state.data)}`)
    }
  }, [state.data])

  useEffect(() => {
    const onChange = () => setState(readHash())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return { data: state.data, error: state.error }
}
