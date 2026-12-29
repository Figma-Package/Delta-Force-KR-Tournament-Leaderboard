import { describe, expect, it } from 'vitest'
import { isDown, isUp, JUMP_SIZE, MOVE, TIER_COUNT } from '../config/constants'
import DEFAULT_DATA from '../data/seasons.json'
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
    expect(standings.tiers[0].some((p) => isUp(p.move))).toBe(false)
    expect(standings.tiers[TIER_COUNT - 1].some((p) => isDown(p.move))).toBe(false)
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

  it('합계의 승격·강등 수가 실제 이동 수와 맞습니다 (2단 포함)', () => {
    const { players, totals } = standings
    expect(totals.promoted).toBe(players.filter((p) => isUp(p.move)).length)
    expect(totals.relegated).toBe(players.filter((p) => isDown(p.move)).length)
  })
})

/**
 * 2단 이동 시나리오. 팀 4개(티어당 4명)에서 T0의 3티어 선수만 압도적으로 잘하고
 * 같은 팀 1티어 선수는 최악이라, 정확히 한 쌍이 자리를 맞바꿔야 합니다.
 */
function seasonFromKills(killsByTeam, promote = 2) {
  return {
    id: 'JUMP',
    promote,
    teams: killsByTeam.map((row, t) => ({
      name: `T${t}`,
      rank: t + 1,
      players: row.map((k, tier) => [`T${t}-${tier}`, k, 1]),
    })),
  }
}

const JUMP_SEASON = seasonFromKills([
  [0, 5, 20], // T0: 1티어 최악(8점), 3티어 최고(208점)
  [6, 5, 4],
  [6, 5, 4],
  [6, 5, 4],
])

describe('2단 승급·강등', () => {
  const s = buildStandings(JUMP_SEASON)
  const find = (name) => s.players.find((p) => p.name === name)

  it('전체 1위인 3티어 선수는 1티어로 두 단계 올라갑니다', () => {
    const star = find('T0-2')
    expect(star.rank).toBe(1)
    expect(star.move).toBe(MOVE.UP2)
    expect(star.nextTier).toBe(star.tier - JUMP_SIZE)
    expect(star.nextTier).toBe(0)
  })

  it('전체 꼴찌인 1티어 선수는 3티어로 두 단계 내려갑니다', () => {
    const dud = find('T0-0')
    expect(dud.move).toBe(MOVE.DOWN2)
    expect(dud.nextTier).toBe(dud.tier + JUMP_SIZE)
    expect(dud.nextTier).toBe(TIER_COUNT - 1)
  })

  it('2단 승급과 2단 강등은 항상 짝을 이룹니다', () => {
    const up2 = s.players.filter((p) => p.move === MOVE.UP2).length
    const down2 = s.players.filter((p) => p.move === MOVE.DOWN2).length
    expect(up2).toBe(down2)
    expect(s.swaps).toHaveLength(up2)
  })

  it('2단 이동이 생겨도 티어별 인원이 그대로입니다', () => {
    expect(s.nextTiers.map((t) => t.length)).toEqual(s.tiers.map((t) => t.length))
    expect(s.nextTiers.map((t) => t.length)).toEqual([4, 4, 4])
  })

  it('2단 이동은 지나간 경계의 일반 이동 인원을 하나씩 줄입니다', () => {
    // promote 2에 스왑 1건이므로 경계마다 일반 이동은 1명씩만 남습니다.
    expect(s.swaps).toHaveLength(1)
    expect(s.players.filter((p) => p.move === MOVE.UP)).toHaveLength(2) // 3→2티어, 2→1티어 각 1명
    expect(s.players.filter((p) => p.move === MOVE.DOWN)).toHaveLength(2)
  })

  it('건너뛴 2티어는 인원이 줄지도 늘지도 않습니다', () => {
    const midBefore = s.tiers[1].length
    const midAfter = s.nextTiers[1].length
    expect(midAfter).toBe(midBefore)
  })

  it('2단 이동 수는 promote를 넘지 않습니다', () => {
    expect(
      buildStandings(
        seasonFromKills(
          JUMP_SEASON.teams.map((t) => t.players.map((p) => p[1])),
          1
        )
      ).swaps.length
    ).toBeLessThanOrEqual(1)
  })

  it('promote가 0이면 2단 이동도 없습니다', () => {
    const frozen = buildStandings(
      seasonFromKills(
        [
          [0, 5, 20],
          [6, 5, 4],
          [6, 5, 4],
          [6, 5, 4],
        ],
        0
      )
    )
    expect(frozen.swaps).toHaveLength(0)
    expect(frozen.players.every((p) => p.move === MOVE.HOLD)).toBe(true)
  })

  it('실력 차가 크지 않으면 2단 이동이 일어나지 않습니다', () => {
    // 티어 순서대로 잘하는 정상적인 시즌 — 건너뛸 이유가 없습니다.
    const normal = buildStandings(
      seasonFromKills([
        [9, 6, 3],
        [8, 5, 2],
        [7, 4, 1],
        [6, 3, 0],
      ])
    )
    expect(normal.swaps).toHaveLength(0)
    expect(normal.totals.jumped).toBe(0)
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

  it('티어별 인원 7명이 유지됩니다', () => {
    expect(s01.nextTiers.map((t) => t.length)).toEqual([7, 7, 7])
  })

  it('에이전트햄부기는 3티어에서 1티어로 2단 승격합니다', () => {
    const p = s01.players.find((x) => x.name === '에이전트햄부기')
    expect(p.tier).toBe(2)
    expect(p.move).toBe(MOVE.UP2)
    expect(p.nextTier).toBe(0)
  })

  it('2단 이동은 한 쌍만 일어납니다', () => {
    expect(s01.totals.jumped).toBe(2) // 승격 1 + 강등 1
    expect(s01.swaps).toHaveLength(1)
    expect(s01.swaps[0].down.name).toBe('내가중빡이')
  })

  it('ZBCat은 자격에 못 미쳐 일반 승격에 그칩니다', () => {
    // 18.0점은 1티어 하위(12.0)보다 높지만 통합 순위로는 1티어 정원 밖입니다.
    const p = s01.players.find((x) => x.name === 'ZBCat')
    expect(p.move).toBe(MOVE.UP)
    expect(p.nextTier).toBe(1)
  })
})
