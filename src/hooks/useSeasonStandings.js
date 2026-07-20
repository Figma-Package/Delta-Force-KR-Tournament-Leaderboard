import { useMemo, useState } from 'react'
import { buildStandings } from '../lib/scoring'

/**
 * 보고 있는 시즌과 그 계산 결과를 묶어 돌려줍니다.
 * 고른 시즌이 사라졌거나(주소가 바뀐 경우) 아직 안 골랐으면 가장 최근 시즌으로 물러납니다.
 */
export function useSeasonStandings(data) {
  const [seasonId, setSeasonId] = useState(null)

  const season = useMemo(
    () => data.seasons.find((s) => s.id === seasonId) ?? data.seasons[data.seasons.length - 1],
    [data.seasons, seasonId]
  )

  const standings = useMemo(() => buildStandings(season), [season])

  return { season, seasonId: season.id, setSeasonId, standings }
}
