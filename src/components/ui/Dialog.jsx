import clsx from 'clsx'
import { useEffect, useRef } from 'react'
import { CloseIcon } from './icons'

/** 네이티브 dialog라 초점 가두기와 Esc를 브라우저가 맡습니다. side면 오른쪽 서랍으로 엽니다. */
export default function Dialog({ title, side, onClose, children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className={clsx('dialog', side && 'side')}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
    >
      <div className="dialogbody">
        <header className="dialoghead">
          <h2>{title}</h2>
          <button type="button" className="iconbtn" aria-label="닫기" onClick={onClose}>
            <CloseIcon />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
