import { useRef, useState } from 'react'
import Leaderboard from './components/Leaderboard'
import NextSeason from './components/NextSeason'
import SiteHeader from './components/SiteHeader'
import TopBar from './components/TopBar'
import { TEAM_RANK_WEIGHT, KD_WEIGHT } from './lib/scoring'
import { VIEW } from './config/constants'
import { useHashData } from './hooks/useHashData'
import { usePlayerFilters } from './hooks/usePlayerFilters'
import { useSeasonStandings } from './hooks/useSeasonStandings'

/** 화면 조립만 합니다. 데이터는 훅이, 규칙은 lib이 맡습니다. */
export default function App() {
  const { data, error } = useHashData()
  const [view, setView] = useState(VIEW.SEARCH)
  const searchRef = useRef(null)

  const { seasonId, setSeasonId, standings } = useSeasonStandings(data)
  const { filters, setFilter, visible } = usePlayerFilters(standings.players, view)

  return (
    <div className="wrap">
      <SiteHeader view={view} onViewChange={setView} />

      <TopBar
        view={view}
        seasons={data.seasons}
        seasonId={seasonId}
        onSeasonChange={setSeasonId}
        filters={filters}
        setFilter={setFilter}
        standings={standings}
        searchRef={searchRef}
      />

      {error && (
        <p className="status err" role="alert">
          {error}
        </p>
      )}

      <Leaderboard players={visible} />

      {/* 적용 후 로스터는 티어 화면에서만 필요합니다. */}
      {view === VIEW.MOVES && <NextSeason nextTiers={standings.nextTiers} />}

      <footer>
        <span>DELTA FORCE · DCINSIDE TIER LEAGUE</span>
        <span>
          점수 = (K/D × {KD_WEIGHT}) + ({standings.teamCount + 1} − 팀 순위) × {TEAM_RANK_WEIGHT} ·
          티어별 상하위 {standings.promote}명 이동
          {standings.totals.jumped > 0 && ' · 통합 순위가 두 티어 이상 벌어지면 2단 이동'}
        </span>
      </footer>
    </div>
  )
}
