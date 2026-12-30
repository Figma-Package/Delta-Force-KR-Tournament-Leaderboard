import { PAGE_SIZE } from '../../hooks/usePaging'
import { ChevronDown } from './icons'

const SHOWN = 5

/** 표 아래 쪽 번호. 10개가 안 되면 나오지 않습니다. */
export default function Pager({ page, pages, total, setPage }) {
  if (total < PAGE_SIZE) return null
  const first = Math.max(0, Math.min(page - Math.floor(SHOWN / 2), pages - SHOWN))
  const numbers = Array.from({ length: Math.min(SHOWN, pages) }, (_, i) => first + i)

  return (
    <nav className="pager" aria-label="쪽 이동">
      <p className="num" role="status">
        {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} / 전체 {total}
      </p>
      <button
        type="button"
        className="pageprev"
        aria-label="이전 쪽"
        disabled={page === 0}
        onClick={() => setPage(page - 1)}
      >
        <ChevronDown size={16} />
      </button>
      {numbers.map((n) => (
        <button
          key={n}
          type="button"
          className="num"
          aria-label={`${n + 1}쪽`}
          aria-current={n === page ? 'page' : undefined}
          onClick={() => setPage(n)}
        >
          {n + 1}
        </button>
      ))}
      <button
        type="button"
        className="pagenext"
        aria-label="다음 쪽"
        disabled={page === pages - 1}
        onClick={() => setPage(page + 1)}
      >
        <ChevronDown size={16} />
      </button>
    </nav>
  )
}
