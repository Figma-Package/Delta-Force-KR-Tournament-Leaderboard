/** 숫자를 표에 찍을 때 자릿수를 맞춥니다. 점수는 소수 1자리, K/D는 2자리입니다. */
export const f1 = (n) => n.toFixed(1)
export const f2 = (n) => n.toFixed(2)

/** 킬 / 데스 */
export const killDeath = ({ kills, deaths }) => `${kills} / ${deaths}`
