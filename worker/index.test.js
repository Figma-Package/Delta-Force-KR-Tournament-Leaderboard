import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { beforeEach, describe, expect, it } from 'vitest'
import worker from './index'

/** D1과 같은 모양으로 감싼 메모리 SQLite. 스키마와 SQL이 실제로 도는지까지 봅니다. */
function fakeD1() {
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  const prepare = (sql, args = []) => ({
    bind: (...next) => prepare(sql, next),
    first: async () => db.prepare(sql).get(...args),
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => db.prepare(sql).run(...args),
  })
  return {
    prepare,
    batch: async (list) => {
      for (const s of list) await s.run()
    },
  }
}

let env
beforeEach(() => {
  env = { DB: fakeD1(), ADMIN: 'boss:secret!' }
})

const call = (method, path, { user, body } = {}) =>
  worker.fetch(
    new Request(`https://api.test${path}`, {
      method,
      headers: user ? { Authorization: `Basic ${btoa(user)}` } : {},
      body: body && JSON.stringify(body),
    }),
    env
  )
const league = async () => (await call('GET', '/league')).json()
const AUTH = { user: 'boss:secret!' }
const result = (over) => ({ n: 1, team: 'C팀', teamRank: 6, kills: 9, deaths: 1, ...over })
const add = (name) => call('POST', '/players', { ...AUTH, body: { name } })
const rename = (from, name) => call('PUT', '/players', { ...AUTH, body: { from, name } })
const member = (name, over) => ({ name, tier: 2, kills: 9, deaths: 1, ...over })
const saveRound = (n, teams) => call('PUT', '/rounds', { ...AUTH, body: { n, teams } })
/** 선수를 등록하고 1회 대회 C팀 6등으로 넣습니다. */
async function play(...names) {
  for (const name of names) await add(name)
  return saveRound(1, [{ name: 'C팀', rank: 6, players: names.map((name) => member(name)) }])
}

