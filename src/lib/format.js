export const f1 = (n) => n.toFixed(1)
export const f2 = (n) => n.toFixed(2)
export const pad2 = (n) => String(n).padStart(2, '0')

/** 표식은 MoveMark 아이콘이 그리고, 여기서는 글자만 관리합니다. */
export const MOVE_LABEL = {
  up: '승격',
  down: '강등',
  hold: '유지',
}
