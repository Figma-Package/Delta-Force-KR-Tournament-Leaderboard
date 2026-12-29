import {
  FILTER_ALL,
  FILTER_JUMP,
  isDown,
  isJump,
  isUp,
  MOVE,
  TIER_COUNT,
  VIEW,
} from '../config/constants'

/**
 * 리더보드에 무엇을 보여줄지 정하는 규칙. 화면에서 떼어 두면
 * 필터가 늘어도 컴포넌트가 아니라 이 파일만 자랍니다.
 */

/** 필터의 초기값. usePlayerFilters가 이 모양을 그대로 상태로 씁니다. */
export const INITIAL_FILTERS = {
  tier: FILTER_ALL,
  move: FILTER_ALL,
  query: '',
}

/** 이름과 소속팀 둘 다에 걸립니다. 검색어는 미리 소문자로 다듬어 넘깁니다. */
function matchesQuery(player, q) {
  return player.name.toLowerCase().includes(q) || player.team.toLowerCase().includes(q)
}

/**
 * 이동 구분 필터의 판정.
 * "승격만"은 2단 승격도 포함합니다 — 2단은 승격의 한 종류이지 별개 방향이 아닙니다.
 */
const MOVE_MATCH = {
  [FILTER_ALL]: () => true,
  [MOVE.UP]: (p) => isUp(p.move),
  [MOVE.DOWN]: (p) => isDown(p.move),
  [FILTER_JUMP]: (p) => isJump(p.move),
}

/**
 * 화면 갈래에 따라 거르는 기준이 다릅니다.
 * - 티어 화면: 승격·강등 대상만. 유지는 아예 나오지 않습니다.
 * - 검색 화면: 적용 후 티어 기준으로 거릅니다(표가 적용 후 티어를 보여주므로).
 */
export function filterPlayers(players, view, filters) {
  const q = filters.query.trim().toLowerCase()

  return players.filter((p) => {
    if (view === VIEW.MOVES) {
      if (p.move === MOVE.HOLD) return false
      const match = MOVE_MATCH[filters.move] ?? MOVE_MATCH[FILTER_ALL]
      if (!match(p)) return false
    } else if (filters.tier !== FILTER_ALL && p.nextTier !== Number(filters.tier)) {
      return false
    }
    return q ? matchesQuery(p, q) : true
  })
}

/** 드롭다운 항목. 값 목록과 화면 글자를 한곳에 두어 TopBar를 얇게 유지합니다. */
export const MOVE_OPTIONS = [
  { value: FILTER_ALL, label: '승격 + 강등' },
  { value: MOVE.UP, label: '승격만' },
  { value: MOVE.DOWN, label: '강등만' },
  { value: FILTER_JUMP, label: '2단 이동만' },
]

export const TIERS = Array.from({ length: TIER_COUNT }, (_, t) => ({
  value: String(t),
  label: `${t + 1}티어`,
}))
export const TIER_OPTIONS = [{ value: FILTER_ALL, label: '전체 티어' }, ...TIERS]

export const toSeasonOptions = (seasons) =>
  seasons.map((s) => ({
    value: s.id,
    label: s.label ? `${s.id} · ${s.label}` : s.id,
  }))
