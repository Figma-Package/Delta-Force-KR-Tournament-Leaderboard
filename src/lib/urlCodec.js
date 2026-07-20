import { TIER_COUNT } from './defaultData.js'

/** JSON → UTF-8 → base64url. 주소창에 그대로 실을 수 있는 형태로 만듭니다. */
export function encode(data) {
  const bytes = new TextEncoder().encode(JSON.stringify(data))
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** base64url → UTF-8 → JSON. 형식이 깨졌으면 예외를 던집니다. */
export function decode(str) {
  let b64 = str.replace(/-/g, '+').replace(/_/g, '/')
  while (b64.length % 4) b64 += '='
  const bin = atob(b64)
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  return JSON.parse(new TextDecoder().decode(bytes))
}

/** 시즌 하나의 형태를 확인합니다. 문제가 있으면 한국어 문장을, 없으면 null을 돌려줍니다. */
function validateSeason(season, where) {
  if (!season || typeof season !== 'object') return `${where}이(가) 객체가 아닙니다.`
  if (typeof season.id !== 'string' || !season.id) return `${where}에 id(문자열)가 없습니다.`
  if (!Array.isArray(season.teams) || season.teams.length === 0)
    return `${season.id}의 teams 배열이 비어 있습니다.`

  for (const [i, team] of season.teams.entries()) {
    if (!team || typeof team.name !== 'string')
      return `${season.id} ${i + 1}번째 팀에 name(문자열)이 없습니다.`
    if (typeof team.rank !== 'number') return `${season.id} ${team.name}에 rank(숫자)가 없습니다.`
    if (!Array.isArray(team.players) || team.players.length !== TIER_COUNT)
      return `${season.id} ${team.name}의 players는 티어 순서대로 ${TIER_COUNT}명이어야 합니다.`

    for (const [j, p] of team.players.entries()) {
      if (
        !Array.isArray(p) ||
        p.length !== 3 ||
        typeof p[0] !== 'string' ||
        typeof p[1] !== 'number' ||
        typeof p[2] !== 'number'
      )
        return `${season.id} ${team.name} ${j + 1}번 선수는 [이름, 킬, 데스] 형식이어야 합니다.`
      if (p[1] < 0 || p[2] < 0)
        return `${season.id} ${team.name} ${p[0]}의 킬·데스는 0 이상이어야 합니다.`
    }
  }
  return null
}

export function validate(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data))
    return 'JSON 최상위는 객체여야 합니다.'
  if (!Array.isArray(data.seasons) || data.seasons.length === 0)
    return 'seasons 배열이 비어 있습니다.'

  const ids = new Set()
  for (const [i, season] of data.seasons.entries()) {
    const problem = validateSeason(season, `${i + 1}번째 시즌`)
    if (problem) return problem
    if (ids.has(season.id)) return `시즌 id "${season.id}"가 중복됩니다.`
    ids.add(season.id)
  }
  return null
}
