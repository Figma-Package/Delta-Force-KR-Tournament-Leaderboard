import { useRef, useState } from 'react'
import { VIEW } from '../../config/constants'
import { usePaging } from '../../hooks/usePaging'
import { usePlayerFilters } from '../../hooks/usePlayerFilters'
import { useRankFlip } from '../../hooks/useRankFlip'
import { TIER_OPTIONS, toSeasonOptions } from '../../lib/filters'
import { f1, f2, killDeath } from '../../lib/format'
import TierBadge from '../TierBadge'
import { Pager, SearchIcon, Select, TrophyIcon } from '../ui'

const ALL = 'all'

/** 대회를 고르면 그 대회에 나온 선수만, 고르지 않으면 등록한 선수 모두를 보여줍니다. */
export default function Players({ seasons, everyone, onOpen, onAdd, onDrop }) {
  const [scope, setScope] = useState(ALL)
  const season = seasons.find((s) => s.id === scope)
  const players = season?.standings.players ?? everyone
  const { filters, setFilter, visible: matched } = usePlayerFilters(players, VIEW.SEARCH)
  const { visible, setPage, pager } = usePaging(matched)
  const bodyRef = useRef(null)
  useRankFlip(bodyRef, visible)

  function filter(key, value) {
    setFilter(key, value)
    setPage(0)
  }

  return (
    <section className="board">
      <header className="boardhead">
        <h2>
          전체 <span className="num">{matched.length}</span>
        </h2>
        <div className="search">
          <SearchIcon />
          <input
            type="search"
            placeholder="선수 이름, 팀 검색"
            aria-label="선수 이름, 팀 검색"
            value={filters.query}
            onChange={(e) => filter('query', e.target.value)}
          />
        </div>
        <Select
          ariaLabel="대회 선택"
          value={scope}
          options={[{ value: ALL, label: '등록 선수 전체' }, ...toSeasonOptions(seasons)]}
          onChange={(id) => {
            setScope(id)
            setPage(0)
          }}
        />
        <Select
          ariaLabel="티어 필터"
          value={filters.tier}
          options={TIER_OPTIONS}
          onChange={(v) => filter('tier', v)}
        />
        <button type="button" className="btn primary" onClick={onAdd}>
          선수 등록
        </button>
      </header>

      <div className="tablewrap">
        <table className="roster">
          <thead>
            <tr>
              {season && <th>#</th>}
              <th>선수</th>
              <th>팀</th>
              <th>티어</th>
              <th className="r">킬 / 데스</th>
              <th className="r">K/D</th>
              <th className="r">점수</th>
              <th className="r">참가 대회</th>
              <th className="r">관리</th>
            </tr>
          </thead>
          <tbody ref={bodyRef}>
            {visible.map((p) => (
              <tr key={p.name} data-key={p.name} onClick={() => onOpen(p.name)}>
                {season && <td className="rank num">{p.rank}</td>}
                <td>
                  <span className="player">
                    <button type="button" className="pname">
                      {p.name}
                    </button>
                    {season?.winner.includes(p.name) && (
                      <span className="won" title="우승 분대">
                        <TrophyIcon />
                      </span>
                    )}
                  </span>
                </td>
                <td>{p.team || '–'}</td>
                <td>
                  <span className="tiercell">
                    {p.played > 0 ? <TierBadge tier={p.nextTier} /> : '–'}
                  </span>
                </td>
                <td className="r num">{p.played > 0 ? killDeath(p) : '–'}</td>
                <td className="r num">{p.played > 0 ? f2(p.kd) : '–'}</td>
                <td className="r score num">{p.played > 0 ? f1(p.score) : '–'}</td>
                <td className="r num">{p.played > 0 ? `${p.played}회` : '참가 전'}</td>
                <td>
                  <div className="rowactions">
                    <button type="button" className="btn" aria-label={`${p.name} 수정`}>
                      수정
                    </button>
                    <button
                      type="button"
                      className="btn danger"
                      aria-label={`${p.name} 삭제`}
                      onClick={(e) => {
                        e.stopPropagation() // 행을 누르면 선수 정보가 열립니다.
                        onDrop(p.name)
                      }}
                    >
                      삭제
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {matched.length === 0 && (
        <p className="empty">
          {players.length === 0 ? '아직 등록한 선수가 없습니다.' : '조건에 맞는 선수가 없습니다.'}
        </p>
      )}
      <Pager {...pager} />
    </section>
  )
}
