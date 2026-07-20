import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'

/**
 * 데이터를 주소 해시에 싣는 방식. 이 앱의 저장소가 주소창이므로 길이가 곧 수명입니다.
 *
 * base64는 원본보다 33% 길어져 시즌이 쌓이면 링크가 브라우저·메신저 한계에 걸립니다.
 * 그래서 lz-string으로 압축하고, 압축본임을 알리는 접두사를 붙입니다.
 * 접두사가 없는 해시는 예전 base64url 링크로 보고 그대로 읽어 줍니다.
 */

/** 압축 형식 표시. lz-string의 URI 인코딩 알파벳(A-Za-z0-9+-$)에 없는 글자라 섞이지 않습니다. */
const COMPRESSED_PREFIX = 'c~'

export function encode(data) {
  return COMPRESSED_PREFIX + compressToEncodedURIComponent(JSON.stringify(data))
}

/** 예전 링크 호환용 base64url 해독. 새로 만들지는 않고 읽기만 합니다. */
function decodeLegacy(str) {
  let b64 = str.replace(/-/g, '+').replace(/_/g, '/')
  while (b64.length % 4) b64 += '='
  const bin = atob(b64)
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  return JSON.parse(new TextDecoder().decode(bytes))
}

/** 해시 문자열 → 데이터. 형식이 깨졌으면 예외를 던집니다. */
export function decode(str) {
  if (!str.startsWith(COMPRESSED_PREFIX)) return decodeLegacy(str)

  const json = decompressFromEncodedURIComponent(str.slice(COMPRESSED_PREFIX.length))
  if (!json) throw new Error('압축된 데이터를 풀지 못했습니다.')
  return JSON.parse(json)
}
