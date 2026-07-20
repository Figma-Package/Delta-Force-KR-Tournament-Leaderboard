import Logo from './Logo'

/**
 * 메뉴는 장식이 아니라 실제로 동작합니다.
 * 검색은 검색창으로, 티어는 티어 필터로 초점을 옮깁니다.
 */
export default function SiteHeader({ onSearch, onTier }) {
  return (
    <header className="siteheader">
      <a className="brand" href="./">
        <Logo size={30} />
        <span className="brandname">
          델타포스 갤러리 <b>대회 리그</b>
        </span>
      </a>

      <nav className="mainnav">
        <button type="button" onClick={onSearch}>
          검색
        </button>
        <button type="button" onClick={onTier}>
          티어
        </button>
      </nav>
    </header>
  )
}
