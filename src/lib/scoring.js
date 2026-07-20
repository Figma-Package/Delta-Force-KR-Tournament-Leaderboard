import { TIER_COUNT } from './defaultData.js'

/**
 * 종합 점수 = (K/D × 10) + (8 − 팀 순위) × 2
 * 데스가 0이면 K/D 대신 킬 수를 그대로 씁니다(0으로 나누기 방지).
 */
export function playerScore(kills, deaths, teamRank, teamCount) {
  const kd = deaths > 0 ? kills / deaths : kills
  return kd * 10 + (teamCount + 1 - teamRank) * 2
}

/**
 * 원본 데이터를 화면이 그대로 쓸 수 있는 형태로 만듭니다.
 * 티어별로 점수 내림차순 정렬하고, 상위/하위 promote명에 이동 방향을 붙인 뒤,
 * 이동을 반영한 다음 시즌 로스터까지 계산합니다.
 */
export function buildStandings(data) {
  const teamCount = data.teams.length
  const promote = Math.max(0, Math.min(data.promote ?? 2, Math.floor(teamCount / 2)))

  const tiers = Array.from({ length: TIER_COUNT }, () => [])

  for (const team of data.teams) {
    team.players.slice(0, TIER_COUNT).forEach(([name, kills, deaths], tier) => {
      tiers[tier].push({
        name,
        kills,
        deaths,
        kd: deaths > 0 ? kills / deaths : kills,
        team: team.name,
        teamRank: team.rank,
        tier,
        score: playerScore(kills, deaths, team.rank, teamCount),
      })
    })
  }

  tiers.forEach((list, tier) => {
    list.sort((a, b) => b.score - a.score || b.kd - a.kd)
    list.forEach((p, i) => {
      p.pos = i + 1
      const rises = tier > 0 && i < promote
      const falls = tier < TIER_COUNT - 1 && i >= list.length - promote
      p.move = rises ? 'up' : falls ? 'down' : 'hold'
      p.nextTier = tier + (rises ? -1 : falls ? 1 : 0)
    })
  })

  const players = tiers.flat()

  const nextTiers = Array.from({ length: TIER_COUNT }, () => [])
  for (const p of players) nextTiers[p.nextTier].push(p)
  for (const list of nextTiers) list.sort((a, b) => b.score - a.score)

  const totalKills = players.reduce((s, p) => s + p.kills, 0)
  const totalDeaths = players.reduce((s, p) => s + p.deaths, 0)

  return {
    tiers,
    nextTiers,
    players,
    promote,
    teamCount,
    totals: {
      kills: totalKills,
      deaths: totalDeaths,
      leagueKd: totalDeaths ? totalKills / totalDeaths : totalKills,
      top: [...players].sort((a, b) => b.score - a.score)[0],
      moved: players.filter((p) => p.move !== 'hold').length,
    },
  }
}

/** 팀 단위 합계 — 원본 기록 표에서 씁니다. */
export function teamTotals(team) {
  const kills = team.players.reduce((s, p) => s + p[1], 0)
  const deaths = team.players.reduce((s, p) => s + p[2], 0)
  return { kills, deaths, kd: deaths ? kills / deaths : kills }
}
