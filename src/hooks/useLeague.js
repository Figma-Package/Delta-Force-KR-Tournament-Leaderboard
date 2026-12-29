import { useEffect, useMemo, useState } from 'react'
import BASE from '../data/seasons.json'
import { fetchLeague } from '../lib/api'
import { buildLeague, toTournaments, upcomingOf } from '../lib/league'
import { validate } from '../lib/schema'
import { decode, encode } from '../lib/urlCodec'

/**
 * 옛 공유 링크는 주소 해시에 그때의 데이터를 담고 있습니다.
 * 예전 사이트가 주소에 늘 심어 두던 원본 데이터는 지난 기록이 아니므로 없는 셈 칩니다.
 */
function readSnapshot() {
  const hash = window.location.hash.replace(/^#/, '')
  if (!hash) return { data: null, error: null }
  try {
    const parsed = decode(hash)
    const problem = validate(parsed)
    if (problem) throw new Error(problem)
    return { data: encode(parsed) === encode(BASE) ? null : parsed, error: null }
  } catch (e) {
    return { data: null, error: `링크의 기록을 읽지 못해 최신 순위를 보여줍니다. ${e.message}` }
  }
}

const EMPTY = { tournaments: null, upcoming: [], notices: [], error: null }

/** 공개 화면의 데이터. 탭으로 돌아올 때마다 새로 읽어 순위를 최신으로 맞춥니다. */
export function useLeague() {
  const [snapshot, setSnapshot] = useState(readSnapshot)
  const [remote, setRemote] = useState(EMPTY)

  useEffect(() => {
    const onHash = () => setSnapshot(readSnapshot())
    const load = () => {
      if (document.hidden) return
      fetchLeague().then(
        (rows) =>
          setRemote({
            tournaments: toTournaments(rows),
            upcoming: upcomingOf(rows),
            notices: rows.notices ?? [],
            error: null,
          }),
        () =>
          setRemote((prev) => ({
            ...prev,
            tournaments: prev.tournaments ?? BASE.seasons,
            error: '최신 전적을 불러오지 못했습니다. 새로고침해 주세요.',
          }))
      )
    }
    load()
    window.addEventListener('hashchange', onHash)
    document.addEventListener('visibilitychange', load)
    return () => {
      window.removeEventListener('hashchange', onHash)
      document.removeEventListener('visibilitychange', load)
    }
  }, [])

  const seasons = useMemo(
    () => buildLeague(snapshot.data?.seasons ?? remote.tournaments ?? BASE.seasons),
    [snapshot.data, remote.tournaments]
  )
  return {
    seasons,
    upcoming: remote.upcoming,
    notices: remote.notices,
    error: snapshot.error ?? remote.error,
    isSnapshot: snapshot.data !== null,
    loading: snapshot.data === null && remote.tournaments === null,
  }
}
