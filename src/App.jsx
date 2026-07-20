import { useMemo } from 'react'
import DataEditor from './components/DataEditor'
import Masthead from './components/Masthead'
import NextSeason from './components/NextSeason'
import TeamTable from './components/TeamTable'
import TierBoard from './components/TierBoard'
import { useHashData } from './hooks/useHashData'
import { buildStandings } from './lib/scoring'

export default function App() {
  const { data, error, publish, reset } = useHashData()
  const standings = useMemo(() => buildStandings(data), [data])

  return (
    <div className="wrap">
      <Masthead season={data.season} standings={standings} />

      {error && (
        <p className="status err" role="alert">
          {error}
        </p>
      )}

      <TierBoard standings={standings} tierNames={data.tierNames} />
      <NextSeason standings={standings} tierNames={data.tierNames} />
      <TeamTable teams={data.teams} />
      <DataEditor data={data} onPublish={publish} onReset={reset} />

      <footer>
        <span>DELTA FORCE · DCINSIDE TIER LEAGUE</span>
        <span>
          {data.season} · 종합 점수 기준 · {standings.players.length}명
        </span>
      </footer>
    </div>
  )
}
