# 오늘도 지켜멍

방치형 로그라이크 디펜스 웹 게임(TypeScript, Vite, Preact, 캔버스). 혼자나 가까운 사람들과 하는 비영리 게임이다. 앱스토어에 내거나 돈을 받는 기능(결제, 광고)은 만들지 않는다.

## 명령

- `npm test` - 규칙 검사(vitest, 몇 초)
- `npx tsc --noEmit` - 타입 검사. 커밋 전에 `npm test`와 함께 통과해야 한다
- `npm run e2e` - 폰 크기 화면 검사(약 1분). 빌드와 서버 실행까지 알아서 한다. 하나만: `npx playwright test gems -g "이름"`
- `npm run balance -- [날짜=14] [사람 수=15]` - 성장 속도 재기(약 1분). 목표를 벗어나면 실패로 끝난다
- `npm run compare` - 같은 힘으로 붙여 장소와 보스 견주기. `-- team`은 동료, `-- gear`는 총과 방석
- `npm run build:single` - 파일 하나로 된 게임(`dist-single/index.html`)
- `CLOUDFLARE_ACCOUNT_ID=... npm run deploy` - Cloudflare Workers(`guard-dog`)에 올리기. 하기 전에 확인받고 `docs/deploy.md`의 목록을 따른다
- `python3 tools/sprites/build.py` - 캐릭터 그림 다시 만들기(강아지와 동료는 `friends.py`, 강아지에 겹치는 장비는 `gear.py`, 적은 `characters.py`와 `places.py`), `node tools/icons.mjs` - 앱 아이콘 다시 만들기

## 구조

- `src/core` - 게임 규칙. 순수 함수만. DOM, `Date.now()`, `Math.random()` 금지(시각과 난수는 인자로 받는다)
- `src/data` - 장소, 동료, 적, 아이템, 미션, 누적 보상 표. **조정하는 숫자는 모두 `src/data/balance.ts`에** 둔다
- `src/core/battle` - 전투. 튕기기와 되돌리기 같은 특별한 규칙은 `tricks.ts`, 방석은 `pads.ts`, 특수 스킬은 `specials.ts`
- `src/core/friends.ts` - 스테이지를 깨면 합류하는 동료(`JOINS`)
- `src/view` - 캔버스 그리기, `src/ui` - 화면(Preact), `src/app` - 시간, 저장, 소리, 오프라인처럼 브라우저와 닿는 부분
- `src/sim` - 화면 없이 며칠을 해 보는 모의 플레이
- `hosting/worker.ts` - 올린 파일을 내주는 서버 코드. `tools/pack.mjs`가 빌드 결과와 묶어 `dist-worker/`에 만든다. `/api/` 주소는 `hosting/saves.ts`가 받아 D1(`hosting/schema.sql`)에 저장한다
- `src/app/cloud.ts` - 이어하기. 켠 사람의 기록만 서버와 맞춘다. 파일 하나로 된 게임에서는 끈다

## 규칙

- 기록(`GameState`)은 `reduce(state, action)`로만 바꾼다. 바뀐 것이 없으면 같은 객체를 돌려준다
- 전투 한 칸은 1/30초로 고정이다. 같은 시드면 결과가 같아야 한다
- 보석은 생활 미션으로만 늘어난다
- 화면 글은 한국어. 속성은 색만으로 구분하지 않고 항상 무늬를 함께 보여 준다
- 저장에 항목을 더할 때는 `newGame`에 기본값을 넣으면 옛 기록에 채워진다(`src/core/save.ts`의 `parseSave`)
- 이어하기에서 묻지 않고 기록을 버리면 안 된다. 기록을 바꾸는 길을 더하면 바뀌기 전의 것을 `RESCUE_KEY`에 남기고, 두 기기로 하는 검사(`tests/app/cloud.test.ts`)를 함께 쓴다
- 가만히 두어도 저절로 바뀌는 항목을 기록에 더하면 `progressMark`(`src/app/cloud.ts`)에서 뺀다. 빼지 않으면 켤 때마다 두 기록 중에 고르라고 한다
- 방어선을 채우는 길은 `mend` 하나다. 다른 곳에서 `wallHp`를 직접 늘리지 않는다
- 저장소는 공개다. 강아지 사진 원본과 개인정보를 넣지 않는다
- 인터넷에 올리는 일(배포, 공개 링크)은 하기 전에 사용자에게 확인받는다

## 숫자를 바꿀 때

