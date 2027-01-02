# 가져다 쓴 것

## pixelfx
- 주소: https://github.com/patch-gg/pixelfx
- 커밋: `5294518ce7c72e48b6100a744596e0acf57f2826` (0.3.1)
- 라이선스: MIT (아래 전문)
- 쓴 이펙트: `impacts/hit-spark`(1~3타), `impacts/crit-hit`(4타), `impacts/parry`(패링)와 `impacts/_lib.js`의 `spikes`, `star`, `brokenRing`
- 바꾼 점: 파일을 통째로 넣지 않고 모양을 만드는 방법만 `engine/pixelfx.js`에 붓(`Brush`)으로 옮겼다. 점 대신 다각형과 선으로 그리고, 색은 게임의 색을 쓰고, 재생 시간을 줄였다. 고리는 섬광 0.06초 뒤에 처음부터 조각난 채 나오고, 패링의 별은 축의 네 갈래만 그리고, 치명타의 별은 베는 방향으로 더 길다. 번지는 빛, 가로세로 긴 빛줄기, 입자는 옮기지 않았다.
- 글꼴(Patch Pixel)은 MIT가 아니므로 쓰지 않았다.

```
MIT License

Copyright (c) 2026 Patch
Copyright (c) 2026 Hugo Duprez

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
