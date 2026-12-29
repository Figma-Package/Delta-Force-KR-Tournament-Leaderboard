import { VIEW } from '../config/constants'
import { Logo } from './ui'

/** 헤더 메뉴가 곧 화면 전환입니다. 갈래를 늘리려면 이 목록에 한 줄 더합니다. */
const NAV_ITEMS = [
  { view: VIEW.SEARCH, label: '랭킹' },
  { view: VIEW.MATCHES, label: '대회' },
  { view: VIEW.DATA, label: '데이터' },
  { view: VIEW.MOVES, label: '승격·강등' },
  { view: VIEW.NEWS, label: '소식' },
]

export default function SiteHeader({ view, onViewChange }) {
  return (
    <header className="siteheader">
      <a className="brand" href="./">
        <Logo size={34} />
        <span className="brandname">
          델타포스 갤러리 <b>대회 리그</b>
        </span>
      </a>

      <nav className="mainnav" aria-label="주 메뉴">
        {NAV_ITEMS.map((item) => {
          const on = view === item.view
          return (
            <button
              key={item.view}
              type="button"
              className={on ? 'on' : ''}
              aria-current={on ? 'page' : undefined}
              onClick={() => onViewChange(item.view)}
            >
              {item.label}
            </button>
          )
        })}
      </nav>
    </header>
  )
}
