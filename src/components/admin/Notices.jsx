import { useState } from 'react'
import { addNotice, removeNotice, updateNotice } from '../../lib/api'
import { stamp } from '../../lib/format'
import { checkNotice } from '../../lib/schema'
import { Dialog } from '../ui'

function NoticeForm({ notice, run, onSaved }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const entry = { ...notice, title: form.get('title').trim(), body: form.get('body').trim() }
    const wrong = checkNotice(entry)
    if (wrong) return setError(wrong)
    setBusy(true)
    const problem = await run((auth) => (notice.id ? updateNotice : addNotice)(auth, entry))
    setBusy(false)
    if (problem) setError(problem)
    else onSaved()
  }

  return (
    <form className="stack" onSubmit={submit}>
      <label className="field">
        제목
        <input
          name="title"
          defaultValue={notice.title}
          maxLength="100"
          autoComplete="off"
          required
        />
      </label>
      <label className="field">
        내용
        <textarea name="body" defaultValue={notice.body} rows="10" maxLength="5000" required />
      </label>
      <p className="notice err" role="alert">
        {error}
      </p>
      <button className="btn primary" disabled={busy}>
        {busy ? '저장 중' : notice.id ? '변경 저장' : '소식 올리기'}
      </button>
    </form>
  )
}

export default function Notices({ notices, run }) {
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')

  async function drop(notice) {
    if (!window.confirm(`"${notice.title}" 소식을 삭제할까요?`)) return
    setError((await run((auth) => removeNotice(auth, notice.id))) ?? '')
  }

  return (
    <>
      <p className="notice err" role="alert">
        {error}
      </p>
      <div className="actions">
        <button type="button" className="btn primary" onClick={() => setEditing({})}>
          소식 쓰기
        </button>
      </div>
      {notices.length === 0 ? (
        <p className="panel hint">대회 일정이나 규칙 변경을 올리면 공개 화면의 소식에 나옵니다.</p>
      ) : (
        <ul className="cards">
          {[...notices].reverse().map((notice) => (
            <li key={notice.id} className="panel round">
              <div>
                <h2>{notice.title}</h2>
                <p className="sub">{stamp(notice.createdAt)}</p>
              </div>
              <div className="actions">
                <button type="button" className="btn" onClick={() => setEditing(notice)}>
                  수정
                </button>
                <button type="button" className="btn danger" onClick={() => drop(notice)}>
                  삭제
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <Dialog
          side
          title={editing.id ? '소식 수정' : '소식 쓰기'}
          onClose={() => setEditing(null)}
        >
          <NoticeForm notice={editing} run={run} onSaved={() => setEditing(null)} />
        </Dialog>
      )}
    </>
  )
}
