import { f1, f2, killDeath } from '../lib/format'
import TierBadge from './TierBadge'
import { Avatar } from './ui'

/** 상위 3명의 시상대. 순위 표보다 먼저 읽히는 자리입니다. */
export default function Hero({ standings, onOpen }) {
  return (
    <section className="hero">
      <h1 className="sr">대회 리그 랭킹</h1>
      <ol className="podium">
        {standings.players.slice(0, 3).map((p) => (
          <li key={p.name} className={`place p${p.rank}`}>
            <span className="placenum">{p.rank}</span>
            <Avatar name={p.name} tier={p.nextTier} />
            <strong>
              <button type="button" onClick={() => onOpen(p.name)}>
                {p.name}
              </button>
            </strong>
            <span className="placeteam">
              {p.team} <TierBadge tier={p.nextTier} />
            </span>
            <dl>
              <div className="placescore">
                <dt>점수</dt>
                <dd>{f1(p.score)}</dd>
              </div>
              <div>
                <dt>K/D</dt>
                <dd>{f2(p.round.kd)}</dd>
              </div>
              <div>
                <dt>킬 / 데스</dt>
                <dd>{killDeath(p.round)}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ol>
    </section>
  )
}
