import { DEFAULT_PROMOTE, MOVE, TIER_COUNT } from '../config/constants'

/**
 * 점수 공식의 계수. 리그 성격을 바꾸는 손잡이라 이름을 붙여 밖으로 뺐습니다.
 * 개인 기여를 더 강조하려면 TEAM_RANK_WEIGHT를 낮춥니다.
 */
export const KD_WEIGHT = 10
export const TEAM_RANK_WEIGHT = 2

/** 데스가 0이면 0으로 나누게 되므로 킬 수를 그대로 K/D로 씁니다. */
export function ratio(kills, deaths) {
  return deaths > 0 ? kills / deaths : kills
}

/** 종합 점수 = (K/D × 10) + (팀 수 + 1 − 팀 순위) × 2 */
export function playerScore(kills, deaths, teamRank, teamCount) {
  return ratio(kills, deaths) * KD_WEIGHT + (teamCount + 1 - teamRank) * TEAM_RANK_WEIGHT
}

/** 점수 내림차순, 동점이면 K/D가 높은 쪽이 앞. 여러 곳에서 같은 기준을 써야 해 하나로 둡니다. */
const byScore = (a, b) => b.score - a.score || b.kd - a.kd

/** 이동 인원은 티어 인원의 절반을 넘을 수 없습니다(상·하위가 겹치면 규칙이 무너집니다). */
function resolvePromote(season, teamCount) {
  return Math.max(0, Math.min(season.promote ?? DEFAULT_PROMOTE, Math.floor(teamCount / 2)))
}

/** 팀 배열을 티어별 선수 목록으로 펼칩니다. players의 인덱스가 곧 티어입니다. */
function collectTiers(teams, teamCount) {
  const tiers = Array.from({ length: TIER_COUNT }, () => [])

  for (const team of teams) {
    team.players.slice(0, TIER_COUNT).forEach(([name, kills, deaths], tier) => {
      tiers[tier].push({
        name,
        kills,
        deaths,
        kd: ratio(kills, deaths),
        team: team.name,
        teamRank: team.rank,
        tier,
        score: playerScore(kills, deaths, team.rank, teamCount),
      })
    })
  }
  return tiers
}

/**
 * 티어 하나를 정렬하고 상·하위 promote명에 이동 방향을 붙입니다.
 * 1티어는 위가 없어 승격이, 마지막 티어는 아래가 없어 강등이 생기지 않습니다.
 */
function assignMoves(list, tier, promote) {
  list.sort(byScore)
  list.forEach((p, i) => {
    p.tierPos = i + 1
    const rises = tier > 0 && i < promote
    const falls = tier < TIER_COUNT - 1 && i >= list.length - promote
    p.move = rises ? MOVE.UP : falls ? MOVE.DOWN : MOVE.HOLD
    p.nextTier = tier + (rises ? -1 : falls ? 1 : 0)
  })
}

/** 이동을 적용한 뒤의 티어별 로스터. */
function buildNextTiers(players) {
  const nextTiers = Array.from({ length: TIER_COUNT }, () => [])
  for (const p of players) nextTiers[p.nextTier].push(p)
  for (const list of nextTiers) list.sort(byScore)
  return nextTiers
}

function summarize(players) {
  const kills = players.reduce((s, p) => s + p.kills, 0)
  const deaths = players.reduce((s, p) => s + p.deaths, 0)
  return {
    kills,
    deaths,
    leagueKd: ratio(kills, deaths),
    promoted: players.filter((p) => p.move === MOVE.UP).length,
    relegated: players.filter((p) => p.move === MOVE.DOWN).length,
  }
}

/**
 * 시즌 하나를 화면이 그대로 쓸 수 있는 형태로 만듭니다.
 * 티어별 이동 판정 → 통합 순위 → 다음 시즌 로스터 → 합계 순으로 쌓습니다.
 */
export function buildStandings(season) {
  const teamCount = season.teams.length
  const promote = resolvePromote(season, teamCount)

  const tiers = collectTiers(season.teams, teamCount)
  tiers.forEach((list, tier) => assignMoves(list, tier, promote))

  // 리더보드는 티어와 무관하게 점수 하나로 줄 세웁니다.
  const players = tiers.flat().sort(byScore)
  players.forEach((p, i) => {
    p.rank = i + 1
  })

  return {
    tiers,
    nextTiers: buildNextTiers(players),
    players,
    promote,
    teamCount,
    totals: summarize(players),
  }
}
