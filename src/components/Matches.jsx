import clsx from 'clsx'
import { day } from '../lib/format'

/** 대회 하나. 결과가 없으면 예정된 대회입니다. */
function Match({ match, onShow }) {
  const done = match.teams?.length > 0
  return (
    <li className="match">
      <h3>{match.label}</h3>
      <div className="matchbody">
        <p className="matchdate">
          <b>{match.heldOn ? day(match.heldOn) : '날짜 미정'}</b>
          {done ? '종료' : '예정'}
        </p>
        {done ? (
          <ol className="matchteams">
            {[...match.teams]
              .sort((a, b) => a.rank - b.rank)
              .map((team) => (
                <li key={team.name} className={clsx(team.rank === 1 && 'first')}>
                  <span className="teamtile" aria-hidden="true">
                    {[...team.name][0]}
                  </span>
                  <span className="teamrank">{team.rank}등</span>
                  <span className="teamname">{team.name}</span>
                </li>
              ))}
          </ol>
        ) : (
          <p className="matchwait">대회가 끝나면 팀 순위가 표시됩니다.</p>
        )}
        <div className="matchlinks">
          {match.video && (
            <a href={match.video} target="_blank" rel="noreferrer">
              다시보기
            </a>
          )}
          {done && (
            <button type="button" onClick={() => onShow(match.id)}>
              기록 보기
            </button>
          )}
        </div>
      </div>
    </li>
  )
}

export default function Matches({ seasons, upcoming, onShow }) {
  const matches = [...seasons.filter((s) => s.teams.length > 0), ...upcoming].reverse()
  return (
    <>
      <h2 className="sectitle">대회</h2>
      {matches.length === 0 && <p className="status">아직 등록된 대회가 없습니다.</p>}
      <ul className="matches">
        {matches.map((match) => (
          <Match key={match.label + match.n} match={match} onShow={onShow} />
        ))}
      </ul>
    </>
  )
}
