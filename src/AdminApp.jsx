import {
  History as HistoryIcon,
  LayoutDashboard,
  LogOut,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import Dashboard from './components/admin/Dashboard'
import History from './components/admin/History'
import Login from './components/admin/Login'
import PlayerDetail from './components/admin/PlayerDetail'
import PlayerForm from './components/admin/PlayerForm'
import Players from './components/admin/Players'
import Tournaments from './components/admin/Tournaments'
import { Dialog, Feedback, Logo, Select } from './components/ui'
import { useFeedback } from './hooks/useFeedback'
import { useSeasonStandings } from './hooks/useSeasonStandings'
import { fetchLeague, removePlayer } from './lib/api'
import { toSeasonOptions } from './lib/filters'
import { DISCARD } from './lib/messages'
import { buildLeague, toTournaments } from './lib/league'

const PAGES = [
  { id: 'dashboard', label: '대시보드', Icon: LayoutDashboard },
  { id: 'players', label: '선수목록', Icon: Users },
  { id: 'tournaments', label: '대회', Icon: Trophy },
  { id: 'history', label: '변경 기록', Icon: HistoryIcon },
]

/** /admin/ 주소의 화면. 공개 화면에는 이곳으로 오는 링크를 두지 않습니다. */
export default function AdminApp() {
  const [session, setSession] = useState(null)

  if (!session) return <Login onLogin={(auth, rows) => setSession({ auth, rows })} />
  return (
    <Feedback>
      <Workspace
        auth={session.auth}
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
    </Feedback>
  )
}

/** run(action)은 저장하고 순위를 다시 불러옵니다. 실패하면 이유를, 성공하면 null을 돌려줍니다. */
function Workspace({ auth, rows, run, onLogout }) {
  const seasons = useMemo(() => buildLeague(toTournaments(rows)), [rows])
  const { season, seasonId, setSeasonId, standings, latest } = useSeasonStandings(seasons)
  const [page, setPage] = useState('dashboard')
  const [openName, setOpenName] = useState(null)
  const [adding, setAdding] = useState(false)
  const [dirty, setDirty] = useState(false)
  const { ask, notify } = useFeedback()

  // 등록한 선수 모두. 참가한 적이 있으면 마지막으로 나온 대회까지의 누적 성적이 붙습니다.
  const everyone = useMemo(() => {
    const seen = new Map(latest.roster.map((p) => [p.name, p]))
    return rows.roster
      .map(({ name }) => seen.get(name) ?? { name, team: '', played: 0 })
      .sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.name.localeCompare(b.name))
  }, [rows, latest])
  const player = everyone.find((p) => p.name === openName)

  /** 입력하던 대회 결과가 있으면 버릴지 먼저 묻습니다. */
  async function leave(go) {
    if (!dirty || (await ask(DISCARD))) go()
  }

  /** 결과를 팝업으로 알리고, 저장해서 새 회차가 열리면 화면도 최신 대회로 따라갑니다. */
  async function runAndFollow(action, done) {
    const problem = await run(action)
    notify(problem ?? done, problem !== null)
    if (!problem) setSeasonId(null)
    return problem
  }

  async function dropPlayer(name) {
    const sure = await ask({
      title: `${name} 선수를 삭제할까요?`,
      body: '이 선수의 모든 대회 결과도 함께 삭제됩니다.',
      action: '삭제',
      danger: true,
    })
    if (!sure) return
    const problem = await runAndFollow(
      (token) => removePlayer(token, name),
      `${name} 선수를 삭제했습니다.`
    )
    if (!problem) setOpenName(null)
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
              onClick={() => page !== item.id && leave(() => setPage(item.id))}
            >
              <item.Icon size={20} />
              {item.label}
            </button>
          ))}
        </nav>
        <button type="button" className="btn logout" onClick={() => leave(onLogout)}>
          <LogOut /> 로그아웃
        </button>
      </aside>

      <main className="adminmain">
        <header className="adminhead">
          <h1>{PAGES.find((item) => item.id === page).label}</h1>
          {page === 'dashboard' && (
            <>
              <Select
                ariaLabel="대회 선택"
                value={seasonId}
                options={toSeasonOptions(seasons)}
                onChange={setSeasonId}
              />
              <button type="button" className="btn primary" onClick={() => setAdding(true)}>
                <UserPlus /> 선수 등록
              </button>
            </>
          )}
        </header>

        {page === 'dashboard' && (
          <Dashboard
            season={season}
            registered={everyone.length}
            standings={standings}
            onOpen={setOpenName}
            onFix={() => setPage('tournaments')}
          />
        )}
        {page === 'players' && (
          <Players
            seasons={seasons}
            everyone={everyone}
            onOpen={setOpenName}
            onAdd={() => setAdding(true)}
            onDrop={dropPlayer}
          />
        )}
        {page === 'tournaments' && (
          <Tournaments
            everyone={everyone}
            rows={rows}
            seasons={seasons}
            run={runAndFollow}
            setDirty={setDirty}
          />
        )}
        {page === 'history' && <History auth={auth} rows={rows} run={runAndFollow} />}
      </main>

      {adding && (
        <Dialog title="선수 등록" onClose={() => setAdding(false)}>
          <PlayerForm
            run={runAndFollow}
            onSaved={() => setAdding(false)}
            onCancel={() => setAdding(false)}
          />
        </Dialog>
      )}
      {player && (
        <PlayerDetail
          key={player.name}
          player={player}
          seasons={seasons}
          run={runAndFollow}
          onRename={setOpenName}
          onDrop={dropPlayer}
          onClose={() => setOpenName(null)}
        />
      )}
    </div>
  )
}
