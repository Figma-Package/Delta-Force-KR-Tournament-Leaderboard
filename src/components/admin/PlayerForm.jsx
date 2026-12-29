import { useId, useState } from 'react'
import { TIER_COUNT } from '../../config/constants'
import { addPlayer, updatePlayer } from '../../lib/api'
import { f2 } from '../../lib/format'
import { playerHistory } from '../../lib/league'
import { checkEntry } from '../../lib/schema'
import { ratio } from '../../lib/scoring'
import { Select } from '../ui'

const TIERS = Array.from({ length: TIER_COUNT }, (_, t) => ({
  value: String(t),
  label: `${t + 1}티어`,
}))
const NUMBERS = [
  { key: 'teamRank', label: '팀 등수', min: 1, max: 99 },
  { key: 'kills', label: '킬', min: 0, max: 999 },
  { key: 'deaths', label: '데스', min: 0, max: 999 },
]

/** 아직 입력하지 않은 가장 최근 대회. 모두 입력했으면 새 회차, 그것도 있으면 빠진 회차입니다. */
function nextRound(rows, latest) {
  const free = (n) => rows.every((r) => r.n !== n)
  return (
    [latest, latest + 1].find(free) ?? Array.from({ length: latest }, (_, i) => i + 1).find(free)
  )
}

const blank = (n) => ({ n, team: '', teamRank: '', kills: '', deaths: '' })

/** 선수 이름과 대회별 결과. player가 있으면 그 선수의 결과를 고칩니다. */
export default function PlayerForm({ seasons, player, run, onSaved }) {
  const listId = useId()
  const latest = seasons.length
  const history = player ? playerHistory(seasons, player.name) : []

  const [name, setName] = useState(player?.name ?? '')
  const [tier, setTier] = useState(String(history[0]?.tier ?? TIER_COUNT - 1))
  const [rows, setRows] = useState(() =>
    player
      ? history.map(({ season, team, teamRank, kills, deaths }) => ({
          n: season.n,
          team,
          teamRank: String(teamRank),
          kills: String(kills),
          deaths: String(deaths),
        }))
      : [blank(latest)]
  )
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const teamsOf = (n) => seasons[n - 1]?.teams ?? []
  const next = nextRound(rows, latest)

  /** 이미 등록된 팀을 고르면 그 팀의 등수를 채웁니다. */
  function change(at, patch) {
    setRows(
      rows.map((row, i) => {
        if (i !== at) return row
        const merged = { ...row, ...patch }
        if (!('team' in patch || 'n' in patch)) return merged
        const known = teamsOf(merged.n).find((t) => t.name === merged.team.trim())
        return known ? { ...merged, teamRank: String(known.rank) } : merged
      })
    )
  }

  async function submit(e) {
    e.preventDefault()
    const entry = {
      name: name.trim(),
      tier: Number(tier),
      results: rows.map((r) => ({
        n: r.n,
        team: r.team.trim(),
        teamRank: Number(r.teamRank),
        kills: Number(r.kills),
        deaths: Number(r.deaths),
      })),
    }
    const wrong = checkEntry(entry)
    if (wrong) return setError(wrong)
    setBusy(true)
    setError('')
    const problem = await run((auth) => (player ? updatePlayer : addPlayer)(auth, entry))
    setBusy(false)
    if (problem) setError(problem)
    else onSaved()
  }

  return (
    <form className="stack" onSubmit={submit}>
      <div className="pair">
        {!player && (
          <label className="field">
            선수 이름
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength="50"
              autoComplete="off"
              required
              autoFocus
            />
          </label>
        )}
        <div className="field">
          첫 참가 티어
          <Select ariaLabel="첫 참가 티어" value={tier} options={TIERS} onChange={setTier} />
        </div>
      </div>

      {rows.map((row, i) => (
        <fieldset className="result" key={row.n}>
          <legend className="sr">{row.n}회 대회 결과</legend>
          <div className="resulthead">
            <Select
              ariaLabel="대회"
              value={row.n}
              options={Array.from({ length: latest + 1 }, (_, at) => at + 1)
                .filter((n) => n === row.n || rows.every((r) => r.n !== n))
                .map((n) => ({ value: n, label: `${n}회 대회${n > latest ? ' (새 대회)' : ''}` }))}
              onChange={(n) => change(i, { n })}
            />
            <span className="resultkd">
              K/D{' '}
              <b className="num">
                {row.kills !== '' && row.deaths !== ''
                  ? f2(ratio(Number(row.kills), Number(row.deaths)))
                  : '–'}
              </b>
            </span>
            {rows.length > 1 && (
              <button
                type="button"
                className="btn"
                aria-label={`${row.n}회 대회 결과 빼기`}
                onClick={() => setRows(rows.filter((_, at) => at !== i))}
              >
                빼기
              </button>
            )}
          </div>
          <div className="resultfields">
            <label className="field wide">
              팀 이름
              <input
                value={row.team}
                list={`${listId}-${row.n}`}
                onChange={(e) => change(i, { team: e.target.value })}
                maxLength="50"
                autoComplete="off"
                required
              />
              <datalist id={`${listId}-${row.n}`}>
                {teamsOf(row.n).map((t) => (
                  <option key={t.name} value={t.name}>
                    {t.rank}등
                  </option>
                ))}
              </datalist>
            </label>
            {NUMBERS.map(({ key, label, min, max }) => (
              <label className="field" key={key}>
                {label}
                <input
                  type="number"
                  inputMode="numeric"
                  min={min}
                  max={max}
                  step="1"
                  value={row[key]}
                  onChange={(e) => change(i, { [key]: e.target.value })}
                  required
                />
              </label>
            ))}
          </div>
        </fieldset>
      ))}

      {next && (
        <button type="button" className="btn" onClick={() => setRows([...rows, blank(next)])}>
          {next}회 대회 결과 추가
        </button>
      )}
      <p className="hint">
        1등 팀은 우승 분대로 표시됩니다.
        {player && ' 팀 등수를 고치면 같은 팀 선수에게도 적용됩니다.'}
      </p>
      <p className="notice err" role="alert">
        {error}
      </p>
      <button className="btn primary" disabled={busy}>
        {busy ? '저장 중' : player ? '변경 저장' : '선수 등록'}
      </button>
    </form>
  )
}
