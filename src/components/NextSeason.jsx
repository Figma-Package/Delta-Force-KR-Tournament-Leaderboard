import { f1 } from '../lib/format'
import { MoveMark } from './icons'

export default function NextSeason({ standings }) {
  return (
    <>
      <p className="sectitle">승격·강등 적용 후 티어별 로스터</p>
      <div className="next">
        {standings.nextTiers.map((list, tier) => (
          <section key={tier}>
            <h3>
              <span className={`tierdot t${tier}`} />
              {tier + 1}티어
            </h3>
            <ul>
              {list.map((p) => (
                <li key={`${p.team}-${p.name}`}>
                  <span>{p.name}</span>
                  {p.tier !== tier && (
                    <span className={`tag ${p.move}`}>
                      <MoveMark move={p.move} />
                      {p.tier + 1}티어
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
