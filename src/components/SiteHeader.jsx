import Logo from './Logo'

/** 헤더 메뉴가 곧 화면 전환입니다. 전체 순위와 이동 대상 두 갈래입니다. */
export default function SiteHeader({ view, onViewChange }) {
  return (
    <header className="siteheader">
      <a className="brand" href="./">
        <Logo size={30} />
        <span className="brandname">
          델타포스 갤러리 <b>대회 리그</b>
        </span>
      </a>

      <nav className="mainnav">
        <button
          type="button"
          className={view === 'search' ? 'on' : ''}
          aria-current={view === 'search' ? 'page' : undefined}
          onClick={() => onViewChange('search')}
        >
          검색
        </button>
        <button
          type="button"
          className={view === 'moves' ? 'on' : ''}
          aria-current={view === 'moves' ? 'page' : undefined}
          onClick={() => onViewChange('moves')}
        >
          티어
        </button>
      </nav>
    </header>
  )
}
