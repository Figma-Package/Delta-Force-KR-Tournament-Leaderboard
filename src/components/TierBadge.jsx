/**
 * 색점 + "N티어" 묶음. 리더보드 표와 다음 시즌 로스터가 같은 모양을 써야 해서
 * 어느 한쪽에 두지 않고 따로 뺐습니다. 색은 CSS의 .tierdot.t{n}이 정합니다.
 */
export default function TierBadge({ tier }) {
  return (
    <>
      <span className={`tierdot t${tier}`} />
      {tier + 1}티어
    </>
  )
}
