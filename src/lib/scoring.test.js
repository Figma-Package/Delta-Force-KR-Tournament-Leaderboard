import { describe, expect, it } from 'vitest'
import { MOVE, TIER_COUNT } from '../config/constants'
import { DEFAULT_DATA } from '../data/seasons'
import { buildStandings, playerScore, ratio } from './scoring'

/** 팀 n개짜리 시즌을 만듭니다. 선수 이름은 "T{팀}-{티어}" 로 붙습니다. */
function makeSeason(teamCount, promote = 2) {
  return {
    id: 'TEST',
    promote,
    teams: Array.from({ length: teamCount }, (_, t) => ({
      name: `T${t}`,
      rank: t + 1,
      players: Array.from({ length: TIER_COUNT }, (_, tier) => [`T${t}-${tier}`, teamCount - t, 1]),
    })),
  }
}

describe('ratio', () => {
  it('데스가 0이면 킬 수를 그대로 돌려줍니다', () => {
    expect(ratio(7, 0)).toBe(7)
  })

  it('킬과 데스가 모두 0이면 0입니다', () => {
    expect(ratio(0, 0)).toBe(0)
  })
})

describe('playerScore', () => {
  it('1위 팀의 K/D 2.0 선수는 (2 × 10) + (7 + 1 − 1) × 2 = 34점', () => {
    expect(playerScore(10, 5, 1, 7)).toBe(34)
  })

  it('꼴찌 팀은 팀 보너스가 2점뿐입니다', () => {
    expect(playerScore(0, 5, 7, 7)).toBe(2)
  })
})

describe('buildStandings', () => {
  const standings = buildStandings(makeSeason(7))

  it('모든 선수에게 통합 순위를 1부터 매깁니다', () => {
    expect(standings.players).toHaveLength(7 * TIER_COUNT)
    expect(standings.players.map((p) => p.rank)).toEqual(standings.players.map((_, i) => i + 1))
  })

  it('통합 순위는 점수 내림차순입니다', () => {
    const scores = standings.players.map((p) => p.score)
    expect([...scores].sort((a, b) => b - a)).toEqual(scores)
  })

  it('1티어에는 승격이, 마지막 티어에는 강등이 없습니다', () => {
    expect(standings.tiers[0].some((p) => p.move === MOVE.UP)).toBe(false)
    expect(standings.tiers[TIER_COUNT - 1].some((p) => p.move === MOVE.DOWN)).toBe(false)
  })

  it('승격과 강등 인원이 같아 티어별 인원이 유지됩니다', () => {
    const before = standings.tiers.map((t) => t.length)
    const after = standings.nextTiers.map((t) => t.length)
    expect(after).toEqual(before)
  })

  it('이동 인원은 티어 인원의 절반을 넘지 않습니다', () => {
    // 팀 3개인데 promote 5를 요구해도 1명으로 깎입니다.
    expect(buildStandings(makeSeason(3, 5)).promote).toBe(1)
  })

  it('promote가 0이면 아무도 움직이지 않습니다', () => {
    const still = buildStandings(makeSeason(7, 0))
    expect(still.players.every((p) => p.move === MOVE.HOLD)).toBe(true)
    expect(still.totals.promoted).toBe(0)
  })

  it('합계의 승격·강등 수가 실제 이동 수와 맞습니다', () => {
    const { players, totals } = standings
    expect(totals.promoted).toBe(players.filter((p) => p.move === MOVE.UP).length)
    expect(totals.relegated).toBe(players.filter((p) => p.move === MOVE.DOWN).length)
  })
})

describe('실제 시즌 데이터', () => {
  const s01 = buildStandings(DEFAULT_DATA.seasons[0])

  it('최고점은 3티어의 에이전트햄부기 64.0점입니다', () => {
    expect(s01.players[0].name).toBe('에이전트햄부기')
    expect(s01.players[0].score).toBeCloseTo(64, 5)
  })

  it('승격과 강등 인원이 같습니다', () => {
    expect(s01.totals.promoted).toBe(s01.totals.relegated)
  })
})
