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

  it('1회 대회 시드가 스키마에 들어갑니다', async () => {
    const seed = readFileSync(new URL('./seed.sql', import.meta.url), 'utf8')
    for (const sql of seed.split(';').filter((s) => s.trim())) await env.DB.prepare(sql).run()
    expect((await league()).results).toHaveLength(21)
  })
})
