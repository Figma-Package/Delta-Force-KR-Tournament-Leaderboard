import { useMemo, useState } from 'react'
import { usePaging } from '../../hooks/usePaging'
import { useUnsaved } from '../../hooks/useUnsaved'
import { addNotice, removeNotice, updateNotice } from '../../lib/api'
import { stamp } from '../../lib/format'
import { checkNotice } from '../../lib/schema'
import { HtmlEditor, Pager } from '../ui'

function NoticeForm({ notice, run, setDirty, onDone, onSaved }) {
  const [body, setBody] = useState(notice.body ?? '')
  const [touched, setTouched] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useUnsaved(touched, setDirty)

  async function submit(e) {
    e.preventDefault()
    const title = new FormData(e.currentTarget).get('title').trim()
    const entry = { ...notice, title, body: body.trim() }
    const wrong = checkNotice(entry)
    if (wrong) return setError(wrong)
    setBusy(true)
    setError('')
    const problem = await run((auth) => (notice.id ? updateNotice : addNotice)(auth, entry))
    setBusy(false)
    if (problem) setError(problem)
    else onSaved()
  }

  return (
    <form className="stack" onSubmit={submit} onInput={() => setTouched(true)}>
      <div className="panel stack">
        <h2>{notice.id ? '소식 수정' : '소식 쓰기'}</h2>
        <label className="field">
          제목
          <input
            name="title"
            defaultValue={notice.title}
            maxLength="100"
            autoComplete="off"
            required
            autoFocus
          />
        </label>
        <div className="field">
          내용
          <HtmlEditor value={body} onChange={setBody} label="내용" />
        </div>
      </div>
      <div className="savebar">
        <p className="notice err" role="alert">
          {error}
        </p>
        <button
          type="button"
          className="btn"
          onClick={() => {
            if (!touched || window.confirm('입력한 내용을 버리고 나갈까요?')) onDone()
          }}
        >
          취소
        </button>
        <button className="btn primary" disabled={busy}>
          {busy ? '저장 중' : notice.id ? '변경 저장' : '소식 올리기'}
        </button>
      </div>
    </form>
  )
}

export default function Notices({ notices, run, setDirty }) {
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')
  const newest = useMemo(() => [...notices].reverse(), [notices])
  const { visible, setPage, pager } = usePaging(newest)

  if (editing)
    return (
      <NoticeForm
        notice={editing}
        run={run}
        setDirty={setDirty}
        onDone={() => setEditing(null)}
        onSaved={() => {
          if (!editing.id) setPage(0)
          setEditing(null)
        }}
      />
    )

  async function drop(notice) {
    if (!window.confirm(`"${notice.title}" 소식을 삭제할까요?`)) return
    setError((await run((auth) => removeNotice(auth, notice.id))) ?? '')
  }

  return (
    <>
      <p className="notice err" role="alert">
        {error}
      </p>
      <section className="board">
        <header className="boardhead">
          <h2>
            전체 <span className="num">{notices.length}</span>
          </h2>
          <button type="button" className="btn primary" onClick={() => setEditing({})}>
            소식 쓰기
          </button>
        </header>
        {notices.length === 0 ? (
          <p className="empty">대회 일정이나 규칙 변경을 올리면 공개 화면의 소식에 나옵니다.</p>
        ) : (
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>제목</th>
                  <th>등록일</th>
                  <th className="r">관리</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((notice) => (
                  <tr key={notice.id}>
                    <td className="wide">
                      <button type="button" className="pname" onClick={() => setEditing(notice)}>
                        {notice.title}
                      </button>
                    </td>
                    <td className="num">{stamp(notice.createdAt)}</td>
                    <td>
                      <div className="rowactions">
                        <button
                          type="button"
                          className="btn"
                          aria-label={`"${notice.title}" 수정`}
                          onClick={() => setEditing(notice)}
                        >
                          수정
                        </button>
                        <button
                          type="button"
                          className="btn danger"
                          aria-label={`"${notice.title}" 삭제`}
                          onClick={() => drop(notice)}
                        >
                          삭제
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager {...pager} />
      </section>
    </>
  )
}
