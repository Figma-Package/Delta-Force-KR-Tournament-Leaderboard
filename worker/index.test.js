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
const ENTRY = { name: '창근', tier: 2, results: [result()] }
const add = (body) => call('POST', '/players', { ...AUTH, body })
const update = (body) => call('PUT', '/players', { ...AUTH, body })

describe('전적 서버', () => {
  it('등록한 선수를 누구나 읽고, 관리자가 지울 수 있습니다', async () => {
    expect((await add(ENTRY)).status).toBe(200)
    expect(await league()).toEqual({
      roster: [{ name: '창근', tier: 2 }],
      results: [{ name: '창근', ...result() }],
      tournaments: [],
      notices: [],
    })
    await add({ ...ENTRY, name: '남는선수' })
    await call('DELETE', `/players/${encodeURIComponent('창근')}`, AUTH)
    const after = await league()
    expect([after.roster.length, after.results.length]).toEqual([1, 1])
    expect(after.results[0].name).toBe('남는선수')
  })

  it('로그인 없이는 쓰거나 지울 수 없습니다', async () => {
    expect((await call('POST', '/players', { body: ENTRY })).status).toBe(401)
    expect((await call('PUT', '/players', { body: ENTRY })).status).toBe(401)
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

  it('틀린 입력은 받지 않습니다', async () => {
    for (const kills of [-1, 1.5, '3', 1000, null])
      expect((await add({ ...ENTRY, results: [result({ kills })] })).status).toBe(400)
    expect((await call('POST', '/players', AUTH)).status).toBe(400)
  })

  it('이미 있는 선수를 다시 등록해도 기록을 덮어쓰지 않습니다', async () => {
    await add(ENTRY)
    expect((await add({ ...ENTRY, results: [result({ kills: 0 })] })).status).toBe(409)
    expect((await league()).results[0].kills).toBe(9)
    expect((await update({ ...ENTRY, name: '없는선수' })).status).toBe(404)
  })

  it('여러 대회를 한 번에 저장하고, 수정하면 전체가 바뀝니다', async () => {
    await add(ENTRY)
    expect((await update({ ...ENTRY, results: [result(), result({ n: 2 })] })).status).toBe(200)
    expect((await league()).results.map((r) => r.n)).toEqual([1, 2])
    await update({ ...ENTRY, results: [result({ n: 2, kills: 3 })] })
    expect((await league()).results).toEqual([{ name: '창근', ...result({ n: 2, kills: 3 }) }])
  })

  it('회차를 건너뛸 수 없습니다', async () => {
    expect((await add({ ...ENTRY, results: [result({ n: 2 })] })).status).toBe(409)
  })

  it('한 대회에서 팀과 등수는 하나씩만 짝지어집니다', async () => {
    await add(ENTRY)
    const other = (over) => ({ ...ENTRY, name: '다른선수', results: [result(over)] })
    expect((await add(other({ teamRank: 2 }))).status).toBe(409)
    expect((await add(other({ team: 'D팀' }))).status).toBe(409)
    expect((await add(other())).status).toBe(200)
  })

  it('소속 선수의 팀 등수를 고치면 팀원 모두 바뀝니다', async () => {
    await add(ENTRY)
    await add({ ...ENTRY, name: '팀원' })
    expect((await update({ ...ENTRY, results: [result({ teamRank: 1 })] })).status).toBe(200)
    expect((await league()).results.map((r) => r.teamRank)).toEqual([1, 1])
  })

  it('이름을 바꾸면 기록이 새 이름으로 옮겨 갑니다', async () => {
    await add(ENTRY)
    await add({ ...ENTRY, name: '팀원' })
    expect((await update({ ...ENTRY, name: '팀원', from: '창근' })).status).toBe(409)
    expect((await update({ ...ENTRY, name: '새이름', from: '없는선수' })).status).toBe(404)
    expect((await update({ ...ENTRY, name: '새이름', from: '창근' })).status).toBe(200)
    const { roster, results } = await league()
    expect(roster.map((p) => p.name).sort()).toEqual(['새이름', '팀원'])
    expect(results.map((r) => r.name).sort()).toEqual(['새이름', '팀원'])
  })

  const member = (name, over) => ({ name, tier: 0, kills: 5, deaths: 2, ...over })
  const saveRound = (n, teams) => call('PUT', '/rounds', { ...AUTH, body: { n, teams } })

  it('대회 결과를 통째로 저장하면 그 대회만 바뀝니다', async () => {
    await add(ENTRY)
    await add({ ...ENTRY, name: '빠질선수' })
    const team = (over) => ({ name: 'C팀', rank: 1, players: [member('창근')], ...over })
    expect((await saveRound(2, [team({ players: [member('창근'), member('신입')] })])).status).toBe(
      200
    )
    // 창근은 1회에 이미 나왔으므로 첫 참가 티어를 지킵니다.
    expect((await league()).roster).toContainEqual({ name: '창근', tier: 2 })
    expect((await league()).roster).toContainEqual({ name: '신입', tier: 0 })

    await saveRound(1, [team({ players: [member('창근', { tier: 1, kills: 7 })] })])
    const { roster, results } = await league()
    expect(roster).toContainEqual({ name: '창근', tier: 1 })
    expect(roster.some((p) => p.name === '빠질선수')).toBe(false)
    expect(results.filter((r) => r.n === 1)).toEqual([
      { n: 1, name: '창근', team: 'C팀', teamRank: 1, kills: 7, deaths: 2 },
    ])
    expect(results.filter((r) => r.n === 2)).toHaveLength(2)
  })

  it('앞뒤가 맞지 않는 대회 결과는 받지 않습니다', async () => {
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
    await saveRound(1, [{ name: '갑', rank: 1, players: [member('가')] }])
    await saveCup({ n: 2, label: '봄컵' })
    expect((await call('DELETE', '/tournaments/1', AUTH)).status).toBe(409)
    await call('DELETE', '/tournaments/2', AUTH)
    expect((await league()).tournaments).toEqual([CUP])
    await call('DELETE', '/tournaments/1', AUTH)
    expect(await league()).toEqual({ roster: [], results: [], tournaments: [], notices: [] })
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

  it('소식을 올리고 고치고 지웁니다', async () => {
    const notice = { title: '2회 대회 안내', body: '1월 10일에 합니다.' }
    expect(
      (await call('POST', '/notices', { ...AUTH, body: { ...notice, title: ' ' } })).status
    ).toBe(400)
    expect(
      (await call('POST', '/notices', { ...AUTH, body: { ...notice, body: '<p>&nbsp;<br></p>' } }))
        .status
    ).toBe(400)
    await call('POST', '/notices', { ...AUTH, body: notice })
    const [saved] = (await league()).notices
    expect(saved).toMatchObject(notice)
    await call('PUT', '/notices', { ...AUTH, body: { ...notice, id: saved.id, body: '연기' } })
    expect((await league()).notices).toEqual([{ ...saved, body: '연기' }])
    await call('DELETE', `/notices/${saved.id}`, AUTH)
    expect((await league()).notices).toEqual([])
    expect((await call('DELETE', `/notices/${saved.id}`, AUTH)).status).toBe(404)
  })

  it('변경 직전으로 되돌리고, 되돌린 것도 다시 되돌립니다', async () => {
    await add(ENTRY)
    await saveCup()
    await call('POST', '/notices', { ...AUTH, body: { title: '안내', body: '내용' } })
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
      ['POST', '/notices'],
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
