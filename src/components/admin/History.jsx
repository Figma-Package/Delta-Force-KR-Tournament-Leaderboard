import { useEffect, useState } from 'react'
import { fetchLogs, restore } from '../../lib/api'
import { stamp, toCsv } from '../../lib/format'

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  URL.revokeObjectURL(url)
}

/** 최근 변경과 되돌리기, 그리고 전체 데이터 내려받기. rows가 바뀌면 기록도 새로 읽습니다. */
export default function History({ auth, rows, run }) {
  const [logs, setLogs] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let stale = false
    fetchLogs(auth).then(
      (data) => !stale && setLogs(data.logs),
      (e) => !stale && setError(e.message)
    )
    return () => {
      stale = true
    }
  }, [auth, rows])

  async function goBack(log, newer) {
    const also = newer > 0 ? ` 그 뒤에 저장한 변경 ${newer}건도 함께 취소됩니다.` : ''
    if (!window.confirm(`"${log.action}" 이전 상태로 되돌릴까요?${also}`)) return
    setBusy(true)
    setError((await run((token) => restore(token, { id: log.id }))) ?? '')
    setBusy(false)
  }

  const today = () => new Date().toLocaleDateString('sv') // YYYY-MM-DD
  const exportCsv = () =>
    download(
      `대회결과-${today()}.csv`,
      toCsv([
        ['회차', '선수', '팀', '팀 등수', '킬', '데스'],
        ...rows.results.map((r) => [r.n, r.name, r.team, r.teamRank, r.kills, r.deaths]),
      ]),
      'text/csv'
    )

  return (
    <>
      <section className="panel round">
        <div>
          <h2>내려받기</h2>
          <p className="sub">
            엑셀 파일에는 대회 결과가, 전체 백업에는 대회 정보와 소식까지 들어 있습니다.
          </p>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={exportCsv}>
            엑셀용 CSV
          </button>
          <button
            type="button"
            className="btn"
            onClick={() =>
              download(
                `전체백업-${today()}.json`,
                JSON.stringify(rows, null, 2),
                'application/json'
              )
            }
          >
            전체 백업
          </button>
        </div>
      </section>

      <section className="panel">
        <h2>변경 기록</h2>
        <p className="notice err" role="alert">
          {error}
        </p>
        {logs === null && !error && <p className="hint">불러오는 중</p>}
        {logs?.length === 0 && <p className="hint">저장하거나 삭제하면 여기에 남습니다.</p>}
        <ul className="rows loglist">
          {logs?.map((log, i) => (
            <li key={log.id}>
              <div>
                <b>{log.action}</b>
                <span className="sub">{stamp(log.at, true)}</span>
              </div>
              <button
                type="button"
                className="btn end"
                disabled={busy}
                aria-label={`"${log.action}" 이전으로 되돌리기`}
                onClick={() => goBack(log, i)}
              >
                되돌리기
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
