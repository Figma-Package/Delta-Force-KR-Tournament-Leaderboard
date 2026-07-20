# 델타포스 디시 티어리그 · 승격/하락 성적표

델타포스 디시인사이드 대회 결과로 1/2/3티어의 승격·하락을 계산해 보여주는 정적 사이트입니다.
**데이터베이스가 없습니다.** 성적표 전체가 주소(URL 해시)에 담기므로, 링크 하나만 공유하면 상대도 같은 화면을 봅니다.

## 개발

```bash
npm install
npm run dev        # 개발 서버 (HMR)
npm run build      # dist/ 생성
npm run preview    # 빌드 결과 확인
npm run lint       # ESLint
npm run format     # Prettier
```

## 점수 계산

```
종합 점수 = (K/D × 10) + (팀 수 + 1 − 팀 순위) × 2
```

티어별로 점수 내림차순 정렬한 뒤, 상위 `promote`명을 위 티어로, 하위 `promote`명을 아래 티어로 보냅니다.
1티어는 승격이, 3티어는 하락이 없으므로 각 티어 인원은 그대로 유지됩니다.

시즌 1 기준 최고점은 3티어의 에이전트햄부기(64.0, 10킬 2데스 · 우승팀)입니다.

> 팀 순위 보너스가 최대 14점이라, 킬이 거의 없는 선수는 소속팀 성적만으로 순위가 갈립니다.
> 개인 기여를 더 강조하려면 [`src/lib/scoring.js`](src/lib/scoring.js)의 팀 보너스 계수 `2`를 낮추면 됩니다.

## 데이터 형식

페이지 하단 **데이터 편집 · 시즌 추가**를 열고 JSON을 고친 뒤 **링크 만들기**를 누르면 주소가 갱신됩니다.

```jsonc
{
  "seasons": [
    {
      "id": "S01", // 상단 드롭다운에 표시되는 이름
      "label": "1회 대회",
      "promote": 2, // 티어별 승격/하락 인원
      "tierNames": ["에이스", "코어", "루키"],
      "teams": [
        {
          "name": "G팀",
          "rank": 1, // 대회 최종 순위
          // 배열 순서가 곧 티어입니다: [1티어, 2티어, 3티어]
          "players": [
            ["믕봉믕", 11, 4], // [이름, 킬, 데스]
            ["델델델델델", 12, 3],
            ["에이전트햄부기", 10, 2],
          ],
        },
      ],
    },
  ],
}
```

**시즌 추가**는 `seasons` 배열 뒤에 같은 모양으로 하나 더 붙이면 됩니다. 드롭다운에 자동으로 나타나고,
기본 표시는 배열의 마지막(가장 최근) 시즌입니다.

잘못된 JSON은 무엇이 틀렸는지 알려주고 기본 데이터로 되돌아갑니다. 시즌 `id`가 겹치면 그것도 잡아냅니다.

## 구조

```
src/
  lib/scoring.js        점수·순위·다음 시즌 로스터 계산 (순수 함수, Node로 바로 실행 가능)
  lib/urlCodec.js       JSON ↔ base64url 인코딩 + 입력 검증
  lib/defaultData.js    S01 기본 데이터
  hooks/useHashData.js  주소 해시를 상태의 원천으로 삼는 훅
  components/           TopBar · Leaderboard · NextSeason · DataEditor
artifact/               claude.ai 아티팩트 게시용 단일 HTML (구버전 디자인, 앱과 별개)
```

화면은 전적 검색 사이트 계열의 다크 리더보드 한 장입니다. 시즌·티어 드롭다운과 이름 검색으로 걸러 보고,
행 왼쪽 색 띠와 맨 오른쪽 칸이 다음 시즌 이동 방향을 나타냅니다.

## 배포

`main`에 push하면 [GitHub Actions](.github/workflows/deploy.yml)가 lint → build → Pages 배포까지 처리합니다.
저장소 **Settings → Pages → Source**를 **GitHub Actions**로 한 번 지정해 주세요.

`vite.config.js`의 `base: './'` 덕분에 `user.github.io/<repo>/` 하위 경로와 커스텀 도메인 루트 양쪽에서 모두 동작합니다.
