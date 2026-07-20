import { useEffect, useRef, useState } from 'react'

export default function DataEditor({ data, onPublish, onReset }) {
  const [draft, setDraft] = useState(() => JSON.stringify(data, null, 2))
  const [status, setStatus] = useState({ text: '', kind: '' })
  const [href, setHref] = useState(window.location.href)
  const dirty = useRef(false)

  // 주소가 바뀌어 새 데이터가 들어오면 편집기도 따라갑니다.
  // 단, 사용자가 고치는 중이라면 덮어쓰지 않습니다.
  useEffect(() => {
    if (!dirty.current) setDraft(JSON.stringify(data, null, 2))
    setHref(window.location.href)
  }, [data])

  function publish() {
    let parsed
    try {
      parsed = JSON.parse(draft)
    } catch (e) {
      setStatus({ text: `JSON 문법 오류 — ${e.message}`, kind: 'err' })
      return
    }
    const problem = onPublish(parsed)
    if (problem) {
      setStatus({ text: problem, kind: 'err' })
      return
    }
    dirty.current = false
    setHref(window.location.href)
    setStatus({ text: '주소에 담았습니다. 이 링크를 그대로 공유하세요.', kind: 'ok' })
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setStatus({ text: '주소를 복사했습니다.', kind: 'ok' })
    } catch {
      setStatus({ text: '복사에 실패했습니다. 주소창에서 직접 복사해 주세요.', kind: 'err' })
    }
  }

  function reset() {
    dirty.current = false
    onReset()
    setHref(window.location.href)
    setStatus({ text: '기본 데이터로 되돌렸습니다.', kind: 'ok' })
  }

  return (
    <section className="editor">
      <div className="sec-head">
        <span className="eyebrow">데이터</span>
        <h2>URL에 기록 담기</h2>
        <p>서버 없음 · 주소창이 곧 데이터베이스</p>
      </div>

      <label htmlFor="data-json">
        아래 JSON을 고치고 <b>링크 만들기</b>를 누르면, 그 결과가 통째로 담긴 주소가 만들어집니다.
        그 주소만 공유하면 상대도 같은 성적표를 봅니다.
      </label>

      <textarea
        id="data-json"
        spellCheck="false"
        value={draft}
        onChange={(e) => {
          dirty.current = true
          setDraft(e.target.value)
        }}
      />

      <div className="btns">
        <button className="primary" onClick={publish}>
          링크 만들기
        </button>
        <button onClick={copy}>주소 복사</button>
        <button onClick={reset}>기본 데이터로</button>
        {status.text && <span className={`status ${status.kind}`}>{status.text}</span>}
      </div>

      <div className="urlout">{href}</div>
    </section>
  )
}
