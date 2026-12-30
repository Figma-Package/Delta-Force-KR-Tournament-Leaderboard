import { describe, expect, it } from 'vitest'
import { MOVE } from '../config/constants'
import BASE from '../data/seasons.json'
import {
  buildLeague,
  findIssues,
  playerHistory,
  seedTiers,
  toTournaments,
  upcomingOf,
} from './league'
import { checkEntry } from './schema'
import { buildStandings } from './scoring'

const FIRST = { ...BASE.seasons[0], heldOn: null }
const find = (season, name) => season.standings.players.find((p) => p.name === name)

/** 1회의 승격·강등 결과대로 티어를 채운 2회 대회. 창근이 크게 활약하고 새 선수가 하나 있습니다. */
const SECOND = {
  label: '2회 대회',
  heldOn: '2027-01-10',
  promote: 1,
  teams: [
    {
      name: '가팀',
      rank: 1,
      players: [
        ['믕봉믕', 5, 5],
        ['진', 4, 4],
        ['창근', 40, 4],
      ],
    },
    {
      name: '나팀',
      rank: 2,
      players: [
        ['에펙할사람', 6, 3],
        ['ZBCat', 2, 4],
        ['새선수', 3, 3],
      ],
    },
  ],
}

describe('buildLeague', () => {
  const [first, second] = buildLeague([FIRST, SECOND])

  it('1회 순위는 대회 하나로 계산한 순위와 같습니다', () => {
    const names = (list) => list.map((p) => [p.name, p.rank, p.nextTier, p.move])
    expect(names(first.standings.players)).toEqual(names(buildStandings(FIRST).players))
  })

  it('회차 번호와 우승 분대를 붙입니다', () => {
    expect([second.n, second.id]).toEqual([2, 'S02'])
    expect(second.winner).toEqual(['믕봉믕', '진', '창근'])
  })

  it('킬·데스는 누적하고 팀 순위 보너스는 평균 냅니다', () => {
    const p = find(second, '창근')
    expect([p.kills, p.deaths, p.played, p.wins]).toEqual([40, 10, 2, 1])
    expect(p.round).toEqual({ kills: 40, deaths: 4, kd: 10 })
    // 누적 K/D 4 × 10 + (1회 4점 + 2회 4점) ÷ 2
    expect(p.score).toBe(44)
    expect(p.previousRank).toBe(21)
    expect(p.rank).toBeLessThan(21)
  })

  it('참가하지 않은 선수는 나온 대회에서만 보이고, 명단에는 그대로 남습니다', () => {
    const before = find(first, '에이전트햄부기')
    expect(find(second, '에이전트햄부기')).toBeUndefined()
    expect(second.roster.find((p) => p.name === '에이전트햄부기')).toBe(before)
    expect(second.standings.players.map((p) => p.rank)).toEqual([1, 2, 3, 4, 5, 6])
    expect(second.standings.nextTiers.flat()).toHaveLength(6)
    expect(second.roster).toHaveLength(22)
  })

  it('한 대회를 쉬어도 티어와 누적 성적이 이어집니다', () => {
    const third = {
      ...SECOND,
      teams: [{ name: '다팀', rank: 1, players: [['에이전트햄부기', 2, 2]] }],
    }
    const back = find(buildLeague([FIRST, SECOND, third])[2], '에이전트햄부기')
    expect(back).toMatchObject({ tier: 0, kills: 12, deaths: 4, played: 2, previousRank: null })
  })

  it('처음 나온 선수는 앞선 순위가 없습니다', () => {
    expect(find(first, '새선수')).toBeUndefined()
    expect(find(second, '새선수').previousRank).toBeNull()
  })

  it('이력에는 참가한 대회만, 그 대회의 성적으로 나옵니다', () => {
    const seasons = [first, second]
    expect(playerHistory(seasons, '창근')).toMatchObject([
      { team: 'C팀', kills: 0, deaths: 6, won: false },
      { team: '가팀', kills: 40, deaths: 4, won: true },
    ])
    expect(playerHistory(seasons, '에이전트햄부기')).toHaveLength(1)
    expect(playerHistory(seasons, '없는사람')).toEqual([])
  })
})

