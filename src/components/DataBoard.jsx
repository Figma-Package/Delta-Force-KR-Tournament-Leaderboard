import { useMemo, useState } from 'react'
import { f1, f2 } from '../lib/format'
import { teamStats } from '../lib/league'
import { ChevronDown, Select } from './ui'
import { toSeasonOptions } from '../lib/filters'

/** 열 하나를 누르면 그 열로 줄 세웁니다. asc는 작을수록 좋은 열입니다. */
const BOARDS = {
  team: {
    label: '팀',
    sort: 'rank',
    rows: (season) => teamStats(season),
    columns: [
      { key: 'rank', label: '등수', asc: true },
      { key: 'name', label: '팀' },
      { key: 'kd', label: 'K/D', format: f2 },
      { key: 'kills', label: '킬' },
      { key: 'deaths', label: '데스', asc: true },
      { key: 'best', label: '팀 내 K/D 1위' },
    ],
  },
  player: {
    label: '선수',
    sort: 'rank',
    rows: (season) => season.standings.players.map((p) => ({ ...p, perGame: p.kills / p.played })),
    columns: [
      { key: 'rank', label: '순위', asc: true },
      { key: 'name', label: '선수' },
      { key: 'score', label: '점수', format: f1 },
      { key: 'kd', label: 'K/D', format: f2 },
      { key: 'kills', label: '킬' },
      { key: 'deaths', label: '데스', asc: true },
      { key: 'perGame', label: '대회당 킬', format: f1 },
      { key: 'wins', label: '우승' },
      { key: 'played', label: '참가' },
    ],
  },
}

const isText = (key) => key === 'name' || key === 'best'

export default function DataBoard({ season, seasons, seasonId, onSeasonChange, onOpen }) {
  const [kind, setKind] = useState('team')
  const [sort, setSort] = useState('rank')
  const [flipped, setFlipped] = useState(false)
  const { columns, rows: read } = BOARDS[kind]

  const rows = useMemo(() => {
    const asc = Boolean(columns.find((c) => c.key === sort).asc) !== flipped
    return read(season).sort((a, b) => (a[sort] - b[sort]) * (asc ? 1 : -1) || a.rank - b.rank)
  }, [columns, read, season, sort, flipped])

  function pick(key) {
    setFlipped(key === sort && !flipped)
    setSort(key)
  }

  return (
    <>
      <div className="datahead">
        <h2 className="sectitle">데이터</h2>
        <Select
          ariaLabel="대회 선택"
          value={seasonId}
          options={toSeasonOptions(seasons)}
          onChange={onSeasonChange}
        />
      </div>
      <div className="datawrap">
        <div className="datatabs" role="group" aria-label="기록 종류">
          {Object.entries(BOARDS).map(([key, board]) => (
            <button
              key={key}
              type="button"
              aria-pressed={kind === key}
              onClick={() => {
                setKind(key)
                setSort(board.sort)
                setFlipped(false)
              }}
            >
              {board.label}
            </button>
          ))}
        </div>
        <div className="board databoard">
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  {columns.map(({ key, label, asc }) => {
                    const up = Boolean(asc) !== flipped
                    return (
                      <th
                        key={key}
                        className={isText(key) ? undefined : 'c'}
                        aria-sort={sort === key ? (up ? 'ascending' : 'descending') : undefined}
                      >
                        {isText(key) ? (
                          label
                        ) : (
                          <button type="button" onClick={() => pick(key)}>
                            {label}
                            <ChevronDown size={12} />
                          </button>
                        )}
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.name}>
                    {columns.map(({ key, format = String }) => (
                      <td key={key} className={isText(key) ? undefined : 'c num'}>
                        {key === 'best' || (key === 'name' && kind === 'player') ? (
                          <button type="button" className="pname" onClick={() => onOpen(row[key])}>
                            {row[key]}
                          </button>
                        ) : (
                          format(row[key])
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length === 0 && <p className="empty">아직 등록된 결과가 없습니다.</p>}
        </div>
      </div>
      <p className="status">
        {kind === 'team'
          ? `${season.label ?? season.id} 성적만 셉니다.`
          : `${season.label ?? season.id}까지 누적한 성적입니다.`}
      </p>
    </>
  )
}
