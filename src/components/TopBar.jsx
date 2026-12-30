import { Search } from 'lucide-react'
import { MOVE, VIEW } from '../config/constants'
import { MOVE_OPTIONS, TIER_OPTIONS, toSeasonOptions } from '../lib/filters'
import { MoveMark, Select } from './ui'

/**
 * 시즌 선택 · 필터 · 요약 · 검색을 담는 줄.
 *
 * 필터를 filters 객체와 setFilter 하나로 받으므로, 필터가 늘어도
 * 이 컴포넌트의 프롭 목록은 그대로입니다.
 */
export default function TopBar({
  view,
  seasons,
  seasonId,
  onSeasonChange,
  filters,
  setFilter,
  standings,
}) {
  const isMoves = view === VIEW.MOVES
  const filterKey = isMoves ? 'move' : 'tier'

  return (
    <div className="topbar">
      <Select
        ariaLabel="시즌 선택"
        value={seasonId}
        options={toSeasonOptions(seasons)}
        onChange={onSeasonChange}
      />

      {/* 이동 대상 화면에서는 티어보다 승격·강등 구분이 먼저 필요합니다. */}
      <div className="segments" role="group" aria-label={isMoves ? '이동 구분' : '티어 필터'}>
        {(isMoves ? MOVE_OPTIONS : TIER_OPTIONS).map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={filters[filterKey] === o.value}
            onClick={() => setFilter(filterKey, o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>

      <div className="tallies">
        <span className="tally up">
          <MoveMark move={MOVE.UP} /> 승격 <b>{standings.totals.promoted}</b>명
        </span>
        <span className="tally down">
          <MoveMark move={MOVE.DOWN} /> 강등 <b>{standings.totals.relegated}</b>명
        </span>
        {standings.totals.jumped > 0 && (
          <span className="tally jump">
            2단 <b>{standings.totals.jumped}</b>명
          </span>
        )}
      </div>

      <div className="search">
        <Search className="search-ico" size={15} />
        <input
          type="search"
          placeholder="선수 이름 검색"
          aria-label="선수 이름 검색"
          value={filters.query}
          onChange={(e) => setFilter('query', e.target.value)}
        />
      </div>
    </div>
  )
}
