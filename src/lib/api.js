/** 전적 서버(worker/) 호출. 로컬 서버를 쓰려면 VITE_API_URL을 줍니다. */
const API =
  import.meta.env.VITE_API_URL ?? 'https://delta-force-league.deltaforce-dcinside.workers.dev'

async function request(path, { method = 'GET', auth, body } = {}) {
  let res
  try {
    res = await fetch(API + path, {
      method,
      headers: auth ? { Authorization: `Basic ${auth}` } : {},
      body: body && JSON.stringify(body),
    })
  } catch {
    throw new Error('서버에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error ?? `서버 오류가 났습니다 (${res.status}).`)
  return data
}

/** btoa는 한글을 다루지 못해 UTF-8 바이트를 거칩니다. */
export const toAuth = (id, password) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(`${id}:${password}`)))

export const login = (auth) => request('/login', { auth })
export const fetchLeague = () => request('/league')

const send = (method, path) => (auth, body) => request(path, { method, auth, body })
const remove = (path) => (auth, id) =>
  request(`${path}/${encodeURIComponent(id)}`, { method: 'DELETE', auth })

/** 보내는 값의 모양은 lib/schema.js의 check 함수들이 정합니다. */
export const addPlayer = send('POST', '/players')
export const updatePlayer = send('PUT', '/players')
export const removePlayer = remove('/players')
export const saveRound = send('PUT', '/rounds')
export const saveTournament = send('PUT', '/tournaments')
export const removeTournament = remove('/tournaments')
export const addNotice = send('POST', '/notices')
export const updateNotice = send('PUT', '/notices')
export const removeNotice = remove('/notices')
export const fetchLogs = send('GET', '/logs')
export const restore = send('POST', '/restore')
