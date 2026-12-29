import { useEffect, useId, useState } from 'react'
import { TIER_COUNT } from '../../config/constants'
import { saveRound } from '../../lib/api'
import { TIERS } from '../../lib/filters'
import { checkRound } from '../../lib/schema'
import { Select } from '../ui'

const emptyPlayer = (_, slot) => ({ name: '', tier: String(slot), kills: '', deaths: '' })
const emptyTeam = (rank) => ({
  name: '',
  rank: String(rank),
  players: Array.from({ length: TIER_COUNT }, emptyPlayer),
})

/** 저장된 결과를 입력칸 모양으로 바꿉니다. 결과가 없으면 지난 대회와 같은 수의 빈 팀을 둡니다. */
function toTeams(round, seasons) {
  const saved = [...(round.teams ?? [])].sort((a, b) => a.rank - b.rank)
  if (saved.length === 0)
    return Array.from({ length: seasons.at(-1).teams.length || 4 }, (_, i) => emptyTeam(i + 1))
  return saved.map((team) => {
    const blank = emptyTeam(team.rank)
    const players = team.players.map(([name, kills, deaths, tier]) => ({
      name,
      tier: String(tier),
      kills: String(kills),
      deaths: String(deaths),
    }))
    return {
      ...blank,
      name: team.name,
      players: [...players, ...blank.players.slice(players.length)],
    }
  })
}

const isEmpty = (p) => !p.name.trim() && p.kills === '' && p.deaths === ''

/** 대회 하나의 팀과 선수 성적을 한 번에 입력합니다. */
export default function RoundForm({ round, seasons, run, setDirty, onDone }) {
  const listId = useId()
  const [teams, setTeams] = useState(() => toTeams(round, seasons))
  const [touched, setTouched] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // 앞 대회에 나온 선수의 티어는 승격·강등 결과로 이미 정해져 있습니다.
  const before = seasons[round.n - 2]?.standings.players ?? []
  const settled = new Map(before.map((p) => [p.name, p.nextTier]))
  const names = seasons.at(-1).standings.players.map((p) => p.name)

  useEffect(() => {
    setDirty(touched)
    if (!touched) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => {
      window.removeEventListener('beforeunload', warn)
      setDirty(false)
    }
  }, [touched, setDirty])

  function update(next) {
    setTeams(next)
    setTouched(true)
  }
  const changeTeam = (at, patch) =>
    update(teams.map((team, i) => (i === at ? { ...team, ...patch } : team)))
  const changePlayer = (at, slot, patch) =>
    changeTeam(at, {
      players: teams[at].players.map((p, i) => (i === slot ? { ...p, ...patch } : p)),
    })

  async function submit(e) {
    e.preventDefault()
    const body = {
      n: round.n,
      teams: teams
        .map((team) => ({ ...team, players: team.players.filter((p) => !isEmpty(p)) }))
        .filter((team) => team.name.trim() || team.players.length > 0)
        .map((team) => ({
          name: team.name.trim(),
          rank: Number(team.rank),
          players: team.players.map((p) => ({
            name: p.name.trim(),
            tier: Number(p.tier),
            // 빈칸을 0으로 저장하지 않도록 null로 보내 검사에 걸리게 합니다.
            kills: p.kills === '' ? null : Number(p.kills),
            deaths: p.deaths === '' ? null : Number(p.deaths),
          })),
        })),
    }
    const wrong = checkRound(body)
    if (wrong) return setError(wrong)
    setBusy(true)
    setError('')
    const problem = await run((auth) => saveRound(auth, body))
    setBusy(false)
    if (problem) setError(problem)
    else onDone()
  }

  return (
    <form className="stack roundform" onSubmit={submit}>
      <div className="roundhead">
        <h2>{round.label} 결과</h2>
        <p className="hint">
          빈 줄과 빈 팀은 저장하지 않습니다. 저장하면 이 대회 결과 전체가 바뀝니다.
        </p>
      </div>

      <datalist id={listId}>
        {names.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      <div className="teamgrid">
        {teams.map((team, at) => (
          <fieldset className="panel teamcard" key={at}>
            <legend className="sr">{team.name || `${at + 1}번째 팀`}</legend>
            <div className="teamhead">
              <label className="field">
                등수
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="99"
                  value={team.rank}
                  onChange={(e) => changeTeam(at, { rank: e.target.value })}
                />
              </label>
              <label className="field">
                팀 이름
                <input
                  value={team.name}
                  maxLength="50"
                  autoComplete="off"
                  onChange={(e) => changeTeam(at, { name: e.target.value })}
                />
              </label>
              <button
                type="button"
                className="btn"
                aria-label={`${team.name || `${at + 1}번째 팀`} 빼기`}
                onClick={() => update(teams.filter((_, i) => i !== at))}
              >
                빼기
              </button>
            </div>

            <div className="lines">
              <div className="line linehead" aria-hidden="true">
                <span>선수</span>
                <span>티어</span>
                <span>킬</span>
                <span>데스</span>
              </div>
              {team.players.map((p, slot) => {
                const tier = settled.get(p.name.trim())
                const who = `${slot + 1}번 선수`
                return (
                  <div className="line field" key={slot}>
                    <input
                      aria-label={`${who} 이름`}
                      list={listId}
                      value={p.name}
                      maxLength="50"
                      autoComplete="off"
                      onChange={(e) => changePlayer(at, slot, { name: e.target.value })}
                    />
                    {tier === undefined ? (
                      <Select
                        ariaLabel={`${who} 첫 참가 티어`}
                        value={p.tier}
                        options={TIERS}
                        onChange={(value) => changePlayer(at, slot, { tier: value })}
                      />
                    ) : (
                      <span className="settled">{tier + 1}티어</span>
                    )}
                    {['kills', 'deaths'].map((key) => (
                      <input
                        key={key}
                        type="number"
                        inputMode="numeric"
                        min="0"
                        max="999"
                        aria-label={`${who} ${key === 'kills' ? '킬' : '데스'}`}
                        value={p[key]}
                        onChange={(e) => changePlayer(at, slot, { [key]: e.target.value })}
                      />
                    ))}
                  </div>
                )
              })}
            </div>
          </fieldset>
        ))}
      </div>

      <button
        type="button"
        className="btn"
        onClick={() => update([...teams, emptyTeam(teams.length + 1)])}
      >
        팀 추가
      </button>

      <div className="savebar">
        <p className="notice err" role="alert">
          {error}
        </p>
        <button
          type="button"
          className="btn"
          onClick={() => {
            if (!touched || window.confirm('입력한 내용을 버리고 나갈까요?')) onDone()
          }}
        >
          취소
        </button>
        <button className="btn primary" disabled={busy}>
          {busy ? '저장 중' : '결과 저장'}
        </button>
      </div>
    </form>
  )
}
