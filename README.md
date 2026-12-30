# 델타포스 디시 티어리그 · 승격·강등 성적표

델타포스 디시인사이드 대회 결과로 1/2/3티어의 승격·강등을 계산해 보여주는 정적 사이트입니다.
화면은 GitHub Pages가, 관리자가 등록한 전적은 Cloudflare Worker가 맡습니다.

## 개발

```bash
npm install
npm run dev        # 개발 서버 (HMR)
npm run build      # dist/ 생성
npm run preview    # 빌드 결과 확인
npm run lint       # ESLint
npm run format     # Prettier
npm run test       # Vitest (점수 계산·URL 인코딩)
```

## 점수 계산

```
종합 점수 = (누적 킬 ÷ 누적 데스 × 10) + 참가한 대회마다 (팀 수 + 1 − 팀 순위) × 2 의 평균
```

티어별로 점수 내림차순 정렬한 뒤, 상위 `promote`명을 위 티어로, 하위 `promote`명을 아래 티어로 보냅니다.
1티어는 승격이, 3티어는 강등이 없으므로 각 티어 인원은 그대로 유지됩니다.

시즌 1 기준 최고점은 3티어의 에이전트햄부기(64.0, 10킬 2데스 · 우승팀)입니다.

## 2단 승급·강등

한 시즌에 두 티어를 건너뛰는 규칙입니다. 3티어 선수가 1티어보다 강한데 한 단계씩만 올라가면
다음 시즌에도 여전히 제자리를 못 찾는 문제를 교정합니다.

**자격 — 통합 순위 기준.** 전체 선수를 점수순으로 줄 세워 티어 정원(= 팀 수)씩 자른 구간이
그 선수의 "실력 티어"입니다. 실제 티어와 실력 티어가 두 단계 이상 벌어지면 자격을 얻습니다.
티어 안에서 1등인지가 아니라 **리그 전체에서 그 자리에 있을 자격이 증명되는지**를 봅니다.

**인원 보존 — 1:1 스왑.** 자격자를 그냥 올리면 위 티어 인원이 늘어납니다. 그래서 2단 승급자와
2단 강등자를 짝지어 자리를 맞바꿉니다. 짝이 안 맞으면 적은 쪽에 맞추고, `promote`도 넘지 않습니다.

**슬롯 소비.** 2단 이동은 건너뛴 경계를 모두 지나므로, 지나간 경계의 일반 이동 인원을 하나씩 줄입니다.
이 처리가 없으면 2단 이동이 생길 때마다 티어 인원이 어긋납니다.

시즌 1에 적용하면 이렇게 됩니다 — 티어 인원은 7/7/7 그대로입니다.

| 선수           | 점수 | 이동              | 사유                      |
| -------------- | ---: | ----------------- | ------------------------- |
| 에이전트햄부기 | 64.0 | 3티어 → **1티어** | 통합 1위. 실력 티어 0     |
| 델델델델델     | 54.0 | 2티어 → 1티어     | 일반 승격                 |
| ZBCat          | 18.0 | 3티어 → 2티어     | 통합 10위라 1티어 정원 밖 |
| 채로희         | 12.0 | 1티어 → 2티어     | 일반 강등                 |
| 내가중빡이     | 10.7 | 1티어 → **3티어** | 통합 18위. 실력 티어 2    |

건너뛸 폭은 [`config/constants.js`](src/config/constants.js)의 `JUMP_SIZE`입니다.

> 팀 순위 보너스가 최대 14점이라, 킬이 거의 없는 선수는 소속팀 성적만으로 순위가 갈립니다.
> 개인 기여를 더 강조하려면 [`src/lib/scoring.js`](src/lib/scoring.js)의 `TEAM_RANK_WEIGHT`를 낮추면 됩니다.
> 두 계수(`KD_WEIGHT`, `TEAM_RANK_WEIGHT`)는 이름 있는 상수라 푸터 문구도 자동으로 따라갑니다.

## 데이터 형식

선수와 대회 결과는 관리자 화면에서 등록하며 서버(D1)가 원본입니다. [`src/data/seasons.json`](src/data/seasons.json)은
서버에 연결하지 못할 때 보여주는 1회 대회 기록입니다.

