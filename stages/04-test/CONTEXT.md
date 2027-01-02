# 04 테스트

## 입력
- `stages/01-plan/output/버전-plan.md`의 확인 방법
- `stages/03-build/output/버전-changes.md`
- `tests/run.js`, `tests/playtest-bot.js`

## 할 일
1. `node tests/run.js`를 돌린다. 실패하면 03으로 돌아가고, 고치는 동안에는 실패한 것만 다시 본다.
2. 전투 수치나 맵이 바뀌었으면 `node tests/playtest-bot.js`로, 데모의 길이가 바뀌었으면 `node tests/playtest-bot.js demo`로 잰다.
3. 화면이 바뀌었으면 게임을 브라우저로 열어 바뀐 장면을 본다.
4. 계획대로 됐는지 하나씩 확인한다. 테스트를 지우거나 건너뛰어서 통과시키지 않는다.

## 결과
- `output/버전-test.md`: 테스트 결과, 로봇 측정값, 계획과 비교한 결과, 사람이 직접 봐야 하는 것(손맛, 소리)
