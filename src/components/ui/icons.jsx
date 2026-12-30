import { MOVE } from '../../config/constants'

/** 이 리그에만 있는 도형. 일반 아이콘은 lucide-react에서 가져다 씁니다. */

/**
 * 이동 표식. 유지는 막대(─), 승격·강등은 삼각(▲▼),
 * 2단은 삼각 두 개를 겹쳐(▲▲) 한눈에 구분되게 합니다.
 *
 * 도형을 조건문으로 흩지 않고 표로 두어, 이동 종류가 늘어도 여기만 한 줄 늘어납니다.
 */
const MARKS = {
  [MOVE.HOLD]: <rect x="1" y="4.2" width="8" height="1.6" fill="currentColor" />,
  [MOVE.UP]: <path d="M5 1.2 9.2 8.4H0.8z" fill="currentColor" />,
  [MOVE.DOWN]: <path d="M5 8.8 0.8 1.6h8.4z" fill="currentColor" />,
  [MOVE.UP2]: (
    <>
      <path d="M5 0.4 9.2 5.2H0.8z" fill="currentColor" />
      <path d="M5 4.8 9.2 9.6H0.8z" fill="currentColor" />
    </>
  ),
  [MOVE.DOWN2]: (
    <>
      <path d="M5 9.6 0.8 4.8h8.4z" fill="currentColor" />
      <path d="M5 5.2 0.8 0.4h8.4z" fill="currentColor" />
    </>
  ),
}

export function MoveMark({ move, size = 9 }) {
  return (
    <svg
      className={`ico mark-ico mark-${move}`}
      width={size}
      height={size}
      viewBox="0 0 10 10"
      aria-hidden="true"
    >
      {MARKS[move] ?? MARKS[MOVE.HOLD]}
    </svg>
  )
}

/** 우승 표식. 아바타 이미지의 만델브릭 문양을 따라 그렸습니다. */
export function TrophyIcon({ size = 12 }) {
  return (
    <svg
      className="ico"
      width={size}
      height={size}
      viewBox="84 82 730 634"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M84 716 450 82v194L252 619h393L508 380l-45 76h77L370 600l59-104h-75l166-289 294 509z" />
    </svg>
  )
}
