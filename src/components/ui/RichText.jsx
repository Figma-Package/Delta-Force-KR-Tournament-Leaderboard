import { useLayoutEffect, useRef } from 'react'
import { toFragment } from '../../lib/richText'

/** 저장된 HTML을 허용한 태그만 걸러 보여줍니다. */
export default function RichText({ html }) {
  const ref = useRef(null)
  useLayoutEffect(() => ref.current.replaceChildren(toFragment(html)), [html])
  return <div className="prose" ref={ref} />
}
