import clsx from 'clsx'
import { f1 } from '../lib/format'
import TierBadge from './TierBadge'
import { MoveMark } from './ui'

/** 이동을 적용한 뒤의 티어별 로스터. 표로는 훑기 어려운 "누가 어디로 갔는지"를 보여줍니다. */
export default function NextSeason({ nextTiers }) {
  return (
    <>
      <p className="sectitle">승격·강등 적용 후 티어별 로스터</p>
      <div className="next">
        {nextTiers.map((list, tier) => (
          <section key={tier}>
            <h3>
              <TierBadge tier={tier} />
            </h3>
            <ul>
              {list.map((p) => (
                <li key={`${p.team}-${p.name}`}>
                  <span>{p.name}</span>
                  {p.tier !== tier && (
                    <span className={clsx('tag', p.move)}>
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
