import PlayerStats from '../PlayerStats'
import { Dialog } from '../ui'
import PlayerForm from './PlayerForm'

/** 선수가 실제로 참가한 대회의 기록과 이름 변경, 삭제. */
export default function PlayerDetail({ player, seasons, run, onRename, onDrop, onClose }) {
  return (
    <Dialog side title="선수 정보" onClose={onClose}>
      {player.played > 0 ? (
        <PlayerStats player={player} seasons={seasons} />
      ) : (
        <p className="hint">아직 참가한 대회가 없습니다.</p>
      )}

      <section>
        <h3>이름 변경</h3>
        <PlayerForm
          player={player}
          run={run}
          onSaved={onRename}
          onCancel={onClose}
          onDrop={() => onDrop(player.name)}
        />
      </section>
    </Dialog>
  )
}
