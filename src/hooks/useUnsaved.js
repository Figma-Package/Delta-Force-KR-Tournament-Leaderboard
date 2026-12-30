import { useEffect } from 'react'

/** 저장하지 않은 입력이 있으면 창을 닫을 때 묻고, 메뉴를 옮길 때도 묻도록 바깥(setDirty)에 알립니다. */
export function useUnsaved(touched, setDirty) {
  useEffect(() => {
    setDirty(touched)
    if (!touched) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => {
      window.removeEventListener('beforeunload', warn)
      setDirty(false)
    }
  }, [touched, setDirty])
}