describe('전적 서버', () => {
  it('등록한 선수를 누구나 읽고, 관리자가 지울 수 있습니다', async () => {
    expect((await add('창근')).status).toBe(200)
    expect(await league()).toMatchObject({ roster: [{ name: '창근' }], results: [] })
    expect((await play('창근', '남는선수')).status).toBe(200)
    expect((await league()).results[0]).toEqual({ name: '창근', ...result() })
    await call('DELETE', `/players/${encodeURIComponent('창근')}`, AUTH)
    const after = await league()
    expect([after.roster.length, after.results.length]).toEqual([1, 1])
    expect(after.results[0].name).toBe('남는선수')
  })

  it('로그인 없이는 쓰거나 지울 수 없습니다', async () => {
    expect((await call('POST', '/players', { body: { name: '가' } })).status).toBe(401)
    expect((await call('PUT', '/players', { body: { name: '가' } })).status).toBe(401)
    expect((await call('DELETE', '/players/a', { user: 'boss:nope' })).status).toBe(401)
    expect((await league()).results).toEqual([])
  })

  it('아이디는 대소문자를 가리지 않고 비밀번호는 가립니다', async () => {
    expect((await call('GET', '/login', { user: 'Boss:secret! ' })).status).toBe(200)
    expect((await call('GET', '/login', { user: 'boss:Secret!' })).status).toBe(401)
  })

  it('계속 틀리면 맞는 비밀번호도 잠시 막습니다', async () => {
    for (let i = 0; i < 10; i++) await call('GET', '/login', { user: 'boss:nope' })
    expect((await call('GET', '/login', { user: 'boss:secret!' })).status).toBe(429)
  })

  it('계정이 설정되지 않은 서버는 아무도 들이지 않습니다', async () => {
    env.ADMIN = undefined
    expect((await call('GET', '/login', { user: ':' })).status).toBe(503)
  })

  it('이름이 비었거나 이미 있으면 등록하지 않고, 기록도 그대로 둡니다', async () => {
    await play('창근')
    for (const name of ['', ' 가', 3, 'ㄱ'.repeat(51)]) expect((await add(name)).status).toBe(400)
    expect((await call('POST', '/players', AUTH)).status).toBe(400)
    expect((await add('창근')).status).toBe(409)
    expect((await league()).results).toHaveLength(1)
  })

  it('이름을 바꾸면 기록이 새 이름으로 옮겨 갑니다', async () => {
    await play('창근', '팀원')
    expect((await rename('창근', '팀원')).status).toBe(409)
    expect((await rename('없는선수', '새이름')).status).toBe(404)
    expect((await rename('창근', '새이름')).status).toBe(200)
    const { roster, results } = await league()
    expect(roster).toContainEqual({ name: '새이름', tier: 2 })
    expect(roster.map((p) => p.name).sort()).toEqual(['새이름', '팀원'])
    expect(results.map((r) => r.name).sort()).toEqual(['새이름', '팀원'])
  })

  it('등록하지 않은 선수는 대회 결과에 넣을 수 없습니다', async () => {
    const res = await saveRound(1, [{ name: '갑', rank: 1, players: [member('유령')] }])
    expect([res.status, (await res.json()).error]).toEqual([409, expect.stringMatching('유령')])
    expect((await league()).roster).toEqual([])
  })

  it('대회 결과를 통째로 저장하면 그 대회만 바뀝니다', async () => {
    await play('창근', '빠질선수')
    await add('신입')
    const team = (over) => ({ name: 'C팀', rank: 1, players: [member('창근')], ...over })
    const both = [member('창근', { tier: 0 }), member('신입', { tier: 0 })]
    expect((await saveRound(2, [team({ players: both })])).status).toBe(200)
    // 창근은 1회에 이미 나왔으므로 첫 참가 티어를 지킵니다.
    expect((await league()).roster).toContainEqual({ name: '창근', tier: 2 })
    expect((await league()).roster).toContainEqual({ name: '신입', tier: 0 })

    await saveRound(1, [team({ players: [member('창근', { tier: 1, kills: 7 })] })])
    const { roster, results } = await league()
    expect(roster).toContainEqual({ name: '창근', tier: 1 })
    expect(roster.some((p) => p.name === '빠질선수')).toBe(true)
    expect(results.filter((r) => r.n === 1)).toEqual([
      { n: 1, name: '창근', team: 'C팀', teamRank: 1, kills: 7, deaths: 1 },
    ])
    expect(results.filter((r) => r.n === 2)).toHaveLength(2)
  })

  it('앞뒤가 맞지 않는 대회 결과는 받지 않습니다', async () => {
    await add('가')
    await add('나')
    const a = { name: '갑', rank: 1, players: [member('가')] }
    const b = { name: '을', rank: 2, players: [member('나')] }
    for (const teams of [
      [],
      [a, { ...b, name: '갑' }],
      [a, { ...b, rank: 1 }],
      [a, { ...b, players: [member('가')] }],
      [{ ...a, players: [member('가', { kills: -1 })] }],
      [{ ...a, players: [null] }],
    ])
      expect((await saveRound(1, teams)).status).toBe(400)
    expect((await saveRound(2, [a, b])).status).toBe(409)
    expect((await league()).results).toEqual([])
  })

  const CUP = { n: 1, label: '겨울컵', heldOn: '2027-01-10', promote: 1, video: null }
  const saveCup = (over) => call('PUT', '/tournaments', { ...AUTH, body: { ...CUP, ...over } })

  it('대회를 결과보다 먼저 등록하고, 마지막 대회부터 지웁니다', async () => {
    expect((await saveCup({ n: 2 })).status).toBe(409)
    expect((await saveCup()).status).toBe(200)
    await play('가')
    await saveCup({ n: 2, label: '봄컵' })
    expect((await call('DELETE', '/tournaments/1', AUTH)).status).toBe(409)
    await call('DELETE', '/tournaments/2', AUTH)
    expect((await league()).tournaments).toEqual([CUP])
    await call('DELETE', '/tournaments/1', AUTH)
    expect(await league()).toMatchObject({ roster: [{ name: '가' }], results: [], tournaments: [] })
  })

  it('대회 정보의 날짜와 링크를 확인합니다', async () => {
    for (const over of [
      { label: '' },
      { heldOn: '2027-13-01' },
      { heldOn: '내일' },
      { promote: 9 },
      { video: 'javascript:alert(1)' },
    ])
      expect((await saveCup(over)).status).toBe(400)
  })

  it('변경 직전으로 되돌리고, 되돌린 것도 다시 되돌립니다', async () => {
    await play('창근')
    await saveCup()
    const full = await league()
    await call('DELETE', `/players/${encodeURIComponent('창근')}`, AUTH)

    const logs = async () => (await (await call('GET', '/logs', AUTH)).json()).logs
    const restore = async () =>
      call('POST', '/restore', { ...AUTH, body: { id: (await logs())[0].id } })
    expect((await logs()).map((l) => l.action)[0]).toBe('선수 삭제: 창근')
    expect((await restore()).status).toBe(200)
    expect(await league()).toEqual(full)
    await restore()
    expect((await league()).results).toEqual([])
    expect((await call('POST', '/restore', { ...AUTH, body: { id: 999 } })).status).toBe(404)
    expect((await call('POST', '/restore', AUTH)).status).toBe(404)
  })

  it('새 메뉴도 로그인 없이는 쓸 수 없습니다', async () => {
    for (const [method, path] of [
      ['PUT', '/rounds'],
      ['PUT', '/tournaments'],
      ['DELETE', '/tournaments/1'],
      ['GET', '/logs'],
      ['POST', '/restore'],
    ])
      expect((await call(method, path)).status).toBe(401)
  })

  it('1회 대회 시드가 스키마에 들어갑니다', async () => {
    const seed = readFileSync(new URL('./seed.sql', import.meta.url), 'utf8')
    for (const sql of seed.split(';').filter((s) => s.trim())) await env.DB.prepare(sql).run()
    expect((await league()).results).toHaveLength(21)
  })
})
