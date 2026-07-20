import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_DATA } from '../lib/defaultData'
import { decode, encode, validate } from '../lib/urlCodec'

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
 */
export function useHashData() {
  const [state, setState] = useState(readHash)

  useEffect(() => {
    const onChange = () => setState(readHash())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const publish = useCallback((next) => {
    const problem = validate(next)
    if (problem) return problem
    // 해시를 바꾸면 hashchange가 돌면서 상태가 따라옵니다.
    window.location.hash = encode(next)
    setState({ data: next, error: null })
    return null
  }, [])

  const reset = useCallback(() => {
    window.location.hash = ''
    setState({ data: DEFAULT_DATA, error: null })
  }, [])

  return { data: state.data, error: state.error, publish, reset }
}
