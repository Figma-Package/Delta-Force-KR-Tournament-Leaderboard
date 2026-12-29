import { useMemo, useState } from 'react'
import Dashboard from './components/admin/Dashboard'
import Login from './components/admin/Login'
import PlayerDetail from './components/admin/PlayerDetail'
import Players from './components/admin/Players'
import { Logo, Select } from './components/ui'
import { useSeasonStandings } from './hooks/useSeasonStandings'
import { fetchLeague } from './lib/api'
import { toSeasonOptions } from './lib/filters'
import { buildLeague, toTournaments } from './lib/league'

const PAGES = [
  { id: 'dashboard', label: '대시보드' },
  { id: 'players', label: '선수목록' },
]

/** /admin/ 주소의 화면. 공개 화면에는 이곳으로 오는 링크를 두지 않습니다. */
export default function AdminApp() {
  const [session, setSession] = useState(null)

  if (!session) return <Login onLogin={(auth, rows) => setSession({ auth, rows })} />
  return (
    <Workspace
      rows={session.rows}
      onLogout={() => setSession(null)}
      run={async (action) => {
        try {
          await action(session.auth)
        } catch (e) {
          return e.message
        }
        try {
          const rows = await fetchLeague()
          setSession((prev) => prev && { ...prev, rows })
          return null
        } catch {
          return '저장했지만 새 순위를 불러오지 못했습니다. 새로고침해 주세요.'
        }
      }}
    />
  )
}

/** run(action)은 저장하고 순위를 다시 불러옵니다. 실패하면 이유를, 성공하면 null을 돌려줍니다. */
function Workspace({ rows, run, onLogout }) {
  const seasons = useMemo(() => buildLeague(toTournaments(rows)), [rows])
  const { season, seasonId, setSeasonId, standings, latest } = useSeasonStandings(seasons)
  const [page, setPage] = useState('dashboard')
  const [openName, setOpenName] = useState(null)

  // 상세는 고른 대회와 무관하게 최신 대회까지 누적한 값을 보여줍니다.
  const player = latest.standings.players.find((p) => p.name === openName)

  /** 저장해서 새 회차가 열리면 화면도 최신 대회로 따라갑니다. */
  async function runAndFollow(action) {
    const problem = await run(action)
    if (!problem) setSeasonId(null)
    return problem
  }

  return (
    <div className="adminshell">
      <aside className="sidebar">
        <a className="brand" href="../">
          <Logo size={30} />
          <span className="brandname">
            대회 리그 <b>관리자</b>
          </span>
        </a>
        <nav aria-label="관리자 메뉴">
          {PAGES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={page === item.id ? 'on' : ''}
              aria-current={page === item.id ? 'page' : undefined}
              onClick={() => setPage(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <button type="button" className="btn logout" onClick={onLogout}>
          로그아웃
        </button>
      </aside>

      <main className="adminmain">
        <header className="adminhead">
          <h1>{PAGES.find((item) => item.id === page).label}</h1>
          <Select
            ariaLabel="대회 선택"
            value={seasonId}
            options={toSeasonOptions(seasons)}
            onChange={setSeasonId}
          />
        </header>

        {page === 'dashboard' ? (
          <Dashboard season={season} standings={standings} onOpen={setOpenName} />
        ) : (
          <Players
            season={season}
            seasons={seasons}
            players={standings.players}
            run={runAndFollow}
            onOpen={setOpenName}
          />
        )}
      </main>

      {player && (
        <PlayerDetail
          key={player.name}
          player={player}
          seasons={seasons}
          run={runAndFollow}
          onClose={() => setOpenName(null)}
        />
      )}
    </div>
  )
}
