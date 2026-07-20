import { TIER_COUNT } from '../lib/defaultData'

export default function TopBar({
  seasons,
  seasonId,
  onSeasonChange,
  tierFilter,
  onTierChange,
  query,
  onQueryChange,
  standings,
  searchRef,
  tierRef,
}) {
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
      </span>

      <span className="select">
        <select
          ref={tierRef}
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
      </span>

      <div className="tallies">
        <span className="tally up">
          <span className="mark">▲</span> 승격 <b>{standings.totals.promoted}</b>명
        </span>
        <span className="tally down">
          <span className="mark">▼</span> 하락 <b>{standings.totals.relegated}</b>명
        </span>
        <span className="tally">
          선수 <b>{standings.players.length}</b>명 · {standings.teamCount}팀
        </span>
      </div>

      <div className="search">
        <span className="icon" aria-hidden="true">
          ⌕
        </span>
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
