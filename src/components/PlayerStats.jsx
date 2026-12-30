import { f1, f2, killDeath } from '../lib/format'
import { playerHistory } from '../lib/league'
import TierBadge from './TierBadge'
import { Avatar, TrophyIcon } from './ui'

/** 선수 한 명의 누적 스탯, 우승 기록, 대회별 성적. 공개 모달과 관리자 상세가 함께 씁니다. */
export default function PlayerStats({ player, seasons }) {
  const history = playerHistory(seasons, player.name).reverse()
  const wins = history.filter((h) => h.won)
  const stats = [
    ['점수', f1(player.score)],
    ['K/D', f2(player.kd)],
    ['킬', player.kills],
    ['데스', player.deaths],
    ['참가 대회', history.length],
  ]

  return (
    <>
      <div className="idcard">
        <Avatar name={player.name} tier={player.nextTier} />
        <div>
          <strong>{player.name}</strong>
          <span className="tiercell">
            {player.team} <TierBadge tier={player.nextTier} />
          </span>
        </div>
        <p className="idrank">
          <b>{player.rank}</b>위
        </p>
      </div>

      {wins.length > 0 && (
        <ul className="titles">
          {wins.map(({ season }) => (
            <li key={season.id}>
              <TrophyIcon size={14} /> {season.label ?? season.id} 우승
            </li>
          ))}
        </ul>
      )}

      <dl className="stats">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <section>
        <h3>대회 기록</h3>
        <ol className="history">
          {history.map((h) => (
            <li key={h.season.id} className={h.won ? 'champion' : undefined}>
              <div>
                <b>{h.season.label ?? h.season.id}</b>
                <span className="sub">
                  {h.team} {h.teamRank}등, 통합 {h.rank}위
                </span>
              </div>
              <span className="num">{killDeath(h)}</span>
              <span className="num histkd">{f2(h.kd)}</span>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