describe('toTournaments', () => {
  const row = (n, name, team, teamRank, kills, deaths) => ({
    n,
    name,
    team,
    teamRank,
    kills,
    deaths,
  })

  it('선수별 결과를 묶으면 원본 대회와 같은 순위가 나옵니다', () => {
    const roster = []
    const results = []
    for (const team of FIRST.teams)
      team.players.forEach(([name, kills, deaths], tier) => {
        roster.push({ name, tier })
        results.push(row(1, name, team.name, team.rank, kills, deaths))
      })
    const pick = (list) => list.map((p) => [p.name, p.score, p.move, p.nextTier])
    const [season] = buildLeague(toTournaments({ roster, results }))
    expect(pick(season.standings.players)).toEqual(pick(buildStandings(FIRST).players))
    expect(season.winner).toEqual(['믕봉믕', '델델델델델', '에이전트햄부기'])
  })

  it('일부만 등록한 대회는 아무도 움직이지 않고 보너스가 음수가 되지 않습니다', () => {
    const roster = [{ name: '가', tier: 2 }]
    const [season] = buildLeague(toTournaments({ roster, results: [row(1, '가', '갑', 5, 4, 2)] }))
    expect(find(season, '가')).toMatchObject({ score: 22, move: MOVE.HOLD, tier: 2 })
    expect(season.winner).toEqual([])
  })

  it('두 번째 대회의 티어는 첫 대회 결과를 따릅니다', () => {
    const roster = FIRST.teams.flatMap((t) => t.players.map(([name], tier) => ({ name, tier })))
    const results = FIRST.teams.flatMap((t) =>
      t.players.map(([name, k, d]) => row(1, name, t.name, t.rank, k, d))
    )
    results.push(row(2, '에이전트햄부기', '새팀', 1, 5, 5))
    const second = buildLeague(toTournaments({ roster, results }))[1]
    expect(find(second, '에이전트햄부기').tier).toBe(0)
  })

  it('대회 정보를 붙이고, 결과가 없는 대회는 예정으로 나눕니다', () => {
    const cup = (n) => ({ n, label: `${n}번째 컵`, heldOn: null, promote: 0, video: null })
    const rows = {
      roster: [{ name: '가', tier: 0 }],
      results: [row(1, '가', '갑', 1, 4, 2)],
      tournaments: [cup(2), cup(1)],
    }
    expect(toTournaments(rows)).toMatchObject([{ label: '1번째 컵', promote: 0 }])
    expect(upcomingOf(rows)).toEqual([cup(2)])
  })

  it('결과가 하나도 없어도 빈 1회 대회를 그립니다', () => {
    const [season] = buildLeague(toTournaments({ roster: [], results: [] }))
    expect(season.standings.players).toEqual([])
  })
})

it('처음 나온 선수의 티어는 점수순으로 셋으로 나눕니다', () => {
  const player = (name, kills) => ({ name, kills, deaths: 1 })
  const tiers = seedTiers([
    { name: '갑', rank: 1, players: [player('가', 1), player('나', 9), player('다', 5)] },
    { name: '을', rank: 2, players: [player('라', 8), player('마', 4), player('바', 0)] },
  ])
  expect(Object.fromEntries(tiers)).toEqual({ 나: 0, 라: 0, 다: 1, 마: 1, 가: 2, 바: 2 })
})

describe('대회 점검', () => {
  it('빠진 입력을 알려 줍니다', () => {
    const [season] = buildLeague([{ ...FIRST, heldOn: '2026-12-01' }])
    expect(findIssues(season)).toEqual([])
    const teams = FIRST.teams.filter((t) => t.rank !== 2)
    teams[0] = { ...teams[0], players: teams[0].players.slice(0, 2) }
    const issues = findIssues(buildLeague([{ ...FIRST, teams }])[0]).join(' ')
    for (const word of ['2명입니다', '2등 팀', '날짜']) expect(issues).toMatch(word)
  })
})

describe('checkEntry', () => {
  const ENTRY = {
    name: '새선수',
    tier: 2,
    results: [{ n: 1, team: '갑', teamRank: 3, kills: 4, deaths: 0 }],
  }
  const change = (edit) => {
    const entry = structuredClone(ENTRY)
    edit(entry)
    return checkEntry(entry)
  }

  it('올바른 선수는 통과합니다', () => expect(checkEntry(ENTRY)).toBeNull())

  it('저장하면 순위가 틀어질 입력을 막습니다', () => {
    expect(checkEntry(null)).toMatch('이름')
    expect(change((e) => (e.name = ' '))).toMatch('이름')
    expect(change((e) => (e.tier = 3))).toMatch('티어')
    expect(change((e) => (e.results = []))).toMatch('하나 이상')
    expect(change((e) => (e.results[0].team = ''))).toMatch('팀 이름')
    expect(change((e) => (e.results[0].teamRank = 0))).toMatch('등수')
    expect(change((e) => (e.results[0].kills = -1))).toMatch('정수')
    expect(change((e) => (e.results[0].deaths = null))).toMatch('정수')
    expect(change((e) => e.results.push(e.results[0]))).toMatch('두 번')
  })
})
