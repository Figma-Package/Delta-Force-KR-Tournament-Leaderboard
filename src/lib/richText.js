/**
 * 소식 본문(HTML)을 화면에 넣기 전에 거르는 곳.
 * 저장된 HTML은 믿지 않습니다. 아래 표에 있는 태그만 속성 없이 새로 만들고, 나머지는 글자만 남깁니다.
 */
const TAGS = {
  P: 'p',
  DIV: 'p',
  BR: 'br',
  HR: 'hr',
  H1: 'h2',
  H2: 'h2',
  H3: 'h3',
  H4: 'h3',
  B: 'strong',
  STRONG: 'strong',
  I: 'em',
  EM: 'em',
  U: 'u',
  S: 's',
  STRIKE: 's',
  DEL: 's',
  UL: 'ul',
  OL: 'ol',
  LI: 'li',
  BLOCKQUOTE: 'blockquote',
  A: 'a',
}
const DROPPED = new Set(['SCRIPT', 'STYLE', 'TITLE', 'TEMPLATE', 'NOSCRIPT', 'IFRAME', 'TEXTAREA'])
const BLOCKS = 'p, div, h1, h2, h3, h4, ul, ol, blockquote, hr'
const HOLDS_BLOCKS = new Set(['ul', 'ol', 'li', 'blockquote'])
const isWeb = (url) => /^https?:\/\//i.test(url ?? '')

function copy(from, to) {
  for (const node of from.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) to.append(node.data)
    if (node.nodeType !== Node.ELEMENT_NODE || DROPPED.has(node.nodeName)) continue

    const tag = TAGS[node.nodeName]
    // 문단을 감싼 div나 b(구글 문서에서 붙여넣을 때)는 벗겨 냅니다.
    const wraps = !HOLDS_BLOCKS.has(tag) && node.querySelector(BLOCKS)
    if (!tag || wraps || (tag === 'a' && !isWeb(node.getAttribute('href')))) {
      copy(node, to)
      continue
    }
    const clean = document.createElement(tag)
    if (tag === 'a')
      Object.assign(clean, {
        href: node.getAttribute('href'),
        target: '_blank',
        rel: 'noopener noreferrer',
      })
    copy(node, clean)
    to.append(clean)
  }
  return to
}

/** 저장된 본문 → 화면에 넣을 노드. 태그가 없으면 줄마다 문단인 일반 글로 봅니다. */
export function toFragment(body) {
  const out = document.createDocumentFragment()
  if (/<[a-z]/i.test(body))
    return copy(new DOMParser().parseFromString(body, 'text/html').body, out)
  for (const line of body.split('\n')) {
    const p = document.createElement('p')
    p.append(line || document.createElement('br'))
    out.append(p)
  }
  return out
}

/** 편집 중인 요소나 조각 → 저장할 HTML. */
export function toHtml(source) {
  const box = copy(source, document.createElement('div'))
  if (box.children.length > 0) return box.innerHTML
  const p = document.createElement('p')
  p.append(...box.childNodes)
  return p.outerHTML
}
