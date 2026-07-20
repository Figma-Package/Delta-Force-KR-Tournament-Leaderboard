import { TIER_COUNT } from '../lib/defaultData'
import { f1, f2, MOVE_LABEL, pad2 } from '../lib/format'

function tierNote(tier, promote) {
  if (tier === 0) return `하위 ${promote}명 하락`
  if (tier === TIER_COUNT - 1) return `상위 ${promote}명 승격`
  return `상위 ${promote} ↑ / 하위 ${promote} ↓`
}

function PlayerRow({ player }) {
  return (
    <div className={`row is-${player.move}`}>
      <span className="pos">{pad2(player.pos)}</span>
      <span className="who">
        <div className="nm">{player.name}</div>
        <div className="meta">
          {player.team} · {player.teamRank}위 · {player.kills}K {player.deaths}D · K/D{' '}
          {f2(player.kd)}
        </div>
      </span>
      <span className="right">
        <span className="score">{f1(player.score)}</span>
        <span className={`chip ${player.move}`}>{MOVE_LABEL[player.move]}</span>
      </span>
    </div>
  )
}

export default function TierBoard({ standings, tierNames = [] }) {
  return (
    <section>
      <div className="sec-head">
        <span className="eyebrow">현재 시즌</span>
        <h2>티어별 최종 순위</h2>
        <p>왼쪽 색 띠가 다음 시즌 이동 방향</p>
      </div>

      <div className="board">
        {standings.tiers.map((list, tier) => (
          <div key={tier} className="tier fade" style={{ animationDelay: `${tier * 60}ms` }}>
            <header>
              <span className="t-no">{tier + 1}</span>
              <span className="t-name">{tierNames[tier] ?? ''}</span>
              <span className="t-note">{tierNote(tier, standings.promote)}</span>
            </header>
            {list.map((player) => (
              <PlayerRow key={`${player.team}-${player.name}`} player={player} />
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}
