import { ArrowRight } from 'lucide-react'
import { f1, f2, killDeath } from '../../lib/format'
import { findIssues } from '../../lib/league'
import { TrophyIcon } from '../ui'

const RECENT = 10
const TOP = 10

export default function Dashboard({ season, registered, standings, onOpen, onFix }) {
  const { players, totals } = standings
  const issues = findIssues(season)
  const recent = season.records.slice(-RECENT).reverse()
  const stats = [
    ['등록 선수', registered],
    ['이번 대회 참가', season.records.length],
    ['누적 킬', totals.kills],
    ['리그 K/D', f2(totals.leagueKd)],
  ]

  return (
    <div className="dash">
      {issues.length > 0 && (
        <section className="panel round todo">
          <div>
            <h2>확인할 것</h2>
            <ul className="issues">
              {issues.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          </div>
          <button type="button" className="btn" onClick={onFix}>
            대회로 이동 <ArrowRight />
          </button>
        </section>
      )}
      <section className="winnercard">
        <h2>
          <TrophyIcon size={16} /> 우승 분대
        </h2>
        {season.winner.length > 0 ? (
          <ul>
            {season.winner.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        ) : (
          <p>{season.label} 1등 팀 선수를 등록하면 여기에 표시됩니다.</p>
        )}
      </section>

      <dl className="stats">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <section className="board">
        <header className="boardhead">
          <h2>상위 {TOP}명</h2>
        </header>
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>선수</th>
                <th>팀</th>
                <th className="r">점수</th>
              </tr>
            </thead>
            <tbody>
              {players.slice(0, TOP).map((p) => (
                <tr key={p.name}>
                  <td className="rank num">{p.rank}</td>
                  <td>
                    <button type="button" className="pname" onClick={() => onOpen(p.name)}>
                      {p.name}
                    </button>
                  </td>
                  <td>{p.team}</td>
                  <td className="r score num">{f1(p.score)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="board">
        <header className="boardhead">
          <h2>최근 저장한 결과</h2>
        </header>
        {recent.length === 0 ? (
          <p className="empty">대회 결과를 입력하면 여기에 표시됩니다.</p>
        ) : (
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>선수</th>
                  <th>팀</th>
                  <th className="r">팀 등수</th>
                  <th className="r">킬 / 데스</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((r) => (
                  <tr key={r.name}>
                    <td>
                      <button type="button" className="pname" onClick={() => onOpen(r.name)}>
                        {r.name}
                      </button>
                    </td>
                    <td>{r.team}</td>
                    <td className="r num">{r.teamRank}등</td>
                    <td className="r num">{killDeath(r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
