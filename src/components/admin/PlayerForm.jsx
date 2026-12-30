import { Check, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { addPlayer, updatePlayer } from '../../lib/api'
import { checkName } from '../../lib/schema'

/** 선수 이름만 받습니다. 성적은 대회 화면에서 입력합니다. player가 있으면 이름을 바꿉니다. */
export default function PlayerForm({ player, run, onSaved, onCancel, onDrop }) {
  const [name, setName] = useState(player?.name ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const entry = { name: name.trim(), ...(player && { from: player.name }) }
    const wrong = checkName(entry)
    if (wrong) return setError(wrong)
    setBusy(true)
    setError('')
    const problem = await run(
      (auth) => (player ? updatePlayer : addPlayer)(auth, entry),
      player ? '선수 이름을 바꿨습니다.' : `${entry.name} 선수를 등록했습니다.`
    )
    setBusy(false)
    if (problem) setError(problem)
    else onSaved(entry.name)
  }

  return (
    <form className="stack" onSubmit={submit}>
      <label className="field">
        선수 이름
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength="50"
          autoComplete="off"
          required
          autoFocus={!player}
        />
      </label>
      {!player && <p className="hint">팀, 등수, 킬, 데스는 대회 메뉴의 결과 입력에서 넣습니다.</p>}
      <p className="notice err" role="alert">
        {error}
      </p>
      <div className="formactions">
        {onDrop && (
          <button type="button" className="btn danger" onClick={onDrop}>
            <Trash2 /> 선수 삭제
          </button>
        )}
        <button type="button" className="btn" onClick={onCancel}>
          <X /> 취소
        </button>
        <button className="btn primary" disabled={busy || name.trim() === player?.name}>
          <Check /> {busy ? '저장 중' : player ? '저장' : '등록'}
        </button>
      </div>
    </form>
  )
}