```jsonc
{
  "seasons": [
    {
      "id": "S01", // 상단 드롭다운에 표시되는 이름
      "label": "1회 대회",
      "promote": 2, // 티어별 승격·강등 인원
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

새 대회는 관리자가 다음 회차 결과를 처음 저장할 때 생깁니다.

잘못된 JSON은 무엇이 틀렸는지 알려주고 기본 데이터로 되돌아갑니다. 시즌 `id`가 겹치면 그것도 잡아냅니다.

## 관리자

주소는 `https://tuki-dev-ops.github.io/Delta-Force-Dcinside/admin/` 입니다. 공개 화면에는 링크가 없습니다.

- **대시보드**: 우승 분대, 리그 요약, 상위 10명, 최근 저장한 결과
  빠진 팀·선수·날짜가 있으면 "확인할 것"에 나옵니다.
- **선수목록**: 등록한 선수 전체 또는 대회별 참가자, 검색, 티어 필터. 선수를 누르면 참가한 대회의 기록이 열리고 이름을 바꾸거나 지웁니다.
- **대회**: 다음 대회 일정 등록, 이름·날짜·승격 인원·다시보기 주소, 팀 단위 결과 일괄 입력. 삭제는 마지막 대회만 됩니다.
  취소와 삭제는 모든 입력 화면에 있고, 작업 결과와 확인은 팝업(`ui/Feedback`)으로 알립니다.
- **변경 기록**: 최근 변경 100건과 되돌리기, 엑셀용 CSV와 전체 백업(JSON) 내려받기

선수·대회·변경 기록 표는 10개씩 나눠 보여줍니다(`hooks/usePaging.js`).

선수는 이름만 등록합니다. 팀 이름·등수·킬·데스는 대회의 결과 입력에서 등록한 선수를 골라 넣습니다.
저장하는 즉시 점수·통합 순위·승격·강등이 다시 계산됩니다. 방문자는 새로고침하거나 탭으로 돌아올 때 새 순위를 봅니다.

- 대회를 고르면 그 대회에 나온 선수만 나옵니다. 빠진 선수는 자신이 나온 대회에서만 보이고, 티어와 누적 성적은 다시 나올 때 이어집니다.
- 랭킹보드의 킬/데스와 K/D는 고른 대회만의 값이고, 점수와 순위는 누적입니다. 선수를 누르면 누적 성적이 나옵니다.
- 대회 결과 입력에서는 티어를 고르지 않습니다. 처음 나온 선수는 그 대회 참가자를 점수순으로 셋으로 나눈 티어를 받습니다.
- 두 번째 참가부터의 티어는 앞 대회의 승격·강등 결과를 따릅니다.
- 1등 팀 선수가 우승 분대로 표시됩니다.
- 세 티어에 선수가 2명씩 등록되기 전에는 아무도 승격·강등하지 않습니다.

## 서버

선수(`roster`), 대회 결과(`results`), 대회 정보(`tournaments`), 변경 기록(`logs`)은 Cloudflare Worker와 D1([`worker/`](worker/))에 저장됩니다.

비밀번호는 Worker의 `ADMIN` 시크릿(`아이디:비밀번호`, 아이디는 소문자)에만 있습니다. 15분에 10번 틀리면 그 IP를 잠급니다.

```bash
cd worker
# 처음 한 번: 표를 만들고 1회 대회를 넣습니다. schema.sql은 없는 표만 만들므로 표가 늘었을 때 다시 실행해도 됩니다
npx wrangler d1 execute delta-force-league --remote --file schema.sql
npx wrangler d1 execute delta-force-league --remote --file seed.sql

npx wrangler deploy              # 서버 배포
npx wrangler secret put ADMIN    # 비밀번호 바꾸기

# 로컬 개발: worker/.dev.vars에 ADMIN="아이디:비밀번호"를 적고
npx wrangler d1 execute delta-force-league --local --file schema.sql
npx wrangler d1 execute delta-force-league --local --file seed.sql
npx wrangler dev --port 8790
VITE_API_URL=http://localhost:8790 npm run dev   # 저장소 루트에서
```

## 구조

계층이 한 방향으로만 의존합니다: `config` ← `lib` ← `hooks` ← `components` ← `App`.
아래층은 위층을 모르므로, 순수 로직(`lib`)은 화면 없이 그대로 테스트할 수 있습니다.

