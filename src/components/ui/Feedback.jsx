import clsx from 'clsx'
import { Check, CircleAlert, CircleCheck, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { FeedbackContext } from '../../hooks/useFeedback'
import Dialog from './Dialog'

const SHOWN = 3000
const SHOWN_BAD = 6000

/** 열려 있는 dialog보다 위에 보이도록 popover로 띄웁니다. */
function Toast({ text, bad, onDone }) {
  const ref = useRef(null)

  useEffect(() => {
    ref.current.showPopover()
    const timer = setTimeout(onDone, bad ? SHOWN_BAD : SHOWN)
    return () => clearTimeout(timer)
  }, [bad, onDone])

  return (
    <p
      ref={ref}
      popover="manual"
      className={clsx('toast', bad && 'bad')}
      role={bad ? 'alert' : 'status'}
    >
      {bad ? <CircleAlert size={18} /> : <CircleCheck size={18} />}
      {text}
    </p>
  )
}

export default function Feedback({ children }) {
  const [question, setQuestion] = useState(null)
  const [toast, setToast] = useState(null)

  const { feedback, clear } = useMemo(
    () => ({
      feedback: {
        ask: (options) => new Promise((resolve) => setQuestion({ ...options, resolve })),
        notify: (text, bad = false) => setToast({ text, bad, id: crypto.randomUUID() }),
      },
      clear: () => setToast(null),
    }),
    []
  )

  function answer(yes) {
    question.resolve(yes)
    setQuestion(null)
  }

  return (
    <FeedbackContext value={feedback}>
      {children}
      {question && (
        <Dialog title={question.title} onClose={() => answer(false)}>
          {question.body && <p className="askbody">{question.body}</p>}
          <div className="formactions">
            <button type="button" className="btn" onClick={() => answer(false)}>
              <X /> 취소
            </button>
            <button
              type="button"
              className={clsx('btn', question.danger ? 'danger solid' : 'primary')}
              onClick={() => answer(true)}
            >
              <Check /> {question.action}
            </button>
          </div>
        </Dialog>
      )}
      {toast && <Toast key={toast.id} text={toast.text} bad={toast.bad} onDone={clear} />}
    </FeedbackContext>
  )
}
