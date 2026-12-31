-- 이어하기 기록. id는 코드의 SHA-256이라 표만 봐서는 코드를 알 수 없다
CREATE TABLE IF NOT EXISTS saves (
  id TEXT PRIMARY KEY,
  rev INTEGER NOT NULL,
  body TEXT NOT NULL,
  saved_at INTEGER NOT NULL,
  -- 마지막으로 저장한 날과 그날 덮어쓴 횟수
  day TEXT NOT NULL,
  writes INTEGER NOT NULL
) WITHOUT ROWID;

-- 그날 새로 만든 코드의 수. 오늘 것 한 줄만 남긴다
CREATE TABLE IF NOT EXISTS days (
  day TEXT PRIMARY KEY,
  created INTEGER NOT NULL
) WITHOUT ROWID;
