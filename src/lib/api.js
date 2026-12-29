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
/** entry의 모양은 lib/schema.js의 checkEntry가 정합니다. 수정은 그 선수의 결과 전체를 바꿉니다. */
export const addPlayer = (auth, entry) => request('/players', { method: 'POST', auth, body: entry })
export const updatePlayer = (auth, entry) =>
  request('/players', { method: 'PUT', auth, body: entry })
export const removePlayer = (auth, name) =>
  request(`/players/${encodeURIComponent(name)}`, { method: 'DELETE', auth })
