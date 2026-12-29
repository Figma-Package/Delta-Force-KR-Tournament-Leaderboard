-- tier는 첫 참가 때의 티어(0 = 1티어)입니다. 그 뒤의 티어는 대회 결과로 계산합니다.
CREATE TABLE IF NOT EXISTS roster (
  name TEXT PRIMARY KEY,
  tier INTEGER NOT NULL
);
-- 선수 한 명의 대회 하나. n은 회차입니다.
CREATE TABLE IF NOT EXISTS results (
  n INTEGER NOT NULL,
  name TEXT NOT NULL,
  team TEXT NOT NULL,
  team_rank INTEGER NOT NULL,
  kills INTEGER NOT NULL,
  deaths INTEGER NOT NULL,
  PRIMARY KEY (n, name)
);
CREATE TABLE IF NOT EXISTS login_failures (ip TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS login_failures_ip ON login_failures (ip, at);
-- 대회 정보. 결과보다 먼저 등록하면 예정된 대회가 됩니다. held_on은 YYYY-MM-DD입니다.
CREATE TABLE IF NOT EXISTS tournaments (
  n INTEGER PRIMARY KEY,
  label TEXT NOT NULL,
  held_on TEXT,
  promote INTEGER NOT NULL,
  video TEXT
);
CREATE TABLE IF NOT EXISTS notices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
-- before는 그 변경 직전의 전체 데이터(JSON)입니다. 되돌리기가 씁니다.
CREATE TABLE IF NOT EXISTS logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  action TEXT NOT NULL,
  before TEXT NOT NULL
);
