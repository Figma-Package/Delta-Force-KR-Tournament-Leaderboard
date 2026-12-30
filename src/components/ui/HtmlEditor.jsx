import { useEffect, useRef, useState } from 'react'
import { toFragment, toHtml } from '../../lib/richText'

/* shortcut: 폐기 예정이지만 모든 브라우저가 지원하는 execCommand를 씁니다. 표나 이미지 올리기가 필요해지면 Tiptap으로 옮깁니다. */
const exec = (command, value) => document.execCommand(command, false, value)

/** [이름, 단추에 쓸 글, 명령, 명령 값]. 문단 모양은 한 번 더 누르면 본문으로 돌아옵니다. */
const TOOLS = [
  [
    ['제목', '제목', 'formatBlock', 'h2'],
    ['소제목', '소제목', 'formatBlock', 'h3'],
  ],
  [
    ['굵게', <b key="b">가</b>, 'bold'],
    ['기울임', <i key="i">가</i>, 'italic'],
    ['밑줄', <u key="u">가</u>, 'underline'],
    ['취소선', <s key="s">가</s>, 'strikeThrough'],
  ],
  [
    ['글머리 목록', '목록', 'insertUnorderedList'],
    ['번호 목록', '번호', 'insertOrderedList'],
    ['인용', '인용', 'blockquote'],
    ['링크', '링크', 'link'],
  ],
]

const parentOf = (selector) => {
  const node = document.getSelection()?.anchorNode
  return (node?.nodeType === Node.TEXT_NODE ? node.parentElement : node)?.closest?.(selector)
}

const isOn = (command, value) => {
  if (command === 'link') return Boolean(parentOf('.editor a'))
  if (command === 'blockquote') return Boolean(parentOf('.editor blockquote'))
  if (command === 'formatBlock') return Boolean(parentOf(`.editor ${value}`))
  return document.queryCommandState(command)
}

function run(command, value) {
  const on = isOn(command, value)
  if (command === 'formatBlock') return exec(command, on ? 'p' : value)
  if (command === 'blockquote') {
    if (on) exec('outdent')
    return exec('formatBlock', on ? 'p' : 'blockquote')
  }
  if (command !== 'link') return exec(command)
  if (on) {
    document.getSelection().selectAllChildren(parentOf('.editor a'))
    return exec('unlink')
  }
  const url = window.prompt('연결할 주소를 입력해 주세요.', 'https://')?.trim()
  if (!url || url === 'https://') return
  exec('createLink', /^https?:\/\//i.test(url) ? url : `https://${url}`)
}

function Surface({ value, onChange, label, setActive }) {
  const ref = useRef(null)
  const [initial] = useState(value)

  useEffect(() => {
    ref.current.replaceChildren(toFragment(initial))
    exec('defaultParagraphSeparator', 'p')
  }, [initial])

  useEffect(() => {
    const read = () =>
      ref.current?.contains(document.getSelection()?.anchorNode) &&
      setActive(
        TOOLS.flat()
          .filter(([, , command, arg]) => isOn(command, arg))
          .map(([name]) => name)
      )
    document.addEventListener('selectionchange', read)
    return () => document.removeEventListener('selectionchange', read)
  }, [setActive])

  return (
    <div
      ref={ref}
      className="editor prose"
      contentEditable
      role="textbox"
      aria-multiline="true"
      aria-label={label}
      onInput={() => onChange(toHtml(ref.current))}
      onPaste={(e) => {
        e.preventDefault()
        const html = e.clipboardData.getData('text/html')
        if (html) exec('insertHTML', toHtml(toFragment(html)))
        else exec('insertText', e.clipboardData.getData('text/plain'))
      }}
    />
  )
}

/** 서식 편집기. HTML 단추를 누르면 소스를 직접 고칩니다. onChange는 걸러진 HTML을 받습니다. */
export default function HtmlEditor({ value, onChange, label }) {
  const rootRef = useRef(null)
  const [source, setSource] = useState(false)
  const [active, setActive] = useState([])

  return (
    <div className="editorbox" ref={rootRef}>
      <div className="tools" role="toolbar" aria-label="서식">
        {TOOLS.map((group) => (
          <div key={group[0][0]}>
            {group.map(([name, face, command, arg]) => (
              <button
                key={name}
                type="button"
                title={name}
                aria-label={name}
                aria-pressed={!source && active.includes(name)}
                disabled={source}
                onMouseDown={(e) => e.preventDefault()} // 고른 글자가 풀리지 않게 합니다.
                onClick={() => {
                  rootRef.current.querySelector('.editor').focus()
                  run(command, arg)
                }}
              >
                {face}
              </button>
            ))}
          </div>
        ))}
        <button
          type="button"
          className="end"
          title="HTML 직접 고치기"
          aria-pressed={source}
          onClick={() => setSource(!source)}
        >
          HTML
        </button>
      </div>
      {source ? (
        <textarea
          className="source"
          aria-label={`${label} HTML`}
          spellCheck="false"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Surface value={value} onChange={onChange} label={label} setActive={setActive} />
      )}
    </div>
  )
}
