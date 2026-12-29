import { checkEntry } from '../src/lib/schema'

/** 저장소를 읽고 쓰는 동작. 관리자 확인은 index.js가 먼저 끝냅니다. */

export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '86400',
}
export const json = (body, status = 200) =>
  Response.json(body, { status, headers: { ...CORS, 'Cache-Control': 'no-store' } })

const exists = (name, env) =>
  env.DB.prepare('SELECT 1 AS ok FROM roster WHERE name = ?').bind(name).first()

/**
 * 팀 등수는 팀의 것이라, 한 대회에서 같은 팀이 두 등수를 갖거나 두 팀이 같은 등수를 가질 수 없습니다.
 * 이미 그 팀에 있던 선수를 고칠 때만 팀 등수를 바로잡는 것으로 보고 허용합니다.
 */
async function findProblem({ name, results }, env) {
  const { latest } = await env.DB.prepare(
    'SELECT COALESCE(MAX(n), 0) AS latest FROM results'
  ).first()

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

async function save(entry, env) {
  const problem = await findProblem(entry, env)
  if (problem) return json({ error: problem }, 409)

  const { name, tier, results } = entry
  await env.DB.batch([
    env.DB.prepare(
      'INSERT INTO roster (name, tier) VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET tier = excluded.tier'
    ).bind(name, tier),
    env.DB.prepare('DELETE FROM results WHERE name = ?').bind(name),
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
  return json({ ok: true })
}

export async function addPlayer(entry, env) {
  const problem = checkEntry(entry)
  if (problem) return json({ error: problem }, 400)
  if (await exists(entry.name, env))
    return json({ error: '이미 등록된 선수입니다. 선수목록에서 눌러 수정해 주세요.' }, 409)
  return save(entry, env)
}

export async function updatePlayer(entry, env) {
  const problem = checkEntry(entry)
  if (problem) return json({ error: problem }, 400)
  if (!(await exists(entry.name, env))) return json({ error: '등록되지 않은 선수입니다.' }, 404)
  return save(entry, env)
}

export async function removePlayer(name, env) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM results WHERE name = ?').bind(name),
    env.DB.prepare('DELETE FROM roster WHERE name = ?').bind(name),
  ])
  return json({ ok: true })
}

export async function readLeague(env) {
  const all = async (sql) => (await env.DB.prepare(sql).all()).results
  const [roster, results] = await Promise.all([
    all('SELECT name, tier FROM roster'),
    all('SELECT n, name, team, team_rank AS teamRank, kills, deaths FROM results ORDER BY rowid'),
  ])
  return json({ roster, results })
}
