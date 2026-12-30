import { Check, Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { TIER_COUNT } from '../../config/constants'
import { useFeedback } from '../../hooks/useFeedback'
import { useUnsaved } from '../../hooks/useUnsaved'
import { saveRound } from '../../lib/api'
import { seedTiers } from '../../lib/league'
import { DISCARD } from '../../lib/messages'
import { checkRound } from '../../lib/schema'
import { Combobox, IconButton } from '../ui'

const emptyPlayer = () => ({ name: '', kills: '', deaths: '' })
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
    const players = team.players.map(([name, kills, deaths]) => ({
      name,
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
export default function RoundForm({ round, seasons, everyone, run, setDirty, onDone, onDrop }) {
  const [teams, setTeams] = useState(() => toTeams(round, seasons))
  const [touched, setTouched] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { ask } = useFeedback()

  // 이미 넣은 선수는 목록에서 빼서 두 번 고르지 않게 합니다.
  const used = new Set(teams.flatMap((team) => team.players.map((p) => p.name)))
  const names = everyone
    .filter((p) => !used.has(p.name))
    .map((p) => ({ value: p.name, note: p.team || '첫 참가' }))

  useUnsaved(touched, setDirty)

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
    const entered = teams
      .map((team) => ({ ...team, players: team.players.filter((p) => !isEmpty(p)) }))
      .filter((team) => team.name.trim() || team.players.length > 0)
      .map((team) => ({
        name: team.name.trim(),
        rank: Number(team.rank),
        players: team.players.map((p) => ({
          name: p.name.trim(),
          // 빈칸을 0으로 저장하지 않도록 null로 보내 검사에 걸리게 합니다.
          kills: p.kills === '' ? null : Number(p.kills),
          deaths: p.deaths === '' ? null : Number(p.deaths),
        })),
      }))
    // 이미 저장된 티어는 지키고, 처음 나온 선수만 이번 점수로 정합니다.
    const saved = new Map((round.teams ?? []).flatMap((t) => t.players.map((p) => [p[0], p[3]])))
    const seeds = seedTiers(entered)
    const body = {
      n: round.n,
      teams: entered.map((team) => ({
        ...team,
        players: team.players.map((p) => ({ ...p, tier: saved.get(p.name) ?? seeds.get(p.name) })),
      })),
    }
    const wrong = checkRound(body)
    if (wrong) return setError(wrong)
    const stranger = [...seeds.keys()].find((name) => everyone.every((p) => p.name !== name))
    if (stranger)
      return setError(`${stranger} 선수가 등록돼 있지 않습니다. 선수목록에서 먼저 등록해 주세요.`)
    setBusy(true)
    setError('')
    const problem = await run(
      (auth) => saveRound(auth, body),
      `${round.label} 결과를 저장했습니다.`
    )
    setBusy(false)
    if (problem) setError(problem)
    else onDone()
  }

  return (
    <form className="stack roundform" onSubmit={submit}>
      <div className="roundhead">
        <h2>{round.label} 결과</h2>
        <p className="hint">
          선수목록에 등록한 선수만 넣을 수 있습니다. 빈 줄과 빈 팀은 저장하지 않습니다. 저장하면 이
          대회 결과 전체가 바뀝니다. 티어는 점수로 자동 계산됩니다.
        </p>
      </div>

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
              <IconButton
                icon={X}
                label={`${team.name || `${at + 1}번째 팀`} 빼기`}
                onClick={() => update(teams.filter((_, i) => i !== at))}
              />
            </div>

            <div className="lines">
              <div className="line linehead" aria-hidden="true">
                <span>선수</span>
                <span>킬</span>
                <span>데스</span>
              </div>
              {team.players.map((p, slot) => {
                const who = `${slot + 1}번 선수`
                return (
                  <div className="line field" key={slot}>
                    <Combobox
                      ariaLabel={`${who} 이름`}
                      value={p.name}
                      options={names}
                      maxLength="50"
                      onChange={(name) => changePlayer(at, slot, { name })}
                    />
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
        <Plus /> 팀 추가
      </button>

      <div className="savebar">
        <p className="notice err" role="alert">
          {error}
        </p>
        <button type="button" className="btn danger" onClick={onDrop}>
          <Trash2 /> 대회 삭제
        </button>
        <button
          type="button"
          className="btn"
          onClick={async () => {
            if (!touched || (await ask(DISCARD))) onDone()
          }}
        >
          <X /> 취소
        </button>
        <button className="btn primary" disabled={busy}>
          <Check /> {busy ? '저장 중' : '결과 저장'}
        </button>
      </div>
    </form>
  )
}
