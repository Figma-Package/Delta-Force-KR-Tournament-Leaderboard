import { useState } from 'react'

/**
 * 보고 있는 시즌을 고릅니다.
 * 고른 시즌이 사라졌거나(주소가 바뀐 경우) 아직 안 골랐으면 가장 최근 시즌으로 물러납니다.
 */
export function useSeasonStandings(seasons) {
  const [seasonId, setSeasonId] = useState(null)
  const latest = seasons.at(-1)
  const season = seasons.find((s) => s.id === seasonId) ?? latest

  return { season, seasonId: season.id, setSeasonId, standings: season.standings, latest }
}
