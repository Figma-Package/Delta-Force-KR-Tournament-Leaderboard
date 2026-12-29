import { checkEntry, checkNotice, checkRound, checkTournament } from '../src/lib/schema'

/** 저장소를 읽고 쓰는 동작. 관리자 확인은 index.js가 먼저 끝냅니다. */

export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '86400',
}
export const json = (body, status = 200) =>
  Response.json(body, { status, headers: { ...CORS, 'Cache-Control': 'no-store' } })
const fail = (error, status = 400) => json({ error }, status)

const KEEP_LOGS = 100
const now = () => Math.floor(Date.now() / 1000)

/** 화면에 내보내고, 변경 기록에 담고, 되돌릴 때 다시 채우는 표. {열: 응답에서 쓰는 이름} */
const TABLES = {
  roster: { name: 'name', tier: 'tier' },
  results: {
    n: 'n',
    name: 'name',
    team: 'team',
    team_rank: 'teamRank',
    kills: 'kills',
    deaths: 'deaths',
  },
  tournaments: { n: 'n', label: 'label', held_on: 'heldOn', promote: 'promote', video: 'video' },
  notices: { id: 'id', title: 'title', body: 'body', created_at: 'createdAt' },
}

async function readAll(env) {
  const tables = await Promise.all(
    Object.entries(TABLES).map(async ([table, columns]) => {
      const list = Object.entries(columns).map(([column, key]) => `${column} AS ${key}`)
      const sql = `SELECT ${list.join(', ')} FROM ${table} ORDER BY rowid`
      return [table, (await env.DB.prepare(sql).all()).results]
    })
  )
  return Object.fromEntries(tables)
}

export const readLeague = async (env) => json(await readAll(env))

/** 저장은 모두 여기를 지납니다. 바꾸기 직전 상태를 함께 남겨 되돌릴 수 있게 합니다. */
async function commit(env, action, statements) {
  const before = JSON.stringify(await readAll(env))
  await env.DB.batch([
    env.DB.prepare('INSERT INTO logs (at, action, before) VALUES (?, ?, ?)').bind(
      now(),
      action,
      before
    ),
    env.DB.prepare('DELETE FROM logs WHERE id <= (SELECT MAX(id) FROM logs) - ?').bind(KEEP_LOGS),
    ...statements,
  ])
  return json({ ok: true })
}

/** 결과가 하나도 남지 않은 선수는 명단에서도 뺍니다. */
const prune = (env) =>
  env.DB.prepare('DELETE FROM roster WHERE name NOT IN (SELECT name FROM results)')

const exists = (name, env) =>
  env.DB.prepare('SELECT 1 AS ok FROM roster WHERE name = ?').bind(name).first()

const latestOf = async (table, env) =>
  (await env.DB.prepare(`SELECT COALESCE(MAX(n), 0) AS n FROM ${table}`).first()).n

/* ---------- 선수 ---------- */

/**
 * 팀 등수는 팀의 것이라, 한 대회에서 같은 팀이 두 등수를 갖거나 두 팀이 같은 등수를 가질 수 없습니다.
 * 이미 그 팀에 있던 선수를 고칠 때만 팀 등수를 바로잡는 것으로 보고 허용합니다.
 */
async function findProblem(name, results, env) {
  const latest = await latestOf('results', env)

  for (const r of results) {
    if (r.n > latest + 1) return `${latest + 1}회 대회부터 등록해 주세요.`
    const clash = await env.DB.prepare(
      `SELECT team, team_rank AS teamRank FROM results
       WHERE n = ?1 AND name <> ?2 AND (
         (team <> ?3 AND team_rank = ?4)
         OR (team = ?3 AND team_rank <> ?4
             AND NOT EXISTS (SELECT 1 FROM results WHERE n = ?1 AND name = ?2 AND team = ?3)))
       LIMIT 1`
    )
      .bind(r.n, name, r.team, r.teamRank)
      .first()
    if (clash)
      return `${r.n}회 대회 ${clash.teamRank}등은 이미 ${clash.team}(으)로 등록돼 있습니다.`
  }
  return null
}

