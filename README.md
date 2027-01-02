# 오늘도 지켜멍 (가제)

주인이 할 일을 하는 동안 강아지가 '귀찮음 군단'으로부터 집을 지키는 방치형 로그라이크 디펜스입니다. 뽑기에 쓰는 보석은 돈이 아니라 산책, 운동, 책읽기, 청소 같은 실제 생활로만 얻습니다.

혼자, 또는 가까운 사람들과 즐기려고 만드는 비영리 게임입니다.

![전투, 승리, 팀 고르기, 쉬는 동안 모은 골드](docs/images/cute-stage.png)

## 해보기

[Node.js](https://nodejs.org) 22.12 이상이 필요합니다. 처음 한 번은 `npm install`을 실행합니다.

| 명령 | 하는 일 |
|---|---|
| `npm run dev` | 개발하면서 바로 보기 |
| `npm run build:single` | 인터넷 없이 여는 파일 하나(`dist-single/index.html`) 만들기 |
| `npm test` | 규칙 검사 |
| `npm run e2e` | 폰 크기 화면에서 실제로 진행하는 검사 |
| `npm run deploy` | Cloudflare Workers에 올리기 |
| `npm run balance` | 며칠씩 모의로 해 보며 성장 속도 재기(약 1분) |
| `npm run compare` | 같은 힘으로 붙여 장소, 보스, 동료 견주기 |

주소 뒤에 `?seed=1`을 붙이면 같은 판을 다시 하고, `?speed=20`을 붙이면 빨리 감습니다.

## 문서

- [기획서](docs/superpowers/specs/2026-12-29-guard-dog-design.md)
- [1차 버전 개발 계획](docs/superpowers/plans/2026-12-29-guard-dog-v1.md)
- [2차 버전 설계](docs/superpowers/specs/2026-12-31-guard-dog-v2-design.md)
- [2차 버전 개발 계획](docs/superpowers/plans/2026-12-31-guard-dog-v2.md)
- [3차 버전 설계](docs/superpowers/specs/2026-12-31-guard-dog-v3-design.md)
- [3차 버전 개발 계획](docs/superpowers/plans/2026-12-31-guard-dog-v3.md)
- [캐릭터 그림 바꾸기](docs/superpowers/specs/2027-01-02-cuter-characters-design.md)
- [인터넷에 올리기 확인 목록](docs/deploy.md)
- [개발 기록](docs/progress.md)
- [성장 속도 맞추기](docs/balance.md)
- [화면 시안](docs/images/screens.png)
