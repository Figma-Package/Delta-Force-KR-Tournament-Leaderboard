import * as api from './handlers'

const { CORS, json } = api

/**
 * 전적 저장소. 읽기는 누구나, 쓰기는 관리자만 합니다.
 *
 *   GET    /league          선수, 대회 결과, 대회 정보, 소식 전부
 *   GET    /login           관리자 확인만
 *   POST   /players         선수 등록 {name, tier, results: [{n, team, teamRank, kills, deaths}]}
 *   PUT    /players         같은 모양으로 그 선수의 결과 전체를 바꿈. 이름을 바꿀 때는 from에 옛 이름
 *   DELETE /players/:name   선수와 그 선수의 결과를 지움
 *   PUT    /rounds          대회 하나의 결과를 통째로 바꿈 {n, teams: [{name, rank, players}]}
 *   PUT    /tournaments     대회 정보 {n, label, heldOn, promote, video}
 *   DELETE /tournaments/:n  마지막 대회와 그 결과를 지움
 *   POST   /notices         소식 {title, body}, PUT은 {id, title, body}
 *   DELETE /notices/:id
 *   GET    /logs            최근 변경 기록
 *   POST   /restore         {id} 그 변경 직전으로 전체를 되돌림
 *
 * 비밀번호는 코드가 아니라 ADMIN 시크릿("아이디:비밀번호", 아이디는 소문자)에 있습니다.
 */
const MAX_FAILURES = 10
const LOCK_SECONDS = 15 * 60

const digest = async (text) =>
  new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))

/** 해시끼리 끝까지 비교해, 걸린 시간으로 비밀번호를 짐작하지 못하게 합니다. */
async function sameSecret(a, b) {
  const [x, y] = await Promise.all([digest(a), digest(b)])
  return x.reduce((diff, byte, i) => diff | (byte ^ y[i]), 0) === 0
}

function readCredentials(request) {
  try {
    const b64 = request.headers.get('Authorization').replace(/^Basic /, '')
    const text = new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)))
    const at = text.indexOf(':')
    return `${text.slice(0, at).trim().toLowerCase()}:${text.slice(at + 1).trim()}`
  } catch {
    return ''
  }
}

/** 관리자가 아니면 돌려줄 응답을, 맞으면 null을 돌려줍니다. */
async function rejectUnlessAdmin(request, env) {
  if (!env.ADMIN) return json({ error: '서버에 관리자 계정이 설정되지 않았습니다.' }, 503)

  const ip = request.headers.get('CF-Connecting-IP') ?? 'local'
  const now = Math.floor(Date.now() / 1000)
  const { count } = await env.DB.prepare(
    'SELECT COUNT(*) AS count FROM login_failures WHERE ip = ? AND at > ?'
  )
    .bind(ip, now - LOCK_SECONDS)
    .first()
  if (count >= MAX_FAILURES)
    return json({ error: '로그인 시도가 너무 많습니다. 15분 뒤에 다시 시도해 주세요.' }, 429)

  if (await sameSecret(readCredentials(request), env.ADMIN)) return null

  await env.DB.batch([
    env.DB.prepare('INSERT INTO login_failures (ip, at) VALUES (?, ?)').bind(ip, now),
    env.DB.prepare('DELETE FROM login_failures WHERE at <= ?').bind(now - LOCK_SECONDS),
  ])
  return json(
    { error: '아이디 또는 비밀번호가 맞지 않습니다. 한/영과 Caps Lock을 확인해 주세요.' },
    401
  )
}

const WRITE = {
  'POST /players': api.addPlayer,
  'PUT /players': api.updatePlayer,
  'PUT /rounds': api.saveRound,
  'PUT /tournaments': api.saveTournament,
  'POST /notices': api.addNotice,
  'PUT /notices': api.updateNotice,
  'POST /restore': api.restore,
}
const REMOVE = {
  players: api.removePlayer,
  tournaments: api.removeTournament,
  notices: api.removeNotice,
}

async function handle(request, env) {
  const { pathname } = new URL(request.url)
  const { method } = request
  if (method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })

  if (method === 'GET' && pathname === '/league') return api.readLeague(env)

  const rejected = await rejectUnlessAdmin(request, env)
  if (rejected) return rejected

  if (method === 'GET' && pathname === '/login') return json({ ok: true })

  if (method === 'GET' && pathname === '/logs') return api.readLogs(env)

  const write = WRITE[`${method} ${pathname}`]
  if (write) return write(await request.json().catch(() => null), env)

  const [, kind, id] = pathname.match(/^\/(players|tournaments|notices)\/(.+)$/) ?? []
  if (method === 'DELETE' && kind) return REMOVE[kind](decodeURIComponent(id), env)
  return json({ error: '없는 주소입니다.' }, 404)
}

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env)
    } catch (e) {
      console.error(e)
      return json({ error: '서버 오류가 났습니다. 잠시 뒤 다시 시도해 주세요.' }, 500)
    }
  },
}
