import { MOVE } from '../../config/constants'

/** 폼 컨트롤용 아이콘. currentColor를 쓰므로 색은 CSS에서 정합니다. */

export function ChevronDown({ size = 14 }) {
  return (
    <svg
      className="ico chevron"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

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

/** 원래 티어에서 옮겨왔음을 가리키는 화살표. */
export function ArrowLeft({ size = 12 }) {
  return (
    <svg
      className="ico arrow-ico"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 12H5m0 0 5.5-5.5M5 12l5.5 5.5" />
    </svg>
  )
}

export function SearchIcon({ size = 15 }) {
  return (
    <svg
      className="ico search-ico"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  )
}

export function TrophyIcon({ size = 15 }) {
  return (
    <svg
      className="ico trophy-ico"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3.5a3.5 3.5 0 0 0 4 4M17 6h3.5a3.5 3.5 0 0 1-4 4M12 15v5M8 20h8" />
    </svg>
  )
}

export function CloseIcon({ size = 18 }) {
  return (
    <svg
      className="ico"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}
