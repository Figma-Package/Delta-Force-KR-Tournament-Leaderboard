import { f1, f2, MOVE_LABEL } from '../lib/format'
import Avatar from './Avatar'
import { ArrowLeft, MoveMark } from './icons'

function Row({ p }) {
  return (
    <tr className={`is-${p.move}`}>
      <td className={`rank num${p.rank <= 3 ? ' top' : ''}`}>{p.rank}</td>
      <td>
        <div className="player">
          <Avatar name={p.name} tier={p.nextTier} />
          <span className="pname">
            {p.name}
            <span className="pteam">
              {p.team} {p.teamRank}위
            </span>
          </span>
        </div>
      </td>
      <td>
        {/* 승격·강등을 적용한 뒤의 티어를 보여주고, 움직인 선수만 원래 티어를 함께 답니다. */}
        <span className="tiercell">
          <span className={`tierdot t${p.nextTier}`} />
          {p.nextTier + 1}티어
          {p.move === 'hold' ? (
            <span className="tierpos">#{p.tierPos}</span>
          ) : (
            <span className={`tierfrom ${p.move}`}>
              <ArrowLeft />
              {p.tier + 1}티어
            </span>
          )}
        </span>
      </td>
      <td className="score num">{f1(p.score)}</td>
      <td className="c kd num" title={`${p.kills}킬 ${p.deaths}데스`}>
        <span className="k">{p.kills}</span>
        <span className="slash">/</span>
        <span className="d">{p.deaths}</span>
      </td>
      <td className="r ratio num">{f2(p.kd)}</td>
      <td className={`c movecell ${p.move}`}>
        <span className="moveinner">
          <MoveMark move={p.move} />
          {MOVE_LABEL[p.move]}
        </span>
      </td>
    </tr>
  )
}

export default function Leaderboard({ players }) {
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
              <th className="c">킬 / 데스</th>
              <th className="r">K/D</th>
              <th className="c">다음 시즌</th>
            </tr>
          </thead>
          <tbody>
            {players.map((p) => (
              <Row key={`${p.team}-${p.name}`} p={p} />
            ))}
          </tbody>
        </table>
      </div>
      {players.length === 0 && <p className="empty">조건에 맞는 선수가 없습니다.</p>}
    </div>
  )
}
