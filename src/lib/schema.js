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

/** 대회 하나의 결과 전체. {n, teams: [{name, rank, players: [{name, tier, kills, deaths}]}]} */
export function checkRound(round) {
  if (!Array.isArray(round?.teams) || round.teams.length === 0)
    return '팀을 하나 이상 입력해 주세요.'

  for (const team of round.teams) {
    if (!isName(team?.name)) return '팀 이름을 입력해 주세요.'
    if (!Array.isArray(team.players) || team.players.length === 0)
      return `${team.name}의 선수를 한 명 이상 입력해 주세요.`
    for (const p of team.players) {
      const result = { ...p, n: round.n, team: team.name, teamRank: team.rank }
      const problem = checkEntry({ name: p?.name, tier: p?.tier, results: [result] })
      if (problem) return `${team.name}: ${problem}`
    }
  }
  const team = repeated(round.teams.map((t) => t.name))
  if (team) return `${team}을(를) 두 번 입력했습니다.`
  const rank = repeated(round.teams.map((t) => t.rank))
  if (rank) return `${rank}등 팀이 둘 이상입니다.`
  const player = repeated(round.teams.flatMap((t) => t.players.map((p) => p.name)))
  return player ? `${player} 선수를 두 번 입력했습니다.` : null
}

export const MAX_PROMOTE = 5

/** 대회 정보. {n, label, heldOn: 'YYYY-MM-DD' | null, promote, video: 'https://…' | null} */
export function checkTournament(t) {
  if (!Number.isInteger(t?.n) || t.n < 1) return '대회를 골라 주세요.'
  if (!isName(t.label)) return '대회 이름을 입력해 주세요.'
  if (t.heldOn !== null && !(/^\d{4}-\d{2}-\d{2}$/.test(t.heldOn) && Date.parse(t.heldOn)))
    return '날짜를 확인해 주세요.'
  if (!Number.isInteger(t.promote) || t.promote < 0 || t.promote > MAX_PROMOTE)
    return `승격·강등 인원은 0~${MAX_PROMOTE}명이어야 합니다.`
  // 공개 화면의 링크가 되므로 javascript: 같은 주소를 막습니다.
  if (
    t.video !== null &&
    !(isStr(t.video) && t.video.length <= 500 && /^https:\/\/\S+$/.test(t.video))
  )
    return '다시보기 주소는 https://로 시작해야 합니다.'
  return null
}

const MAX_BODY = 20000

/** body는 HTML입니다. 태그만 있고 글자가 없으면 빈 글로 봅니다. */
export function checkNotice(notice) {
  if (!isStr(notice?.title?.trim?.()) || notice.title.length > 100)
    return '제목을 100자 안으로 입력해 주세요.'
  if (typeof notice.body !== 'string' || !notice.body.replace(/<[^>]*>|&nbsp;/g, '').trim())
    return '내용을 입력해 주세요.'
  if (notice.body.length > MAX_BODY)
    return `내용이 너무 깁니다. 서식을 포함해 ${MAX_BODY}자 안으로 줄여 주세요.`
  return null
}
