import { MOVE, TIER_COUNT } from '../config/constants'
import { buildStandings, byScore, KD_WEIGHT, ratio, summarize, TEAM_RANK_WEIGHT } from './scoring'

export const seasonId = (n) => `S${String(n).padStart(2, '0')}`

/** 서버의 선수별 결과를 대회별 팀 묶음으로 바꿉니다. 모양은 data/seasons.json의 대회와 같습니다. */
export function toTournaments({ roster, results, tournaments = [] }) {
  const startTier = new Map(roster.map((p) => [p.name, p.tier]))
  const count = Math.max(1, ...results.map((r) => r.n))

  return Array.from({ length: count }, (_, i) => {
    const records = results.filter((r) => r.n === i + 1)
    const teams = new Map()
    for (const r of records) {
      if (!teams.has(r.team)) teams.set(r.team, { name: r.team, rank: r.teamRank, players: [] })
      teams.get(r.team).players.push([r.name, r.kills, r.deaths, startTier.get(r.name)])
    }
    const info = tournaments.find((t) => t.n === i + 1)
    return { label: `${i + 1}회 대회`, ...info, teams: [...teams.values()], records }
  })
}

/**
 * 대회 결과를 1회부터 차례로 쌓아, 대회마다 "그 대회를 마친 시점의 리그"를 붙입니다.
 *
 * - 두 번째 참가부터는 앞 대회의 승격·강등 결과가 곧 그 대회의 티어입니다.
 * - 승격·강등은 그 대회의 성적만으로 정하고, 참가하지 않은 선수의 티어는 그대로 둡니다.
 * - 순위는 누적입니다. 점수 = 누적 K/D × 10 + 참가한 대회의 팀 순위 보너스 평균.
 *   보너스를 더하지 않고 평균 내는 이유는, 많이 나온 선수가 저절로 앞서지 않게 하려는 것입니다.
 */
export function buildLeague(tournaments) {
  const career = new Map()
  let previousRanks = new Map()

  return tournaments.map((tournament, index) => {
    const teams = tournament.teams.map((team) => ({
      ...team,
      players: team.players.map(([name, kills, deaths, tier], slot) => [
        name,
        kills,
        deaths,
        career.get(name)?.tier ?? tier ?? slot,
      ]),
    }))
    const result = buildStandings({ ...tournament, teams })

    for (const p of result.players) {
      const c = career.get(p.name) ?? {
        name: p.name,
        kills: 0,
        deaths: 0,
        bonus: 0,
        played: 0,
        wins: 0,
      }
      career.set(p.name, {
        ...c,
        kills: c.kills + p.kills,
        deaths: c.deaths + p.deaths,
        bonus: c.bonus + (result.teamCount + 1 - p.teamRank) * TEAM_RANK_WEIGHT,
        played: c.played + 1,
        wins: c.wins + (p.teamRank === 1 ? 1 : 0),
        team: p.team,
        tier: p.nextTier,
      })
    }

    const joined = new Map(result.players.map((p) => [p.name, p]))
    const players = [...career.values()]
      .map((c) => {
        const kd = ratio(c.kills, c.deaths)
        const now = joined.get(c.name)
        return {
          ...c,
          kd,
          score: kd * KD_WEIGHT + c.bonus / c.played,
          joined: Boolean(now),
          tier: now?.tier ?? c.tier,
          nextTier: c.tier,
          move: now?.move ?? MOVE.HOLD,
        }
      })
      .sort(byScore)

    const nextTiers = Array.from({ length: TIER_COUNT }, () => [])
    players.forEach((p, i) => {
      p.rank = i + 1
      p.previousRank = previousRanks.get(p.name) ?? null
      p.tierPos = nextTiers[p.nextTier].push(p)
    })
    previousRanks = new Map(players.map((p) => [p.name, p.rank]))

    return {
      ...tournament,
      n: index + 1,
      id: seasonId(index + 1),
      winner: tournament.teams.find((t) => t.rank === 1)?.players.map(([name]) => name) ?? [],
      standings: {
        players,
        nextTiers,
        promote: result.promote,
        teamCount: result.teamCount,
        totals: summarize(players),
      },
    }
  })
}

/** 선수가 참가한 대회와 그 대회의 성적, 마친 뒤의 통합 순위. */
export function playerHistory(seasons, name) {
  return seasons.flatMap((season) => {
    const player = season.standings.players.find((p) => p.name === name)
    if (!player?.joined) return []
    const team = season.teams.find((t) => t.players.some((p) => p[0] === name))
    const [, kills, deaths] = team.players.find((p) => p[0] === name)
    return [
      {
        season,
        team: team.name,
        teamRank: team.rank,
        won: team.rank === 1,
        kills,
        deaths,
        kd: ratio(kills, deaths),
        rank: player.rank,
        tier: player.tier,
        move: player.move,
      },
    ]
  })
}

/** 등록만 하고 아직 결과가 없는 대회. */
export function upcomingOf({ results, tournaments = [] }) {
  const played = Math.max(0, ...results.map((r) => r.n))
  return tournaments.filter((t) => t.n > played).sort((a, b) => a.n - b.n)
}

/** 팀별 성적. 그 대회 하나만 셉니다. */
export function teamStats(season) {
  return season.teams
    .map(({ name, rank, players }) => {
      const sum = (at) => players.reduce((total, p) => total + p[at], 0)
      const best = players.reduce((a, b) => (ratio(b[1], b[2]) > ratio(a[1], a[2]) ? b : a))
      return {
        name,
        rank,
        kills: sum(1),
        deaths: sum(2),
        kd: ratio(sum(1), sum(2)),
        best: best[0],
        members: players.map((p) => p[0]),
      }
    })
    .sort((a, b) => a.rank - b.rank)
}

/** 순위나 승격·강등을 틀어지게 하는 빠진 입력을 찾습니다. */
export function findIssues(season) {
  if (season.teams.length === 0) return [`${season.label} 결과가 아직 없습니다.`]

  const ranks = season.teams.map((t) => t.rank)
  const missing = Array.from({ length: Math.max(...ranks) }, (_, i) => i + 1).filter(
    (rank) => !ranks.includes(rank)
  )
  return [
    ...season.teams
      .filter((t) => t.players.length !== TIER_COUNT)
      .map((t) => `${t.name} 선수가 ${TIER_COUNT}명이 아니라 ${t.players.length}명입니다.`),
    ...(missing.length ? [`${missing.join(', ')}등 팀이 비어 있습니다.`] : []),
    ...(season.standings.promote === 0 && season.promote !== 0
      ? ['티어마다 2명 이상이어야 승격·강등이 계산됩니다.']
      : []),
    ...(season.heldOn ? [] : ['대회 날짜가 없습니다.']),
  ]
}
