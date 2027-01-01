# 메인 테마 만들기
`theme.py`가 악보와 악기, `mix.py`가 잔향과 믹싱입니다. Python에 numpy, scipy, soundfile, mido가, 시스템에 ffmpeg, fluidsynth, musescore-general-soundfont-small이 필요합니다.
피아노 음원은 npm의 `@audio-samples/piano-velocity3`, `piano-velocity5`를 받아 `SMP/p3`, `SMP/p5`에 풉니다.

마왕전은 `boss.py`입니다(`BOUT=결과폴더`, `phase1.wav`와 `phase2.wav`가 나옵니다).

`SMP=음원폴더 OUT=결과폴더 python mix.py` → `mix.wav`(전체), `music.wav`(음악만), `ambience.wav`(비와 바람만).
게임용 mp3는 `mix.wav`의 끝 2초를 앞에, 첫 2초를 뒤에 붙여 만듭니다.
