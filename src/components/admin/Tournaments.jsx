import { useState } from 'react'
import { useFeedback } from '../../hooks/useFeedback'
import { usePaging } from '../../hooks/usePaging'
import { removeTournament, saveTournament } from '../../lib/api'
import { day } from '../../lib/format'
import { findIssues, upcomingOf } from '../../lib/league'
import { checkTournament, MAX_PROMOTE } from '../../lib/schema'
import { DEFAULT_PROMOTE } from '../../config/constants'
import { DateSelect, Dialog, Pager, Select } from '../ui'
import RoundForm from './RoundForm'

const PROMOTES = Array.from({ length: MAX_PROMOTE + 1 }, (_, n) => ({
  value: n,
  label: n === 0 ? '이동 없음' : `티어마다 ${n}명`,
}))

function InfoForm({ round, run, onSaved, onCancel, onDrop }) {
  const [promote, setPromote] = useState(round.promote ?? DEFAULT_PROMOTE)
  const [heldOn, setHeldOn] = useState(round.heldOn ?? null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const info = {
      n: round.n,
      label: form.get('label').trim(),
      heldOn,
      promote,
      video: form.get('video').trim() || null,
    }
    const wrong = checkTournament(info)
    if (wrong) return setError(wrong)
    setBusy(true)
    const problem = await run(
      (auth) => saveTournament(auth, info),
      `${info.label} 정보를 저장했습니다.`
    )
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
      <div className="field">
        날짜
        <DateSelect ariaLabel="날짜" value={heldOn} onChange={setHeldOn} />
      </div>
      <div className="field">
        승격·강등 인원
        <Select
          ariaLabel="승격·강등 인원"
          value={promote}
          options={PROMOTES}
          onChange={setPromote}
        />
      </div>
      <label className="field">
        다시보기 주소
        <input name="video" type="url" defaultValue={round.video ?? ''} placeholder="https://" />
      </label>
      <p className="hint">
        날짜는 미정으로, 다시보기는 빈칸으로 둘 수 있습니다. 공개 화면의 대회 메뉴에 표시됩니다.
      </p>
      <p className="notice err" role="alert">
        {error}
      </p>
      <div className="formactions">
        {onDrop && (
          <button type="button" className="btn danger" onClick={onDrop}>
            대회 삭제
          </button>
        )}
        <button type="button" className="btn" onClick={onCancel}>
          취소
        </button>
        <button className="btn primary" disabled={busy}>
          {busy ? '저장 중' : '저장'}
        </button>
      </div>
    </form>
  )
}

/** 대회 일정과 결과. setDirty는 입력 중에 메뉴를 옮기면 한 번 묻도록 바깥에 알립니다. */
export default function Tournaments({ everyone, rows, seasons, run, setDirty }) {
  const [info, setInfo] = useState(null)
  const [entering, setEntering] = useState(null)
  const { ask, notify } = useFeedback()

  const played = rows.results.length > 0 ? seasons : []
  const rounds = [...played, ...upcomingOf(rows)].reverse()
  const last = rounds[0]?.n ?? 0
  const enterable = played.length + 1
  const { visible, setPage, pager } = usePaging(rounds)

  /** 뒤 대회의 티어가 앞 대회 결과로 정해지므로 마지막 대회부터만 지웁니다. */
  async function drop(round) {
    if (round.n !== last)
      return notify(`마지막 대회인 ${rounds[0].label}부터 삭제할 수 있습니다.`, true)
    const sure = await ask({
      title: '대회를 삭제할까요?',
      body: `${round.label}의 정보와 결과가 모두 삭제됩니다. 등록한 선수는 남습니다.`,
      action: '삭제',
      danger: true,
    })
    if (!sure) return
    const problem = await run(
      (auth) => removeTournament(auth, round.n),
      `대회를 삭제했습니다: ${round.label}`
    )
    if (problem) return
    setInfo(null)
    setEntering(null)
  }

  if (entering)
    return (
      <RoundForm
        key={entering.n}
        round={entering}
        seasons={seasons}
        everyone={everyone}
        run={run}
        setDirty={setDirty}
        onDone={() => setEntering(null)}
        onDrop={() => drop(entering)}
      />
    )

  return (
    <>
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
                          <button
                            type="button"
                            className="btn danger"
                            aria-label={`${round.label} 삭제`}
                            onClick={() => drop(round)}
                          >
                            삭제
                          </button>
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
            onCancel={() => setInfo(null)}
            onDrop={info.n <= last ? () => drop(info) : undefined}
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
