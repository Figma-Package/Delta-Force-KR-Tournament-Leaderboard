import { useMemo, useRef, useState } from 'react'
import Leaderboard from './components/Leaderboard'
import NextSeason from './components/NextSeason'
import SiteHeader from './components/SiteHeader'
import TopBar from './components/TopBar'
import { useHashData } from './hooks/useHashData'
import { buildStandings } from './lib/scoring'

export default function App() {
  const { data, error } = useHashData()
  const [seasonId, setSeasonId] = useState(null)
  const [tierFilter, setTierFilter] = useState('all')
  const [query, setQuery] = useState('')
  const searchRef = useRef(null)
  const tierRef = useRef(null)

  // 고른 시즌이 사라졌거나 아직 안 골랐으면 가장 최근 시즌을 봅니다.
  const season =
    data.seasons.find((s) => s.id === seasonId) ?? data.seasons[data.seasons.length - 1]

  const standings = useMemo(() => buildStandings(season), [season])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return standings.players.filter((p) => {
      // 표가 적용 후 티어를 보여주므로 필터도 적용 후 기준으로 겁니다.
      if (tierFilter !== 'all' && p.nextTier !== Number(tierFilter)) return false
      if (q && !p.name.toLowerCase().includes(q) && !p.team.toLowerCase().includes(q)) return false
      return true
    })
  }, [standings, tierFilter, query])

  return (
    <div className="wrap">
      <SiteHeader
        onSearch={() => searchRef.current?.focus()}
        onTier={() => tierRef.current?.focus()}
      />

      <TopBar
        seasons={data.seasons}
        seasonId={season.id}
        onSeasonChange={setSeasonId}
        tierFilter={tierFilter}
        onTierChange={setTierFilter}
        query={query}
        onQueryChange={setQuery}
        standings={standings}
        searchRef={searchRef}
        tierRef={tierRef}
      />

      {error && (
        <p className="status err" role="alert">
          {error}
        </p>
      )}

      <Leaderboard players={visible} />

      <NextSeason standings={standings} />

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
