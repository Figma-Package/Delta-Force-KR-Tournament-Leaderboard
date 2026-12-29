import { expect, it } from 'vitest'
import { day, toCsv } from './format'

it('CSV는 따옴표를 감싸고 수식으로 읽힐 이름을 막습니다', () => {
  expect(
    toCsv([
      ['가"나', 3],
      ['=1+1', '@갑'],
    ])
  ).toBe('\ufeff"가""나","3"\r\n"\'=1+1","\'@갑"')
})

it('날짜는 시간대와 무관하게 적힌 그대로 읽습니다', () => {
  expect(day('2027-01-05')).toBe('2027년 1월 5일')
})
