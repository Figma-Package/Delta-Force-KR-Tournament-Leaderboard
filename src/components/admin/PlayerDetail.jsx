import { useState } from 'react'
import { removePlayer } from '../../lib/api'
import PlayerStats from '../PlayerStats'
import { Dialog } from '../ui'
import PlayerForm from './PlayerForm'

/** player는 언제나 최신 대회까지 누적한 값입니다. */
export default function PlayerDetail({ player, seasons, run, onRename, onClose }) {
  const [busy, setBusy] = useState(false)
  // 저장 전 순위를 들고 있다가, 다시 계산된 순위와 나란히 보여줍니다.
  const [before, setBefore] = useState(null)
  const [error, setError] = useState('')

  async function drop() {
    if (!window.confirm(`${player.name} 선수와 모든 대회 결과를 삭제할까요?`)) return
    setBusy(true)
    const problem = await run((auth) => removePlayer(auth, player.name))
    if (!problem) return onClose()
    setError(problem)
    setBusy(false)
  }

  return (
    <Dialog side title="선수 정보" onClose={onClose}>
      <PlayerStats player={player} seasons={seasons} />

      <section>
        <h3>선수 수정</h3>
        <PlayerForm
          seasons={seasons}
          player={player}
          run={(action) => {
            setBefore(null)
            return run(action)
          }}
          onSaved={(name) => (name === player.name ? setBefore(player.rank) : onRename(name))}
        />
        <p className="notice" role="status">
          {before !== null &&
            (before === player.rank
              ? `저장했습니다. 통합 ${player.rank}위 유지`
              : `저장했습니다. 통합 ${before}위 → ${player.rank}위`)}
        </p>
      </section>

      <p className="notice err" role="alert">
        {error}
      </p>
      <button type="button" className="btn danger" disabled={busy} onClick={drop}>
        선수 삭제
      </button>
    </Dialog>
  )
}