```
src/
  config/constants.js       티어 수·화면 갈래·이동 방향 등 공용 이름 (단일 진실 공급원)
  data/seasons.json           서버에 연결하지 못할 때 쓰는 1회 대회 기록

  lib/scoring.js            점수·순위·다음 시즌 로스터 계산 (순수 함수)
  lib/filters.js            리더보드 필터 규칙 + 드롭다운 항목 목록
  lib/schema.js             주소로 들어온 데이터 검증 (한국어 메시지)
  lib/urlCodec.js           JSON ↔ 압축 해시 (lz-string, 예전 base64 링크 호환)
  lib/api.js                전적 서버 호출
  lib/league.js             서버의 선수별 결과 → 대회별 누적 순위
  lib/format.js             표에 찍을 숫자 자릿수

  hooks/useLeague.js        최신 전적, 또는 옛 해시 링크의 기록
  hooks/useRankFlip.js      순위가 바뀐 행을 새 자리로 움직임
  hooks/useSeasonStandings.js  보고 있는 시즌과 그 계산 결과
  hooks/usePaging.js        목록을 10개씩 나눔
  hooks/useUnsaved.js       저장하지 않은 입력을 버리기 전에 물음
  hooks/usePlayerFilters.js    필터 상태 한 덩어리 + 걸러진 목록

  components/ui/            도메인을 모르는 재사용 부품 (Select · Combobox · Feedback · DateSelect · Pager · Avatar · Logo · IconButton · icons), 일반 아이콘은 lucide-react
  components/               Hero · SiteHeader · TopBar · Leaderboard · Matches · NextSeason · TierBadge
  components/admin/         Login · Dashboard · Players · PlayerDetail · PlayerForm · Tournaments · RoundForm · History
  components/fx/            첫 방문 3D 스플래시, 첫 화면 불티 (three)
  styles/                   tokens → base → layout → components/*.css 순으로 읽힘
artifact/                   claude.ai 아티팩트 게시용 단일 HTML (구버전 디자인, 앱과 별개)
```

**확장할 때 손대는 곳**

| 하고 싶은 일   | 고칠 파일                                                               |
| -------------- | ----------------------------------------------------------------------- |
| 점수식 조정    | `lib/scoring.js`의 `KD_WEIGHT` · `TEAM_RANK_WEIGHT`                     |
| 티어 수 변경   | `config/constants.js`의 `TIER_COUNT` + `styles/tokens.css`의 `--tier-*` |
| 2단 → 3단 이동 | `config/constants.js`의 `JUMP_SIZE`                                     |
| 필터 추가      | `lib/filters.js` + `TopBar`에 `<Select>` 한 줄                          |
| 화면 갈래 추가 | `config/constants.js`의 `VIEW` + `SiteHeader`의 `NAV_ITEMS`             |
| 색·서체 변경   | `styles/tokens.css`                                                     |

공개 화면은 랭킹, 대회, 승격·강등 세 메뉴입니다. 구성은 Delta Force Invitational 공식 사이트를 참고했습니다.

**티어 칸은 승격·강등이 적용된 결과를 보여줍니다.** 움직인 선수는 `1티어 ←2티어`처럼 원래 티어를 함께 답니다.
티어 필터도 적용 후 기준입니다.

### 옛 공유 링크

예전에는 주소 해시가 데이터를 들고 있었습니다. 그 링크는 계속 열리며, 담긴 기록이 원본과 다르면 지난 기록이라고 안내합니다.
새로 공유할 때는 기본 주소를 보내면 됩니다.

### 이미지

`src/assets`의 전장 이미지는 Steam 상점과 [Delta Force Invitational 사이트](https://df.qq.com/dfi/)의 공식 이미지를 잘라 쓴 것입니다. 권리는 Tencent, TiMi Studio Group, Team Jade에 있습니다.

## 배포

`main`에 push하면 [GitHub Actions](.github/workflows/deploy.yml)가 lint → build → Pages 배포까지 처리합니다.
저장소 **Settings → Pages → Source**를 **GitHub Actions**로 한 번 지정해 주세요.

`vite.config.js`의 `base: './'` 덕분에 `user.github.io/<repo>/` 하위 경로와 커스텀 도메인 루트 양쪽에서 모두 동작합니다.
