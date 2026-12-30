import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'

/**
 * 커스텀 드롭다운. 네이티브 select는 목록 부분을 꾸밀 수 없어 직접 만듭니다.
 *
 * 초점은 트리거 버튼에 계속 두고 aria-activedescendant로 현재 항목만 알립니다.
 * 목록으로 초점을 옮기지 않으므로 화살표 이동 중에 포커스가 튀지 않습니다.
 */
export default function Select({ value, options, onChange, ariaLabel }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const rootRef = useRef(null)
  const listId = useId()

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  )
  const current = options[selectedIndex]

  // 바깥을 누르면 닫습니다.
  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  // 목록이 길면 화살표로 옮긴 항목이 스크롤 밖에 있을 수 있습니다.
  useEffect(() => {
    if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [open, active, listId])

  function openList() {
    setActive(selectedIndex)
    setOpen(true)
  }

  function pick(index) {
    onChange(options[index].value)
    setOpen(false)
  }

  function onKeyDown(e) {
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault()
        openList()
      }
      return
    }

    switch (e.key) {
      case 'Escape':
        e.preventDefault()
        setOpen(false)
        break
      case 'ArrowDown':
        e.preventDefault()
        setActive((i) => Math.min(i + 1, options.length - 1))
        break
      case 'ArrowUp':
        e.preventDefault()
        setActive((i) => Math.max(i - 1, 0))
        break
      case 'Home':
        e.preventDefault()
        setActive(0)
        break
      case 'End':
        e.preventDefault()
        setActive(options.length - 1)
        break
      case 'Enter':
      case ' ':
        e.preventDefault()
        pick(active)
        break
      default:
        break
    }
  }

  return (
    <div className={`sel${open ? ' open' : ''}`} ref={rootRef}>
      <button
        type="button"
        className="seltrigger"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onClick={(e) => {
          e.currentTarget.focus() // Safari는 눌러도 버튼에 초점을 주지 않습니다.
          if (open) setOpen(false)
          else openList()
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      >
        <span className="sellabel">{current?.label}</span>
        <ChevronDown className="chevron" size={14} strokeWidth={2.5} />
      </button>

      {open && (
        <ul
          className="selopts"
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          onMouseDown={(e) => e.preventDefault()}
        >
          {options.map((o, i) => (
            <li
              key={o.value}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={o.value === value}
              className={`selopt${i === active ? ' active' : ''}${
                o.value === value ? ' picked' : ''
              }`}
              style={{ animationDelay: `${Math.min(i, 8) * 18}ms` }}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(i)}
            >
              {o.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
