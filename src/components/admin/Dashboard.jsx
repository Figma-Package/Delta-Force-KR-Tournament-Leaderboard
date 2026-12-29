import { f1, f2, killDeath } from '../../lib/format'
import { findIssues } from '../../lib/league'
import { TrophyIcon } from '../ui'

const RECENT = 8
const TOP = 5

export default function Dashboard({ season, standings, onOpen, onFix }) {
  const { players, totals } = standings
  const issues = findIssues(season)
  const recent = season.records.slice(-RECENT).reverse()
  const stats = [
    ['선수', players.length],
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
            대회로 이동
          </button>
        </section>
      )}
      <section className="winnercard">
        <h2>
          <TrophyIcon size={20} /> 우승 분대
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

      <section className="panel">
        <h2>상위 {TOP}명</h2>
        <ol className="rows">
          {players.slice(0, TOP).map((p) => (
            <li key={p.name}>
              <span className="num pos">{p.rank}</span>
              <button type="button" className="pname" onClick={() => onOpen(p.name)}>
                {p.name}
              </button>
              <span className="sub">{p.team}</span>
              <span className="num end">{f1(p.score)}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="panel">
        <h2>최근 저장한 결과</h2>
        {recent.length === 0 ? (
          <p className="hint">대회 결과를 입력하면 여기에 표시됩니다.</p>
        ) : (
          <ul className="rows">
            {recent.map((r) => (
              <li key={r.name}>
                <button type="button" className="pname" onClick={() => onOpen(r.name)}>
                  {r.name}
                </button>
                <span className="sub">
                  {r.team} {r.teamRank}등
                </span>
                <span className="num end">{killDeath(r)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
