import { f1, f2 } from '../lib/format'

function Stat({ label, children }) {
  return (
    <div>
      <span className="eyebrow">{label}</span>
      <span className="v">{children}</span>
    </div>
  )
}

export default function Masthead({ season, standings }) {
  const { totals, teamCount, promote, players } = standings

  return (
    <header className="masthead">
      <div className="eyebrow">DELTA FORCE · DCINSIDE{season ? ` · ${season}` : ''}</div>
      <h1>
        티어 리그 승격·하락 <span className="dim">성적표</span>
      </h1>
      <div className="rule" />

      <div className="strip">
        <Stat label="참가 선수">
          {players.length}
          <small> 명 · {teamCount}팀</small>
        </Stat>
        <Stat label="총 킬 / 데스">
          {totals.kills}
          <small> / {totals.deaths}</small>
        </Stat>
        <Stat label="리그 평균 K/D">{f2(totals.leagueKd)}</Stat>
        <Stat label="최고 점수">
          {totals.top.name}
          <small> · {f1(totals.top.score)}</small>
        </Stat>
        <Stat label="티어 이동">
          {totals.moved}
          <small> 명</small>
        </Stat>
      </div>

      <p className="formula">
        종합 점수 &nbsp;=&nbsp; <b>(K/D × 10)</b> &nbsp;+&nbsp;{' '}
        <b>({teamCount + 1} − 팀 순위) × 2</b>
        &nbsp;&nbsp;·&nbsp;&nbsp; 티어별 상위 <b>{promote}</b>명 승격 / 하위 <b>{promote}</b>명 하락
      </p>
    </header>
  )
}
