import { useEffect, useState } from 'react'
import { usePaging } from '../../hooks/usePaging'
import { fetchLogs, restore } from '../../lib/api'
import { stamp, toCsv } from '../../lib/format'
import { Pager } from '../ui'

const NONE = []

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
  const { visible, pager } = usePaging(logs ?? NONE)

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

      <p className="notice err" role="alert">
        {error}
      </p>
      <section className="board">
        <header className="boardhead">
          <h2>
            변경 기록 <span className="num">{logs?.length}</span>
          </h2>
        </header>
        {logs === null && !error && <p className="empty">불러오는 중</p>}
        {logs?.length === 0 && <p className="empty">저장하거나 삭제하면 여기에 남습니다.</p>}
        {visible.length > 0 && (
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>변경 내용</th>
                  <th>일시</th>
                  <th className="r">관리</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((log) => (
                  <tr key={log.id}>
                    <td className="wide">
                      <b>{log.action}</b>
                    </td>
                    <td className="num">{stamp(log.at, true)}</td>
                    <td>
                      <div className="rowactions">
                        <button
                          type="button"
                          className="btn"
                          disabled={busy}
                          aria-label={`"${log.action}" 이전으로 되돌리기`}
                          onClick={() => goBack(log, logs.indexOf(log))}
                        >
                          되돌리기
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
