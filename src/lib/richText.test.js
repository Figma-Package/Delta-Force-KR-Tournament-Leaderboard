// @vitest-environment jsdom
import { expect, it } from 'vitest'
import { toFragment, toHtml } from './richText'

const clean = (html) => toHtml(toFragment(html))

it('스크립트가 될 수 있는 것은 모두 버립니다', () => {
  const html = clean(
    '<p onclick="x()" style="color:red">글<script>x()</script><img src=x onerror=x()></p>' +
      '<a href="javascript:x()">나쁜</a><a href=" JAVASCRIPT:x()">링크</a>' +
      '<svg><style><img src=x onerror=x()></style></svg><iframe src="https://a.b"></iframe>' +
      '<math><mtext><table><mglyph><style><img src=x onerror=x()>'
  )
  expect(html).toMatch(/^<p>글<\/p>나쁜링크/)
  expect(html).not.toMatch(/<(?!\/?p>)|javascript/i)
})

it('편집기의 서식은 그대로 남고 다시 걸러도 같습니다', () => {
  const html =
    '<h2>제목</h2><p>글 <strong>굵게</strong><br></p><ul><li>하나</li></ul>' +
    '<blockquote>인용</blockquote><p><a href="https://a.b/?x=1&amp;y=2" target="_blank" rel="noopener noreferrer">링크</a></p>'
  expect(clean(html)).toBe(html)
})

it('붙여넣은 글의 겉껍데기를 벗깁니다', () => {
  expect(clean('<b style="font-weight:normal"><div>하나</div><div>둘</div></b>')).toBe(
    '<p>하나</p><p>둘</p>'
  )
})

it('태그 없는 글은 줄마다 문단이 됩니다', () => {
  expect(clean('1 < 2\n\n둘')).toBe('<p>1 &lt; 2</p><p><br></p><p>둘</p>')
})