const dropPlayer = (name, env) => [
  env.DB.prepare('DELETE FROM results WHERE name = ?').bind(name),
  env.DB.prepare('DELETE FROM roster WHERE name = ?').bind(name),
]

/** from은 지금 저장돼 있는 이름입니다. 이름을 바꾸지 않으면 name과 같습니다. */
async function savePlayer({ name, tier, results }, from, action, env) {
  const problem = await findProblem(from, results, env)
  if (problem) return fail(problem, 409)

  return commit(env, action, [
    ...dropPlayer(from, env),
    env.DB.prepare('INSERT INTO roster (name, tier) VALUES (?, ?)').bind(name, tier),
    ...results.flatMap((r) => [
      env.DB.prepare(
        'INSERT INTO results (n, name, team, team_rank, kills, deaths) VALUES (?, ?, ?, ?, ?, ?)'
      ).bind(r.n, name, r.team, r.teamRank, r.kills, r.deaths),
      env.DB.prepare('UPDATE results SET team_rank = ? WHERE n = ? AND team = ?').bind(
        r.teamRank,
        r.n,
        r.team
      ),
    ]),
  ])
}

export async function addPlayer(entry, env) {
  const problem = checkEntry(entry)
  if (problem) return fail(problem)
  if (await exists(entry.name, env))
    return fail('이미 등록된 선수입니다. 선수목록에서 눌러 수정해 주세요.', 409)
  return savePlayer(entry, entry.name, `선수 등록: ${entry.name}`, env)
}

export async function updatePlayer(entry, env) {
  const problem = checkEntry(entry)
  if (problem) return fail(problem)
  const { name } = entry
  const from = String(entry.from ?? name)
  if (!(await exists(from, env))) return fail('등록되지 않은 선수입니다.', 404)
  if (from === name) return savePlayer(entry, from, `선수 수정: ${name}`, env)
  if (await exists(name, env)) return fail(`${name} 선수가 이미 있습니다.`, 409)
  return savePlayer(entry, from, `선수 이름 변경: ${from} → ${name}`, env)
}

export async function removePlayer(name, env) {
  if (!(await exists(name, env))) return fail('등록되지 않은 선수입니다.', 404)
  return commit(env, `선수 삭제: ${name}`, dropPlayer(name, env))
}

/* ---------- 대회 ---------- */

/** 대회 하나의 결과를 통째로 바꿉니다. 이 대회가 첫 참가인 선수만 보낸 티어를 따릅니다. */
export async function saveRound(round, env) {
  const problem = checkRound(round)
  if (problem) return fail(problem)
  const { n, teams } = round
  const latest = await latestOf('results', env)
  if (n > latest + 1) return fail(`${latest + 1}회 대회 결과부터 입력해 주세요.`, 409)

  const rows = JSON.stringify(
    teams.flatMap((team) => team.players.map((p) => ({ ...p, team: team.name, rank: team.rank })))
  )
  return commit(env, `${n}회 대회 결과 저장`, [
    env.DB.prepare('DELETE FROM results WHERE n = ?').bind(n),
    env.DB.prepare(
      `INSERT INTO roster (name, tier)
       SELECT value ->> 'name', value ->> 'tier' FROM json_each(?1)
       WHERE value ->> 'name' NOT IN (SELECT name FROM results WHERE n < ?2)
       ON CONFLICT (name) DO UPDATE SET tier = excluded.tier`
    ).bind(rows, n),
    env.DB.prepare(
      `INSERT INTO results (n, name, team, team_rank, kills, deaths)
       SELECT ?2, value ->> 'name', value ->> 'team', value ->> 'rank',
              value ->> 'kills', value ->> 'deaths'
       FROM json_each(?1)`
    ).bind(rows, n),
    prune(env),
  ])
}

