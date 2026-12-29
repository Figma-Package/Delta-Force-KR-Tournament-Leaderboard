import { useRef, useState } from 'react'
import { VIEW } from '../../config/constants'
import { usePlayerFilters } from '../../hooks/usePlayerFilters'
import { useRankFlip } from '../../hooks/useRankFlip'
import { TIER_OPTIONS } from '../../lib/filters'
import { f1, f2, killDeath } from '../../lib/format'
import TierBadge from '../TierBadge'
import { Avatar, Dialog, SearchIcon, Select, TrophyIcon } from '../ui'
import PlayerForm from './PlayerForm'

export default function Players({ season, seasons, players, run, onOpen }) {
  const { filters, setFilter, visible } = usePlayerFilters(players, VIEW.SEARCH)
  const [adding, setAdding] = useState(false)
  const bodyRef = useRef(null)
  useRankFlip(bodyRef, visible)

  return (
    <>
      <div className="topbar">
        <div className="search">
          <SearchIcon />
          <input
            type="search"
            placeholder="선수 이름, 팀 검색"
            aria-label="선수 이름, 팀 검색"
            value={filters.query}
            onChange={(e) => setFilter('query', e.target.value)}
          />
        </div>
        <Select
          ariaLabel="티어 필터"
          value={filters.tier}
          options={TIER_OPTIONS}
          onChange={(v) => setFilter('tier', v)}
        />
        <button type="button" className="btn primary" onClick={() => setAdding(true)}>
          선수 등록
        </button>
      </div>

      <div className="board">
        <div className="tablewrap">
          <table className="roster">
            <thead>
              <tr>
                <th>#</th>
                <th>선수</th>
                <th>팀</th>
                <th>티어</th>
                <th className="r">킬 / 데스</th>
                <th className="r">K/D</th>
                <th className="r">점수</th>
                <th className="r">참가 대회</th>
              </tr>
            </thead>
            <tbody ref={bodyRef}>
              {visible.map((p) => (
                <tr key={p.name} data-key={p.name} onClick={() => onOpen(p.name)}>
                  <td className="rank num">{p.rank}</td>
                  <td>
                    <span className="player">
                      <Avatar name={p.name} tier={p.nextTier} />
                      <button type="button" className="pname">
                        {p.name}
                      </button>
                      {season.winner.includes(p.name) && (
                        <span className="won" title="우승 분대">
                          <TrophyIcon />
                        </span>
                      )}
                    </span>
                  </td>
                  <td>{p.team}</td>
                  <td>
                    <span className="tiercell">
                      <TierBadge tier={p.nextTier} />
                    </span>
                  </td>
                  <td className="r num">{killDeath(p)}</td>
                  <td className="r num">{f2(p.kd)}</td>
                  <td className="r score num">{f1(p.score)}</td>
                  <td className="r num">{p.played}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {visible.length === 0 && (
          <p className="empty">
            {players.length === 0 ? '아직 등록한 선수가 없습니다.' : '조건에 맞는 선수가 없습니다.'}
          </p>
        )}
      </div>

      {adding && (
        <Dialog side title="선수 등록" onClose={() => setAdding(false)}>
          <PlayerForm seasons={seasons} run={run} onSaved={() => setAdding(false)} />
        </Dialog>
      )}
    </>
  )
}
