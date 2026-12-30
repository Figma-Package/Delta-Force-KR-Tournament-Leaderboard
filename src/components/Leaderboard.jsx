import { ArrowLeft } from 'lucide-react'
import clsx from 'clsx'
import { useRef } from 'react'
import { useRankFlip } from '../hooks/useRankFlip'
import { MOVE, MOVE_LABEL, TOP_RANK } from '../config/constants'
import { f1, f2 } from '../lib/format'
import TierBadge from './TierBadge'
import { Avatar, MoveMark, TrophyIcon } from './ui'

/** 표 머리. 열을 늘릴 때 thead를 손대지 않도록 목록으로 둡니다. */
const COLUMNS = [
  { key: 'rank', label: '#' },
  { key: 'player', label: '선수' },
  { key: 'tier', label: '티어' },
  { key: 'score', label: '점수' },
  { key: 'kd', label: '킬 / 데스', align: 'c' },
  { key: 'ratio', label: 'K/D', align: 'r' },
  { key: 'move', label: '다음 시즌', align: 'c' },
]

/** 승격·강등을 적용한 뒤의 티어를 보여주고, 움직인 선수만 원래 티어를 함께 답니다. */
function TierCell({ p }) {
  return (
    <span className="tiercell">
      <TierBadge tier={p.nextTier} />
      {p.move === MOVE.HOLD ? (
        <span className="tierpos">#{p.tierPos}</span>
      ) : (
        <span className={clsx('tierfrom', p.move)}>
          <ArrowLeft className="arrow-ico" size={12} strokeWidth={2.5} />
          {p.tier + 1}티어
        </span>
      )}
    </span>
  )
}

/** 지난 대회보다 순위가 몇 칸 움직였는지. 첫 대회나 그대로인 선수는 비웁니다. */
function RankChange({ p }) {
  const by = p.previousRank === null ? 0 : p.previousRank - p.rank
  if (by === 0) return null
  const move = by > 0 ? MOVE.UP : MOVE.DOWN
  return (
    <span className={clsx('rankchange', move)}>
      <MoveMark move={move} />
      {Math.abs(by)}
      <span className="sr">{by > 0 ? '계단 상승' : '계단 하락'}</span>
    </span>
  )
}

function Row({ p, won, topScore, onOpen }) {
  return (
    <tr
      className={`is-${p.move}`}
      data-key={p.name}
      data-rank={p.rank}
      onClick={() => onOpen(p.name)}
    >
      <td className={clsx('rank num', p.rank <= TOP_RANK && 'top')}>
        {p.rank}
        <RankChange p={p} />
      </td>
      <td>
        <div className="player">
          <Avatar name={p.name} tier={p.nextTier} />
          <button type="button" className="pname">
            {p.name}
          </button>
          {won && (
            <span className="won" title="우승 분대">
              <TrophyIcon />
              <span className="sr">우승 분대</span>
            </span>
          )}
        </div>
      </td>
      <td>
        <TierCell p={p} />
      </td>
      <td className="score num">
        {f1(p.score)}
        {/* 1위 점수를 가득 찬 길이로 둔 막대 */}
        <span className="scorebar" style={{ '--fill': topScore > 0 ? p.score / topScore : 0 }} />
      </td>
      <td className="c kd num" title={`${p.round.kills}킬 ${p.round.deaths}데스`}>
        <span className="k">{p.round.kills}</span>
        <span className="slash">/</span>
        <span className="d">{p.round.deaths}</span>
      </td>
      <td className="r ratio num">{f2(p.round.kd)}</td>
      <td className={clsx('c movecell', p.move)}>
        <span className="moveinner">
          <MoveMark move={p.move} />
          {MOVE_LABEL[p.move]}
        </span>
      </td>
    </tr>
  )
}

export default function Leaderboard({ players, topScore, winner, onOpen }) {
  const bodyRef = useRef(null)
  useRankFlip(bodyRef, players)

  return (
    <div className="board ranking">
      <div className="tablewrap">
        <table className="roster">
          <thead>
            <tr>
              {COLUMNS.map((col) => (
                <th key={col.key} className={col.align}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={bodyRef}>
            {players.map((p) => (
              <Row
                key={p.name}
                p={p}
                topScore={topScore}
                won={winner.includes(p.name)}
                onOpen={onOpen}
              />
            ))}
          </tbody>
        </table>
      </div>
      {players.length === 0 && <p className="empty">조건에 맞는 선수가 없습니다.</p>}
    </div>
  )
}
