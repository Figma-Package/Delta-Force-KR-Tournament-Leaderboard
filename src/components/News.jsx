import { stamp } from '../lib/format'
import { RichText } from './ui'

/** 최근 글이 위에 오고, 가장 최근 글은 펼쳐 둡니다. */
export default function News({ notices }) {
  return (
    <>
      <h2 className="sectitle">소식</h2>
      {notices.length === 0 ? (
        <p className="status">아직 올라온 소식이 없습니다.</p>
      ) : (
        <div className="news">
          {[...notices].reverse().map((notice, i) => (
            <details key={notice.id} open={i === 0}>
              <summary>
                <span>{notice.title}</span>
                <time>{stamp(notice.createdAt)}</time>
              </summary>
              <RichText html={notice.body} />
            </details>
          ))}
        </div>
      )}
    </>
  )
}
