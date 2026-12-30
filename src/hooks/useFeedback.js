import { createContext, useContext } from 'react'

export const FeedbackContext = createContext(null)

/**
 * 안내 팝업. <Feedback> 안에서만 씁니다.
 * ask({title, body, action, danger})는 누른 답을 true/false로, notify(text, bad)는 잠깐 뜨는 알림을 띄웁니다.
 */
export const useFeedback = () => useContext(FeedbackContext)
