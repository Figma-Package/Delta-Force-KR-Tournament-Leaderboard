/**
 * 대회 결과 원본. 규칙(TIER_COUNT 등)은 src/config/constants.js에 있고
 * 이 파일은 콘텐츠만 담습니다 — 시즌을 추가할 때 여기만 고치면 됩니다.
 *
 * 시즌 하나의 모양:
 *   { id, label, promote, teams: [{ name, rank, players: [[이름, 킬, 데스], ...] }] }
 *   players는 티어 순서대로 TIER_COUNT명 (0번이 1티어).
 */
export const DEFAULT_DATA = {
  seasons: [
    {
      id: 'S01',
      label: '1회 대회',
      promote: 2,
      teams: [
        {
          name: 'G팀',
          rank: 1,
          players: [
            ['믕봉믕', 11, 4],
            ['델델델델델', 12, 3],
            ['에이전트햄부기', 10, 2],
          ],
        },
        {
          name: 'B팀',
          rank: 2,
          players: [
            ['Mandel3Sak', 15, 5],
            ['진', 7, 5],
            ['ZBCat', 3, 5],
          ],
        },
        {
          name: 'A팀',
          rank: 3,
          players: [
            ['JÀPPY', 7, 5],
            ['이마시노미사키', 6, 5],
            ['박코드', 1, 6],
          ],
        },
        {
          name: 'D팀',
          rank: 4,
          players: [
            ['에펙할사람', 13, 4],
            ['Devbie', 3, 4],
            ['qp9', 4, 5],
          ],
        },
        {
          name: 'F팀',
          rank: 5,
          players: [
            ['채로희', 3, 5],
            ['운좋은49히도라', 5, 3],
            ['Ejun', 2, 4],
          ],
        },
        {
          name: 'C팀',
          rank: 6,
          players: [
            ['내가중빡이', 4, 6],
            ['dusksw0', 1, 6],
            ['창근', 0, 6],
          ],
        },
        {
          name: 'E팀',
          rank: 7,
          players: [
            ['Zakaranda', 7, 5],
            ['그머지', 3, 5],
            ['SeanJoaquin', 5, 4],
          ],
        },
      ],
    },
  ],
}
