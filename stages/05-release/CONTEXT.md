# 05 올리기

## 입력
- `stages/03-build/output/버전-changes.md`
- `stages/04-test/output/버전-test.md`: 통과하지 않았으면 올리지 않는다
- `CHANGELOG.md`의 맨 위 항목: 쓰는 형식

## 할 일
1. `CHANGELOG.md` 맨 위에 버전, 날짜, 추가, 변경, 수정, 삭제를 쉬운 한국어로 적는다.
2. 최신 main과 합치고, 합치면서 바뀐 것이 있으면 04를 다시 한다.
3. 공개하면 안 되는 내용이 없는지 본 뒤 GitHub에 올린다.
4. GitHub의 자동 테스트가 통과했는지 확인한다.

## 결과
- `output/버전-release.md`: 올린 버전과 날짜, 성주에게 알릴 내용(수정된 파일, 추가와 삭제, 구조), 성주가 확인할 것
