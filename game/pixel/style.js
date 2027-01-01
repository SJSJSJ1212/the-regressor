// 그림 스타일. 게임은 언제나 픽셀 아트다. 예전의 매끈한 그림은 비교용으로만 남아 있고, 주소에 ?style=classic을 붙여야 보인다
const ArtStyle = {
  pixel: true,
  load(search = '') { this.pixel = new URLSearchParams(search).get('style') !== 'classic'; },
  // 두 그리기 함수를 하나로 묶는다. 부를 때마다 지금 스타일에 맞는 쪽을 쓴다
  pick(classic, pixel) { return function (...args) { return (ArtStyle.pixel ? pixel : classic).apply(this, args); }; }
};
