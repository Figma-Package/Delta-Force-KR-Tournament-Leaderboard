/** 숫자를 표에 찍을 때 자릿수를 맞춥니다. 점수는 소수 1자리, K/D는 2자리입니다. */
export const f1 = (n) => n.toFixed(1)
export const f2 = (n) => n.toFixed(2)

/** 킬 / 데스 */
export const killDeath = ({ kills, deaths }) => `${kills} / ${deaths}`

/** '2027-01-10' → '2027년 1월 10일' */
export const day = (date) => {
  const [y, m, d] = date.split('-').map(Number)
  return `${y}년 ${m}월 ${d}일`
}

/** 유닉스 초 → 보는 사람 시간대의 날짜. */
export const stamp = (seconds, withTime) =>
  new Date(seconds * 1000).toLocaleString('ko-KR', {
    dateStyle: 'medium',
    ...(withTime && { timeStyle: 'short' }),
  })

/** 엑셀이 한글을 읽도록 BOM을 붙이고, 이름이 수식으로 실행되지 않게 막습니다. */
export const toCsv = (rows) =>
  '\ufeff' +
  rows
    .map((row) =>
      row
        .map((v) => String(v).replace(/^[=+\-@\t\r]/, "'$&"))
        .map((v) => `"${v.replaceAll('"', '""')}"`)
        .join(',')
    )
    .join('\r\n')
