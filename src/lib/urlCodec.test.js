import { describe, expect, it } from 'vitest'
import DEFAULT_DATA from '../data/seasons.json'
import { decode, encode } from './urlCodec'

/** 예전 링크가 쓰던 base64url. 호환이 유지되는지 확인하려고 테스트에만 둡니다. */
function encodeLegacy(data) {
  const bytes = new TextEncoder().encode(JSON.stringify(data))
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

describe('urlCodec', () => {
  it('넣은 데이터가 그대로 돌아옵니다', () => {
    expect(decode(encode(DEFAULT_DATA))).toEqual(DEFAULT_DATA)
  })

  it('한글 이름이 깨지지 않습니다', () => {
    const data = {
      seasons: [{ id: 'S01', teams: [{ name: '가팀', players: [['믕봉믕', 1, 2]] }] }],
    }
    expect(decode(encode(data))).toEqual(data)
  })

  it('압축본이 예전 base64url보다 짧습니다', () => {
    expect(encode(DEFAULT_DATA).length).toBeLessThan(encodeLegacy(DEFAULT_DATA).length)
  })

  it('접두사가 없는 예전 링크도 읽습니다', () => {
    expect(decode(encodeLegacy(DEFAULT_DATA))).toEqual(DEFAULT_DATA)
  })

  it('망가진 해시는 예외를 던집니다', () => {
    expect(() => decode('c~!!!not-valid!!!')).toThrow()
    expect(() => decode('!!!not-base64!!!')).toThrow()
  })
})
