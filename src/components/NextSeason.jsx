import { f1 } from '../lib/format'

export default function NextSeason({ standings, tierNames = [] }) {
  return (
    <section>
      <div className="sec-head">
        <span className="eyebrow">다음 시즌</span>
        <h2>확정 로스터</h2>
        <p>이동한 선수는 출신 티어 표기</p>
      </div>

      <div className="next">
        {standings.nextTiers.map((list, tier) => (
          <section key={tier}>
            <h3>
              {tier + 1}티어 · {tierNames[tier] ?? ''}
            </h3>
            <ul>
              {list.map((p) => (
                <li key={`${p.team}-${p.name}`}>
                  <span className="nm">{p.name}</span>
                  <span className="sc num">{f1(p.score)}</span>
                  {p.tier !== tier && (
                    <span className={`chip ${p.move} from`}>
                      {p.tier + 1}티어 {p.move === 'up' ? '↑' : '↓'}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  )
}
