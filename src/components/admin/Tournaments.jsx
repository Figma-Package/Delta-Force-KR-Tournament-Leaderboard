import { useState } from 'react'
import { usePaging } from '../../hooks/usePaging'
import { removeTournament, saveTournament } from '../../lib/api'
import { day } from '../../lib/format'
import { findIssues, upcomingOf } from '../../lib/league'
import { checkTournament, MAX_PROMOTE } from '../../lib/schema'
import { DEFAULT_PROMOTE } from '../../config/constants'
import { Dialog, Pager, Select } from '../ui'
import RoundForm from './RoundForm'

const PROMOTES = Array.from({ length: MAX_PROMOTE + 1 }, (_, n) => ({
  value: n,
  label: n === 0 ? '이동 없음' : `티어마다 ${n}명`,
}))

function InfoForm({ round, run, onSaved }) {
  const [promote, setPromote] = useState(round.promote ?? DEFAULT_PROMOTE)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const info = {
      n: round.n,
      label: form.get('label').trim(),
      heldOn: form.get('heldOn') || null,
      promote,
      video: form.get('video').trim() || null,
    }
    const wrong = checkTournament(info)
    if (wrong) return setError(wrong)
    setBusy(true)
    const problem = await run((auth) => saveTournament(auth, info))
    setBusy(false)
    if (problem) setError(problem)
    else onSaved()
  }

  return (
    <form className="stack" onSubmit={submit}>
      <label className="field">
        대회 이름
        <input name="label" defaultValue={round.label} maxLength="50" autoComplete="off" required />
      </label>
      <div className="pair">
        <label className="field">
          날짜
          <input name="heldOn" type="date" defaultValue={round.heldOn ?? ''} />
        </label>
        <div className="field">
          승격·강등 인원
          <Select
            ariaLabel="승격·강등 인원"
            value={promote}
            options={PROMOTES}
            onChange={setPromote}
          />
        </div>
      </div>
      <label className="field">
        다시보기 주소
        <input name="video" type="url" defaultValue={round.video ?? ''} placeholder="https://" />
      </label>
      <p className="hint">
        날짜와 다시보기는 비워 둘 수 있습니다. 공개 화면의 대회 메뉴에 표시됩니다.
      </p>
      <p className="notice err" role="alert">
        {error}
      </p>
      <button className="btn primary" disabled={busy}>
        {busy ? '저장 중' : '저장'}
      </button>
    </form>
  )
}

/** 대회 일정과 결과. setDirty는 입력 중에 메뉴를 옮기면 한 번 묻도록 바깥에 알립니다. */
export default function Tournaments({ rows, seasons, run, setDirty }) {
  const [info, setInfo] = useState(null)
  const [entering, setEntering] = useState(null)
  const [error, setError] = useState('')

  const played = rows.results.length > 0 ? seasons : []
  const rounds = [...played, ...upcomingOf(rows)].reverse()
  const last = rounds[0]?.n ?? 0
  const enterable = played.length + 1
  const { visible, setPage, pager } = usePaging(rounds)

  if (entering)
    return (
      <RoundForm
        key={entering.n}
        round={entering}
        seasons={seasons}
        run={run}
        setDirty={setDirty}
        onDone={() => setEntering(null)}
      />
    )

  async function drop(round) {
    if (!window.confirm(`${round.label}와 이 대회 결과를 모두 삭제할까요?`)) return
    setError((await run((auth) => removeTournament(auth, round.n))) ?? '')
  }

  return (
    <>
      <p className="notice err" role="alert">
        {error}
      </p>
      <section className="board">
        <header className="boardhead">
          <h2>
            전체 <span className="num">{rounds.length}</span>
          </h2>
          <button
            type="button"
            className="btn primary"
            onClick={() => setInfo({ n: last + 1, label: `${last + 1}회 대회` })}
          >
            {last + 1}회 대회 등록
          </button>
        </header>
        {rounds.length === 0 ? (
          <p className="empty">아직 대회가 없습니다. 대회를 등록하면 결과를 입력할 수 있습니다.</p>
        ) : (
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>대회</th>
                  <th>상태</th>
                  <th>날짜</th>
                  <th className="r">참가</th>
                  <th className="r">승격·강등</th>
                  <th className="r">관리</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((round) => {
                  const issues = round.standings ? findIssues(round) : []
                  return (
                    <tr key={round.n}>
                      <td className="wide">
                        <b>{round.label}</b>
                        {issues.length > 0 && (
                          <ul className="issues">
                            {issues.map((text) => (
                              <li key={text}>{text}</li>
                            ))}
                          </ul>
                        )}
                      </td>
                      <td>
                        <span className={round.standings ? 'chip' : 'chip soon'}>
                          {round.standings ? '결과 등록' : '예정'}
                        </span>
                      </td>
                      <td className="num">{round.heldOn ? day(round.heldOn) : '미정'}</td>
                      <td className="r num">
                        {round.standings
                          ? `${round.teams.length}팀 ${round.records.length}명`
                          : '–'}
                      </td>
                      <td className="r num">{round.promote ?? DEFAULT_PROMOTE}명</td>
                      <td>
                        <div className="rowactions">
                          {round.n <= enterable && (
                            <button
                              type="button"
                              className={round.standings ? 'btn' : 'btn primary'}
                              aria-label={`${round.label} ${round.standings ? '결과 수정' : '결과 입력'}`}
                              onClick={() => setEntering(round)}
                            >
                              {round.standings ? '결과 수정' : '결과 입력'}
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn"
                            aria-label={`${round.label} 정보 수정`}
                            onClick={() => setInfo(round)}
                          >
                            정보 수정
                          </button>
                          {round.n === last && (
                            <button
                              type="button"
                              className="btn danger"
                              aria-label={`${round.label} 삭제`}
                              onClick={() => drop(round)}
                            >
                              삭제
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pager {...pager} />
      </section>

      {info && (
        <Dialog title={info.n > last ? '대회 등록' : '대회 정보'} onClose={() => setInfo(null)}>
          <InfoForm
            round={info}
            run={run}
            onSaved={() => {
              if (info.n > last) setPage(0)
              setInfo(null)
            }}
          />
        </Dialog>
      )}
    </>
  )
}
