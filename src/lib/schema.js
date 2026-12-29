import { TIER_COUNT } from '../config/constants'

/**
 * 주소로 들어온 데이터의 형태를 확인합니다.
 * 규칙을 표로 두고 한 곳에서 도니, 필드를 늘릴 때 표에만 한 줄 추가하면 됩니다.
 * 반환값은 사람이 읽을 한국어 문장이거나, 문제가 없으면 null입니다.
 */

const isNum = (v) => typeof v === 'number' && Number.isFinite(v)
const isStr = (v) => typeof v === 'string' && v.length > 0

/** [이름, 킬, 데스] 한 줄. */
function checkPlayer(p, where) {
  if (!Array.isArray(p) || p.length !== 3) return `${where}는 [이름, 킬, 데스] 형식이어야 합니다.`
  const [name, kills, deaths] = p
  if (!isStr(name)) return `${where}의 이름이 비어 있습니다.`
  if (!isNum(kills) || !isNum(deaths)) return `${where}의 킬·데스는 숫자여야 합니다.`
  if (kills < 0 || deaths < 0) return `${where}의 킬·데스는 0 이상이어야 합니다.`
  return null
}

function checkTeam(team, seasonId, index) {
  const where = `${seasonId} ${index + 1}번째 팀`
  if (!team || typeof team !== 'object') return `${where}이(가) 객체가 아닙니다.`
  if (!isStr(team.name)) return `${where}에 name(문자열)이 없습니다.`
  if (!isNum(team.rank)) return `${seasonId} ${team.name}에 rank(숫자)가 없습니다.`
  if (!Array.isArray(team.players) || team.players.length !== TIER_COUNT)
    return `${seasonId} ${team.name}의 players는 티어 순서대로 ${TIER_COUNT}명이어야 합니다.`

  for (const [j, p] of team.players.entries()) {
    const problem = checkPlayer(p, `${seasonId} ${team.name} ${j + 1}번 선수`)
    if (problem) return problem
  }
  return null
}

function checkSeason(season, where) {
  if (!season || typeof season !== 'object') return `${where}이(가) 객체가 아닙니다.`
  if (!isStr(season.id)) return `${where}에 id(문자열)가 없습니다.`
  if (!Array.isArray(season.teams) || season.teams.length === 0)
    return `${season.id}의 teams 배열이 비어 있습니다.`

  for (const [i, team] of season.teams.entries()) {
    const problem = checkTeam(team, season.id, i)
    if (problem) return problem
  }
  return null
}

/** 최상위 데이터를 확인합니다. 문제가 있으면 한국어 문장을, 없으면 null을 돌려줍니다. */
export function validate(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data))
    return 'JSON 최상위는 객체여야 합니다.'
  if (!Array.isArray(data.seasons) || data.seasons.length === 0)
    return 'seasons 배열이 비어 있습니다.'

  const ids = new Set()
  for (const [i, season] of data.seasons.entries()) {
    const problem = checkSeason(season, `${i + 1}번째 시즌`)
    if (problem) return problem
    if (ids.has(season.id)) return `시즌 id "${season.id}"가 중복됩니다.`
    ids.add(season.id)
  }
  return null
}

const isCount = (v) => Number.isInteger(v) && v >= 0 && v <= 999
const isName = (v) => isStr(v) && v === v.trim() && v.length <= 50
const repeated = (list) => list.find((v, i) => list.indexOf(v) !== i)

/**
 * 관리자가 등록하는 선수 한 명을 확인합니다. 화면과 서버(worker/)가 같은 규칙을 씁니다.
 * entry: {name, tier, results: [{n, team, teamRank, kills, deaths}]}
 */
export function checkEntry(entry) {
  if (!isName(entry?.name)) return '선수 이름을 입력해 주세요.'
  if (!Number.isInteger(entry.tier) || entry.tier < 0 || entry.tier >= TIER_COUNT)
    return '티어를 골라 주세요.'
  if (!Array.isArray(entry.results) || entry.results.length === 0)
    return '대회 결과를 하나 이상 입력해 주세요.'

  for (const r of entry.results) {
    if (!Number.isInteger(r?.n) || r.n < 1) return '대회를 골라 주세요.'
    if (!isName(r.team)) return `${r.n}회 대회의 팀 이름을 입력해 주세요.`
    if (!Number.isInteger(r.teamRank) || r.teamRank < 1 || r.teamRank > 99)
      return `${r.n}회 대회의 팀 등수는 1~99 사이의 정수여야 합니다.`
    if (!isCount(r.kills) || !isCount(r.deaths))
      return `${r.n}회 대회의 킬·데스는 0~999 사이의 정수여야 합니다.`
  }
  const n = repeated(entry.results.map((r) => r.n))
  return n ? `${n}회 대회를 두 번 입력했습니다.` : null
}
