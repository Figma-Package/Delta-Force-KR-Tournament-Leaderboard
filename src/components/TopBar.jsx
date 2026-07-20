import { MOVE, VIEW } from '../config/constants'
import { MOVE_OPTIONS, TIER_OPTIONS, toSeasonOptions } from '../lib/filters'
import { MoveMark, SearchIcon, Select } from './ui'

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
  searchRef,
}) {
  const isMoves = view === VIEW.MOVES

  return (
    <div className="topbar">
      <Select
        ariaLabel="시즌 선택"
        value={seasonId}
        options={toSeasonOptions(seasons)}
        onChange={onSeasonChange}
      />

      {/* 이동 대상 화면에서는 티어보다 승격·강등 구분이 먼저 필요합니다. */}
      {isMoves ? (
        <Select
          ariaLabel="이동 구분"
          value={filters.move}
          options={MOVE_OPTIONS}
          onChange={(v) => setFilter('move', v)}
        />
      ) : (
        <Select
          ariaLabel="티어 필터"
          value={filters.tier}
          options={TIER_OPTIONS}
          onChange={(v) => setFilter('tier', v)}
        />
      )}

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
        <span className="tally">
          선수 <b>{standings.players.length}</b>명 · {standings.teamCount}팀
        </span>
      </div>

      <div className="search">
        <SearchIcon />
        <input
          ref={searchRef}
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
