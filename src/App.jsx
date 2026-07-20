import { useMemo, useRef, useState } from 'react'
import Leaderboard from './components/Leaderboard'
import NextSeason from './components/NextSeason'
import SiteHeader from './components/SiteHeader'
import TopBar from './components/TopBar'
import { useHashData } from './hooks/useHashData'
import { buildStandings } from './lib/scoring'

export default function App() {
  const { data, error } = useHashData()
  const [view, setView] = useState('search')
  const [seasonId, setSeasonId] = useState(null)
  const [tierFilter, setTierFilter] = useState('all')
  const [moveFilter, setMoveFilter] = useState('all')
  const [query, setQuery] = useState('')
  const searchRef = useRef(null)

  // 고른 시즌이 사라졌거나 아직 안 골랐으면 가장 최근 시즌을 봅니다.
  const season =
    data.seasons.find((s) => s.id === seasonId) ?? data.seasons[data.seasons.length - 1]

  const standings = useMemo(() => buildStandings(season), [season])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return standings.players.filter((p) => {
      if (view === 'moves') {
        // 이동 대상만 추립니다. 유지는 이 화면에 나오지 않습니다.
        if (p.move === 'hold') return false
        if (moveFilter !== 'all' && p.move !== moveFilter) return false
      } else if (tierFilter !== 'all' && p.nextTier !== Number(tierFilter)) {
        // 표가 적용 후 티어를 보여주므로 필터도 적용 후 기준으로 겁니다.
        return false
      }
      if (q && !p.name.toLowerCase().includes(q) && !p.team.toLowerCase().includes(q)) return false
      return true
    })
  }, [standings, view, tierFilter, moveFilter, query])

  return (
    <div className="wrap">
      <SiteHeader view={view} onViewChange={setView} />

      <TopBar
        view={view}
        seasons={data.seasons}
        seasonId={season.id}
        onSeasonChange={setSeasonId}
        tierFilter={tierFilter}
        onTierChange={setTierFilter}
        moveFilter={moveFilter}
        onMoveChange={setMoveFilter}
        query={query}
        onQueryChange={setQuery}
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
      {view === 'moves' && <NextSeason standings={standings} />}

      <footer>
        <span>DELTA FORCE · DCINSIDE TIER LEAGUE</span>
        <span>
          점수 = (K/D × 10) + ({standings.teamCount + 1} − 팀 순위) × 2 · 티어별 상하위{' '}
          {standings.promote}명 이동
        </span>
      </footer>
    </div>
  )
}
