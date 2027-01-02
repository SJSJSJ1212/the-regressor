# 03 구현

## 입력
- `stages/01-plan/output/버전-plan.md`
- `stages/02-art-sound/output/버전-assets.md` (있을 때만)
- `docs/engine.md`에서 고칠 부분의 항목
- `docs/characters.md` (캐릭터를 더하거나 고칠 때만)
- 계획에 적힌 코드 파일

## 할 일
1. 계획에 있는 것만 만든다. 계획이 비었거나 코드와 맞지 않으면 01로 돌아간다.
2. 다른 게임에도 쓸 부품은 `engine/`, 회귀자 전용 내용은 `game/`에 넣는다.
3. 새로 생긴 동작의 테스트를 `tests/run.js`에 더한다.
4. 규칙이나 사용법이 바뀌었으면 `docs/`와 `README.md`도 고친다.

## 결과
- 코드는 `engine/`, `game/` 등 원래 폴더에 저장한다.
- `output/버전-changes.md`: 바꾼 파일과 내용, 추가한 것과 삭제한 것, 계획과 달라진 점
