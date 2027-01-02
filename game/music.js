// 게임의 음악 목록. 성주가 직접 친 멜로디를 편곡했다. 만드는 코드는 tools/music/
// 곡을 바꾸거나 더하려면 여기에 적고, 스테이지는 stage.music에, 보스는 enemy-types.js의 music에 이름을 적는다
//   rise 보스의 남은 생명이 이 비율 이하가 되면 다음 편곡으로 넘어간다
const SOUNDTRACK = {
  // 메인 테마 "다시 걷는 비". 28마디, 40 BPM. 첫 음은 6초에 있다
  street: { layers: ['assets/music/main-theme.mp3'], length: 168, pad: 2, volume: 0.9, enter: 4.8 },
  // 마왕전 "3807". 24마디, 45 BPM. 둘째 편곡에는 스트링, 전자 드럼, 아르페지오, 베이스가 더해진다
  demonKing: { layers: ['assets/music/demon-king-1.mp3', 'assets/music/demon-king-2.mp3'], length: 128, pad: 2, volume: 0.8, blend: 8, rise: 0.5 }
};
const Soundtrack = {
  // 지금 장면에 흐를 곡: 보스의 곡 → 스테이지의 곡 → 첫 스테이지의 곡. stage.music이 null이면 조용하다
  choose(stage) {
    const boss = stage.locked && stage.boss.type.music;
    return boss || (stage.music === undefined ? 'street' : stage.music);
  },
  intensity(stage) {
    const rise = stage.locked && SOUNDTRACK[stage.boss.type.music]?.rise;
    return rise && stage.boss.anatomy.vitality <= rise ? 1 : 0;
  },
  // 매 프레임 부른다. preview(설정 화면)면 조용한 곳에서도 메인 테마를 들려준다
  follow(music, stage, preview) {
    music.play(this.choose(stage) ?? (preview ? 'street' : null));
    music.intensity(this.intensity(stage));
  }
};
