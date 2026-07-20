import { f2, pad2 } from '../lib/format'
import { teamTotals } from '../lib/scoring'

export default function TeamTable({ teams }) {
  const ordered = [...teams].sort((a, b) => a.rank - b.rank)

  return (
    <section>
      <div className="sec-head">
        <span className="eyebrow">원본 기록</span>
        <h2>팀 성적</h2>
        <p>대회 최종 순위 순</p>
      </div>

      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>순위</th>
              <th>팀</th>
              <th>로스터 (티어 · 킬/데스)</th>
              <th className="right">팀 합계 킬</th>
              <th className="right">팀 K/D</th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((team) => {
              const t = teamTotals(team)
              return (
                <tr key={team.name}>
                  <td className="rk">
                    {team.rank === 1 ? <span className="medal">01 우승</span> : pad2(team.rank)}
                  </td>
                  <td className="tm">{team.name}</td>
                  <td>
                    <div className="roster">
                      {team.players.map(([name, kills, deaths], i) => (
                        <span key={name}>
                          <em className="tg">T{i + 1}</em>
                          {name}
                          <em className="kd num">
                            {kills}/{deaths}
                          </em>
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="right num">{t.kills}</td>
                  <td className="right num" style={{ fontWeight: 700 }}>
                    {f2(t.kd)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
