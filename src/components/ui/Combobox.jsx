import { useEffect, useId, useState } from 'react'

/**
 * 직접 쓰거나 목록에서 고르는 입력칸. 모양은 Select의 목록과 같습니다.
 * options는 {value, note?}이고, 나머지 속성은 input에 그대로 넘깁니다.
 */
export default function Combobox({ value, options, onChange, ariaLabel, ...input }) {
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState(false)
  const [active, setActive] = useState(-1)
  const listId = useId()

  // 눌러서 열면 전부, 글자를 쓰면 맞는 것만 보여줍니다.
  const q = typed ? value.trim().toLowerCase() : ''
  const shown = options.filter((o) => o.value.toLowerCase().includes(q))
  const visible = open && shown.length > 0

  useEffect(() => {
    if (visible)
      document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [visible, active, listId])

  function show(byTyping) {
    setTyped(byTyping)
    setActive(-1)
    setOpen(true)
  }

  function pick(option) {
    onChange(option.value)
    setOpen(false)
  }

  function onKeyDown(e) {
    if (e.nativeEvent.isComposing) return // 한글 조합 중의 Enter는 글자를 확정할 뿐입니다.
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (step) {
      e.preventDefault()
      if (!visible) return show(false)
      setActive((i) => Math.max(0, Math.min(i + step, shown.length - 1)))
    } else if (visible && e.key === 'Escape') {
      e.preventDefault()
      setOpen(false)
    } else if (visible && e.key === 'Enter' && active >= 0) {
      e.preventDefault()
      pick(shown[active])
    }
  }

  return (
    <div className="sel combo">
      <input
        {...input}
        value={value}
        autoComplete="off"
        role="combobox"
        aria-label={ariaLabel}
        aria-autocomplete="list"
        aria-expanded={visible}
        aria-controls={visible ? listId : undefined}
        aria-activedescendant={visible && active >= 0 ? `${listId}-${active}` : undefined}
        onChange={(e) => {
          onChange(e.target.value)
          show(true)
        }}
        onClick={() => show(false)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {visible && (
        <ul
          className="selopts"
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          onMouseDown={(e) => e.preventDefault()}
        >
          {shown.map((o, i) => (
            <li
              key={o.value}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={o.value === value}
              className={`selopt${i === active ? ' active' : ''}${o.value === value ? ' picked' : ''}`}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(o)}
            >
              {o.value}
              {o.note && <span className="sub">{o.note}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