1. `src/data/balance.ts`를 고친다. 전체 난이도는 `DIFFICULTY` 하나로 조절한다(적의 체력과 공격력에 곱함). 검사는 숫자를 직접 적지 말고 이 표를 가져다 쓴다
2. `npm run balance`로 목표를 확인한다. 원리와 이유는 `docs/balance.md`
3. 방치 수입과 적 체력이 스테이지마다 느는 비율(1.22)은 같아야 한다. 다르면 갈수록 빨라지거나 막힌다

## 걸리기 쉬운 곳

- 화면 검사는 `?seed=1`, `?speed=20`으로 판을 고정하고 빨리 감는다. seed가 있으면 `window.guardDog`로 전투를 들여다볼 수 있다
- 출전 준비 5초는 `?speed=`로 감기지 않는다. 감으면 검사가 버튼을 누르기 전에 저절로 출전한다
- 새 동료가 합류할 만큼 진행한 기록으로 화면 검사를 열면 인사 창이 먼저 뜬다. 인사를 볼 검사만 `meet`을 켠다(`tests/e2e/helpers.ts`)
- 화면 검사는 서비스 워커를 막고 돈다. 오프라인 검사(`pwa.spec.ts`)와 이어하기 검사 하나에서만 켠다
- 이어하기 화면 검사는 `tests/e2e/server.ts`가 올릴 때와 같은 서버 코드를 메모리 안의 SQLite로 돌린다
- `Address in use`나 `Found another Vite preview process`가 나오면 앞 실행의 서버가 아직 꺼지는 중이다. 잠시 뒤 다시 돌린다
- `BattleView`의 `stamp`와 `SpriteBank.drawMany`는 ctx에 배율만 걸려 있다고 보고 그린다. 회전이나 이동을 건 채로 부르지 않는다
- 적마다 그리는 것은 `stamp`나 `drawMany`로 한 번 그려 두고 쓴다. 매번 새로 그리면 성능 검사(`perf.spec.ts`)를 넘지 못한다
- 캔버스에 큰 그림을 붙일 때는 화면 점에 딱 맞춘다(`SpriteBank.drawRoom`). 조금만 어긋나거나 늘어나도 열 배쯤 느리다
- 성능은 같은 코드도 초당 5~10장면씩 흔들린다. 두 버전을 견줄 때는 처음 몇 초를 버리고 번갈아 여러 번 잰다
- 강아지는 몸, 장비, 총을 한 장으로 합쳐 두고 쓴다(`sprites.ts`의 `layered`). 장면마다 겹쳐 그리면 느려진다
- 막힌 사람 수(`npm run balance`)는 우연히 많이 흔들린다(240명으로도 ±5명). 이 숫자로 비교할 때는 240명으로 재고(8분쯤), 뽑기 쪽 숫자를 바꾸면 두 달(`-- 60 6`)도 함께 본다
- Cloudflare 정적 파일(`assets`) 설정으로 바꾸지 않는다. 클라우드 세션에서는 인증 값이 바뀌어 올리기가 401로 실패한다
- 게임 주소는 계정 이름이 들어 있어서 저장소에 적지 않는다
- 강아지와 동료는 둥근 모양, 큰 눈, 발그레한 볼로 그린다. 뾰족한 털과 화난 눈썹은 쓰지 않는다. 적은 일부러 심술궂게 둔다
- 그림을 고친 뒤 `git status`에 고치지 않은 그림이 나오면 그림 도구(`draw.py`)가 함께 바뀐 것이다
- 카드가 뜬 뒤 0.35초 동안의 누름은 일부러 무시한다(`aria-disabled`)

## 문서

기획 `docs/superpowers/specs/`, 계획 `docs/superpowers/plans/`, 단계별 기록과 결정 `docs/progress.md`. 새로 정한 것과 이유는 `docs/progress.md`에 적는다.

## GitHub Actions 사용량

이 저장소는 공개라 실행 시간이 과금되지 않고 지금은 자동 작업도 없다. 자동 작업을 만들거나 저장소를 비공개로 바꾸면 계정의 다른 저장소와 같은 방식으로 한다.

- 배포는 하루치 작업을 묶어 하루 1회를 기본으로 한다. 배포한 게임에 지금 오류가 보이는 경우, 또는 사용자가 바로 배포하라고 한 경우만 예외다. 배포 전에 확인받는 규칙은 그대로 따른다.
- 푸시는 로컬 검사를 통과시킨 뒤 단계 단위로 묶어서 한다. 작은 수정마다 올리지 않는다.
- 자동 작업(워크플로)을 만들 때는 문서만 바뀐 푸시를 건너뛰고, 새 푸시가 오면 앞 검사를 멈추고, 같은 커밋이 이미 통과한 검사를 되풀이하지 않게 한다. 배포 작업은 중간에 멈추지 않는다.
- 사용량을 줄이려고 검사를 빼거나 실패를 숨기지 않는다.
