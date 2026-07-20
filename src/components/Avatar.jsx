import { useState } from 'react'

/** public/avatar.webp. BASE_URL을 붙여야 하위 경로 배포에서도 맞습니다. */
const AVATAR_SRC = `${import.meta.env.BASE_URL}avatar.webp`

/**
 * 선수 아바타. 공용 이미지를 쓰되, 파일이 없거나 로드에 실패하면
 * 이름 첫 글자로 물러납니다. 깨진 이미지 아이콘을 보이지 않게 하려는 것입니다.
 */
export default function Avatar({ name, tier }) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <span className={`avatar t${tier}`} aria-hidden="true">
        {[...name][0]}
      </span>
    )
  }

  return (
    <img
      className={`avatar img t${tier}`}
      src={AVATAR_SRC}
      alt=""
      width="32"
      height="32"
      loading="lazy"
      onError={() => setFailed(true)}
    />
  )
}