const latestRound = async (env) =>
  Math.max(await latestOf('results', env), await latestOf('tournaments', env))

export async function saveTournament(tournament, env) {
  const problem = checkTournament(tournament)
  if (problem) return fail(problem)
  const { n, label, heldOn, promote, video } = tournament
  const latest = await latestRound(env)
  if (n > latest + 1) return fail(`${latest + 1}회 대회부터 등록해 주세요.`, 409)

  return commit(env, `대회 정보 저장: ${label}`, [
    env.DB.prepare(
      'INSERT OR REPLACE INTO tournaments (n, label, held_on, promote, video) VALUES (?, ?, ?, ?, ?)'
    ).bind(n, label, heldOn, promote, video),
  ])
}

/** 회차가 비면 뒤 대회의 티어 계산이 어긋나므로 마지막 대회만 지웁니다. */
export async function removeTournament(id, env) {
  const n = Number(id)
  const latest = await latestRound(env)
  if (latest === 0 || n !== latest) return fail('마지막 대회만 삭제할 수 있습니다.', 409)
  return commit(env, `${n}회 대회 삭제`, [
    env.DB.prepare('DELETE FROM results WHERE n = ?').bind(n),
    env.DB.prepare('DELETE FROM tournaments WHERE n = ?').bind(n),
    prune(env),
  ])
}

/* ---------- 소식 ---------- */

export async function addNotice(notice, env) {
  const problem = checkNotice(notice)
  if (problem) return fail(problem)
  return commit(env, `소식 등록: ${notice.title}`, [
    env.DB.prepare('INSERT INTO notices (title, body, created_at) VALUES (?, ?, ?)').bind(
      notice.title,
      notice.body,
      now()
    ),
  ])
}

const findNotice = (id, env) =>
  env.DB.prepare('SELECT id, title FROM notices WHERE id = ?').bind(Number(id)).first()

export async function updateNotice(notice, env) {
  const problem = checkNotice(notice)
  if (problem) return fail(problem)
  const saved = await findNotice(notice.id, env)
  if (!saved) return fail('이미 삭제된 소식입니다.', 404)
  return commit(env, `소식 수정: ${notice.title}`, [
    env.DB.prepare('UPDATE notices SET title = ?, body = ? WHERE id = ?').bind(
      notice.title,
      notice.body,
      saved.id
    ),
  ])
}

export async function removeNotice(id, env) {
  const saved = await findNotice(id, env)
  if (!saved) return fail('이미 삭제된 소식입니다.', 404)
  return commit(env, `소식 삭제: ${saved.title}`, [
    env.DB.prepare('DELETE FROM notices WHERE id = ?').bind(saved.id),
  ])
}

/* ---------- 변경 기록 ---------- */

export async function readLogs(env) {
  const { results } = await env.DB.prepare('SELECT id, at, action FROM logs ORDER BY id DESC').all()
  return json({ logs: results })
}

/** 고른 변경이 일어나기 직전 상태로 전체를 돌립니다. 되돌린 일도 기록에 남아 다시 되돌릴 수 있습니다. */
export async function restore(body, env) {
  const log = await env.DB.prepare('SELECT action, before FROM logs WHERE id = ?')
    .bind(Number(body?.id))
    .first()
  if (!log) return fail('없는 변경 기록입니다.', 404)

  const before = JSON.parse(log.before)
  return commit(
    env,
    `되돌리기: "${log.action}" 이전으로`,
    Object.entries(TABLES).flatMap(([table, columns]) => [
      env.DB.prepare(`DELETE FROM ${table}`),
      env.DB.prepare(
        `INSERT INTO ${table} (${Object.keys(columns).join(', ')})
         SELECT ${Object.values(columns)
           .map((key) => `value ->> '${key}'`)
           .join(', ')} FROM json_each(?)`
      ).bind(JSON.stringify(before[table])),
    ])
  )
}
