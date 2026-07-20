import { f1, f2, MOVE_LABEL } from '../lib/format'

function Row({ p, tierNames }) {
  const total = p.kills + p.deaths
  const killPct = total ? (p.kills / total) * 100 : 50

  return (
    <tr className={`is-${p.move}`}>
      <td className={`rank num${p.rank <= 3 ? ' top' : ''}`}>{p.rank}</td>
      <td>
        <div className="player">
          <span className={`avatar t${p.tier}`} aria-hidden="true">
            {[...p.name][0]}
          </span>
          <span className="pname">
            {p.name}
            <span className="pteam">
              {p.team} {p.teamRank}위
            </span>
          </span>
        </div>
      </td>
      <td>
        <span className="tiercell">
          <span className={`tierdot t${p.tier}`} />
          {p.tier + 1}티어 {tierNames[p.tier] ?? ''}
          <span style={{ color: 'var(--ink-3)' }}>#{p.tierPos}</span>
        </span>
      </td>
      <td className="score num">{f1(p.score)}</td>
      <td className="c num">{f2(p.kd)}</td>
      <td>
        <div className="kdbar">
          <span className="bar" title={`${p.kills}킬 ${p.deaths}데스`}>
            <span className="k" style={{ width: `${killPct}%` }}>
              {p.kills}킬
            </span>
            <span className="d" style={{ width: `${100 - killPct}%` }}>
              {p.deaths}데스
            </span>
          </span>
          <span className="kdpct">{Math.round(killPct)}%</span>
        </div>
      </td>
      <td className={`c movecell ${p.move}`}>{MOVE_LABEL[p.move]}</td>
    </tr>
  )
}

export default function Leaderboard({ players, tierNames }) {
  return (
    <div className="board">
      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>선수</th>
              <th>티어</th>
              <th>점수</th>
              <th className="c">K/D</th>
              <th className="r">킬 · 데스</th>
              <th className="c">다음 시즌</th>
            </tr>
          </thead>
          <tbody>
            {players.map((p) => (
              <Row key={`${p.team}-${p.name}`} p={p} tierNames={tierNames} />
            ))}
          </tbody>
        </table>
      </div>
      {players.length === 0 && <p className="empty">조건에 맞는 선수가 없습니다.</p>}
    </div>
  )
}
