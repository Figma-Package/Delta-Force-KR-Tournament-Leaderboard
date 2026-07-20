import { TIER_COUNT } from './defaultData.js'

/**
 * 종합 점수 = (K/D × 10) + (팀 수 + 1 − 팀 순위) × 2
 * 데스가 0이면 K/D 대신 킬 수를 그대로 씁니다(0으로 나누기 방지).
 */
export function playerScore(kills, deaths, teamRank, teamCount) {
  const kd = deaths > 0 ? kills / deaths : kills
  return kd * 10 + (teamCount + 1 - teamRank) * 2
}

/**
 * 시즌 하나를 화면이 그대로 쓸 수 있는 형태로 만듭니다.
 * 티어별로 점수 내림차순 정렬해 상위/하위 promote명에 이동 방향을 붙이고,
 * 전체 통합 순위와 다음 시즌 로스터까지 계산합니다.
 */
export function buildStandings(season) {
  const teamCount = season.teams.length
  const promote = Math.max(0, Math.min(season.promote ?? 2, Math.floor(teamCount / 2)))

  const tiers = Array.from({ length: TIER_COUNT }, () => [])

  for (const team of season.teams) {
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
      p.tierPos = i + 1
      const rises = tier > 0 && i < promote
      const falls = tier < TIER_COUNT - 1 && i >= list.length - promote
      p.move = rises ? 'up' : falls ? 'down' : 'hold'
      p.nextTier = tier + (rises ? -1 : falls ? 1 : 0)
    })
  })

  // 리더보드는 티어와 무관하게 점수 하나로 줄 세웁니다.
  const players = tiers.flat().sort((a, b) => b.score - a.score || b.kd - a.kd)
  players.forEach((p, i) => {
    p.rank = i + 1
  })

  const nextTiers = Array.from({ length: TIER_COUNT }, () => [])
  for (const p of players) nextTiers[p.nextTier].push(p)
  for (const list of nextTiers) list.sort((a, b) => b.score - a.score)

  const kills = players.reduce((s, p) => s + p.kills, 0)
  const deaths = players.reduce((s, p) => s + p.deaths, 0)

  return {
    tiers,
    nextTiers,
    players,
    promote,
    teamCount,
    totals: {
      kills,
      deaths,
      leagueKd: deaths ? kills / deaths : kills,
      promoted: players.filter((p) => p.move === 'up').length,
      relegated: players.filter((p) => p.move === 'down').length,
    },
  }
}
