import { f1 } from '../lib/format'

export default function NextSeason({ standings, tierNames = [] }) {
  return (
    <>
      <p className="sectitle">다음 시즌 로스터</p>
      <div className="next">
        {standings.nextTiers.map((list, tier) => (
          <section key={tier}>
            <h3>
              <span className={`tierdot t${tier}`} />
              {tier + 1}티어 · {tierNames[tier] ?? ''}
            </h3>
            <ul>
              {list.map((p) => (
                <li key={`${p.team}-${p.name}`}>
                  <span>{p.name}</span>
                  {p.tier !== tier && (
                    <span className={`tag ${p.move}`}>
                      {p.move === 'up' ? '▲' : '▼'} {p.tier + 1}티어
                    </span>
                  )}
                  <span className="sc">{f1(p.score)}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}
