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

/** 승격 ▲ / 강등 ▼ / 유지 ─ 를 대신하는 삼각·막대 표식. */
export function MoveMark({ move, size = 9 }) {
  if (move === MOVE.HOLD) {
    return (
      <svg
        className="ico mark-ico"
        width={size}
        height={size}
        viewBox="0 0 10 10"
        aria-hidden="true"
      >
        <rect x="1" y="4.2" width="8" height="1.6" fill="currentColor" />
      </svg>
    )
  }
  return (
    <svg className="ico mark-ico" width={size} height={size} viewBox="0 0 10 10" aria-hidden="true">
      <path
        d={move === MOVE.UP ? 'M5 1.2 9.2 8.4H0.8z' : 'M5 8.8 0.8 1.6h8.4z'}
        fill="currentColor"
      />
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
