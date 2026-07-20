/**
 * 앱 전체가 공유하는 이름과 규칙. 화면·로직·CSS 클래스가 모두 여기를 따릅니다.
 *
 * 문자열을 직접 쓰지 않고 이 상수를 거치면, 값을 바꿀 때 고칠 곳이 한 군데로 모입니다.
 * 값 자체가 CSS 클래스명으로도 쓰이므로(`is-up`, `tierdot t0`) 바꿀 때는 styles/도 함께 봅니다.
 */

/** 티어 개수. players 배열의 인덱스가 곧 티어(0 = 1티어)입니다. */
export const TIER_COUNT = 3

/** 시즌에 promote 값이 없을 때 쓰는 기본 이동 인원. */
export const DEFAULT_PROMOTE = 2

/** 화면 갈래. 헤더 메뉴가 이 값을 바꿉니다. */
export const VIEW = {
  SEARCH: 'search',
  MOVES: 'moves',
}

/** 티어 이동 방향. scoring이 붙이고, 표와 CSS가 그대로 씁니다. */
export const MOVE = {
  UP: 'up',
  DOWN: 'down',
  HOLD: 'hold',
}

/** 표식(▲▼─)은 MoveMark 아이콘이 그리고, 여기서는 글자만 관리합니다. */
export const MOVE_LABEL = {
  [MOVE.UP]: '승격',
  [MOVE.DOWN]: '강등',
  [MOVE.HOLD]: '유지',
}

/** 필터에서 "거르지 않음"을 뜻하는 값. 드롭다운 option의 value로도 쓰입니다. */
export const FILTER_ALL = 'all'

/** 리더보드에서 색을 달리 주는 상위 순위 경계. */
export const TOP_RANK = 3
