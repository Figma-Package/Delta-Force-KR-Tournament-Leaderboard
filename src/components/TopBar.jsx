import { TIER_COUNT } from '../lib/defaultData'
import { ChevronDown, SearchIcon } from './icons'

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
  const moves = view === 'moves'

  return (
    <div className="topbar">
      <span className="select">
        <select
          aria-label="시즌 선택"
          value={seasonId}
          onChange={(e) => onSeasonChange(e.target.value)}
        >
          {seasons.map((s) => (
            <option key={s.id} value={s.id}>
              {s.id}
              {s.label ? ` · ${s.label}` : ''}
            </option>
          ))}
        </select>
        <ChevronDown />
      </span>

      {/* 이동 대상 화면에서는 티어보다 승격·강등 구분이 먼저 필요합니다. */}
      {moves ? (
        <span className="select">
          <select
            aria-label="이동 구분"
            value={moveFilter}
            onChange={(e) => onMoveChange(e.target.value)}
          >
            <option value="all">승격 + 강등</option>
            <option value="up">승격만</option>
            <option value="down">강등만</option>
          </select>
          <ChevronDown />
        </span>
      ) : (
        <span className="select">
          <select
            aria-label="티어 필터"
            value={tierFilter}
            onChange={(e) => onTierChange(e.target.value)}
          >
            <option value="all">전체 티어</option>
            {Array.from({ length: TIER_COUNT }, (_, t) => (
              <option key={t} value={String(t)}>
                {t + 1}티어
              </option>
            ))}
          </select>
          <ChevronDown />
        </span>
      )}

      <div className="tallies">
        <span className="tally up">
          <span className="mark">▲</span> 승격 <b>{standings.totals.promoted}</b>명
        </span>
        <span className="tally down">
          <span className="mark">▼</span> 강등 <b>{standings.totals.relegated}</b>명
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
