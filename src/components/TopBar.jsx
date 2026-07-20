import { TIER_COUNT } from '../lib/defaultData'
import Select from './Select'
import { MoveMark, SearchIcon } from './icons'

const MOVE_OPTIONS = [
  { value: 'all', label: '승격 + 강등' },
  { value: 'up', label: '승격만' },
  { value: 'down', label: '강등만' },
]

const TIER_OPTIONS = [
  { value: 'all', label: '전체 티어' },
  ...Array.from({ length: TIER_COUNT }, (_, t) => ({
    value: String(t),
    label: `${t + 1}티어`,
  })),
]

export default function TopBar({
  view,
  seasons,
  seasonId,
  onSeasonChange,
  tierFilter,
  onTierChange,
  moveFilter,
  onMoveChange,
  query,
  onQueryChange,
  standings,
  searchRef,
}) {
  const seasonOptions = seasons.map((s) => ({
    value: s.id,
    label: s.label ? `${s.id} · ${s.label}` : s.id,
  }))

  return (
    <div className="topbar">
      <Select
        ariaLabel="시즌 선택"
        value={seasonId}
        options={seasonOptions}
        onChange={onSeasonChange}
      />

      {/* 이동 대상 화면에서는 티어보다 승격·강등 구분이 먼저 필요합니다. */}
      {view === 'moves' ? (
        <Select
          ariaLabel="이동 구분"
          value={moveFilter}
          options={MOVE_OPTIONS}
          onChange={onMoveChange}
        />
      ) : (
        <Select
          ariaLabel="티어 필터"
          value={tierFilter}
          options={TIER_OPTIONS}
          onChange={onTierChange}
        />
      )}

      <div className="tallies">
        <span className="tally up">
          <MoveMark move="up" /> 승격 <b>{standings.totals.promoted}</b>명
        </span>
        <span className="tally down">
          <MoveMark move="down" /> 강등 <b>{standings.totals.relegated}</b>명
        </span>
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
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
        />
      </div>
    </div>
  )
}
