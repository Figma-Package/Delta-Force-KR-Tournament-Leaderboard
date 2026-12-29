import { useState } from 'react'
import DataBoard from './components/DataBoard'
import HeroScene from './components/fx/HeroScene'
import Splash from './components/fx/Splash'
import Hero from './components/Hero'
import Leaderboard from './components/Leaderboard'
import Matches from './components/Matches'
import News from './components/News'
import NextSeason from './components/NextSeason'
import PlayerStats from './components/PlayerStats'
import SiteHeader from './components/SiteHeader'
import TopBar from './components/TopBar'
import { Dialog } from './components/ui'
import { VIEW } from './config/constants'
import { useLeague } from './hooks/useLeague'
import { usePlayerFilters } from './hooks/usePlayerFilters'
import { useSeasonStandings } from './hooks/useSeasonStandings'

/** 화면 조립만 합니다. 데이터는 훅이, 규칙은 lib이 맡습니다. */
export default function App() {
  const { seasons, upcoming, notices, error, isSnapshot, loading } = useLeague()
  const [view, setView] = useState(VIEW.SEARCH)
  const [openName, setOpenName] = useState(null)

  const { season, seasonId, setSeasonId, standings, latest } = useSeasonStandings(seasons)
  const { filters, setFilter, visible } = usePlayerFilters(standings.players, view)

  // 선수 정보는 고른 대회와 무관하게 최신 대회까지 누적한 값을 보여줍니다.
  const openPlayer = latest.standings.players.find((p) => p.name === openName)

  function changeView(next) {
    setView(next)
    window.scrollTo(0, 0)
  }

  return (
    <>
      <Splash ready={!loading} />
      <SiteHeader view={view} onViewChange={changeView} />
      {view === VIEW.SEARCH && (
        <div className="stage">
          <HeroScene />
          <div className="wrap">
            {/* 옛 순위가 잠깐 비쳤다 바뀌지 않도록 전적을 받은 뒤에 그립니다. */}
            {!loading && <Hero key={season.id} standings={standings} onOpen={setOpenName} />}
          </div>
        </div>
      )}

      <main className="wrap" aria-busy={loading}>
        {error && (
          <p className="status err" role="alert">
            {error}
          </p>
        )}
        {isSnapshot && (
          <p className="status">
            링크에 담긴 지난 기록입니다. <a href="./">최신 순위 보기</a>
          </p>
        )}

        {loading ? (
          <p className="loading" role="status">
            순위를 불러오는 중
          </p>
        ) : view === VIEW.MATCHES ? (
          <Matches
            seasons={seasons}
            upcoming={isSnapshot ? [] : upcoming}
            onShow={(id) => {
              setSeasonId(id)
              changeView(VIEW.DATA)
            }}
          />
        ) : view === VIEW.DATA ? (
          <DataBoard
            season={season}
            seasons={seasons}
            seasonId={seasonId}
            onSeasonChange={setSeasonId}
            onOpen={setOpenName}
          />
        ) : view === VIEW.NEWS ? (
          <News notices={notices} />
        ) : (
          <>
            {/* 적용 후 로스터는 승강전 화면에서만 필요합니다. */}
            {view === VIEW.MOVES && (
              <NextSeason nextTiers={standings.nextTiers} onOpen={setOpenName} />
            )}

            <TopBar
              view={view}
              seasons={seasons}
              seasonId={seasonId}
              onSeasonChange={setSeasonId}
              filters={filters}
              setFilter={setFilter}
              standings={standings}
            />
            <Leaderboard
              players={visible}
              topScore={standings.players[0]?.score}
              winner={season.winner}
              onOpen={setOpenName}
            />
          </>
        )}
      </main>

      {openPlayer && (
        <Dialog title="선수 정보" onClose={() => setOpenName(null)}>
          <PlayerStats player={openPlayer} seasons={seasons} />
        </Dialog>
      )}
    </>
  )
}
