// ===== 배경 음악 =====
// 악보를 글자로 적어 두면 브라우저가 직접 연주함 (소리 파일 X, 돈 X).
// 한 칸 = 16분음표.  'C5' = 음 치기,  '~' = 앞 음 길게,  '.' = 쉼
// 드럼:  k = 쿵(킥),  s = 탁(스네어),  h = 칫(하이햇)
// '|' 는 마디 구분용 (무시됨). 각 줄(track)은 따로 반복됨.
(function () {
  const SONGS = {
    // 타이틀 · 스토리: 잔잔하고 웅장하게
    title: {
      bpm: 104,
      tracks: [
        { type: 'square', vol: 0.10, notes:
          'E5 ~ ~ ~ G5 ~ ~ ~ C6 ~ ~ ~ B5 ~ G5 ~ | A5 ~ ~ ~ ~ ~ E5 ~ A5 ~ ~ ~ G5 ~ ~ ~ |' +
          'F5 ~ ~ ~ A5 ~ ~ ~ C6 ~ ~ ~ D6 ~ C6 ~ | B5 ~ ~ ~ ~ ~ ~ ~ G5 ~ ~ ~ ~ ~ ~ ~ |' },
        { type: 'triangle', vol: 0.22, notes:
          'C3 ~ ~ ~ ~ ~ ~ ~ G2 ~ ~ ~ ~ ~ ~ ~ | A2 ~ ~ ~ ~ ~ ~ ~ E2 ~ ~ ~ ~ ~ ~ ~ |' +
          'F2 ~ ~ ~ ~ ~ ~ ~ C3 ~ ~ ~ ~ ~ ~ ~ | G2 ~ ~ ~ ~ ~ ~ ~ G2 ~ ~ ~ D3 ~ ~ ~ |' },
        { drum: true, vol: 0.12, notes: 'k . . . h . . . s . . . h . . h |' },
      ],
    },

    // 스테이지: 신나게 (A 마이너)
    stage: {
      bpm: 150,
      tracks: [
        { type: 'square', vol: 0.09, notes:
          'A4 ~ ~ . C5 ~ E5 ~ A5 ~ ~ ~ G5 ~ E5 ~ | F5 ~ ~ ~ E5 ~ D5 ~ C5 ~ ~ ~ D5 ~ E5 ~ |' +
          'A4 ~ ~ . C5 ~ E5 ~ A5 ~ ~ ~ B5 ~ C6 ~ | B5 ~ G5 ~ E5 ~ ~ ~ D5 ~ ~ ~ E5 ~ ~ ~ |' +
          'C5 ~ F5 ~ A5 ~ ~ ~ G5 ~ F5 ~ E5 ~ ~ ~ | D5 ~ G5 ~ B5 ~ ~ ~ A5 ~ G5 ~ F5 ~ ~ ~ |' +
          'E5 ~ A5 ~ C6 ~ ~ ~ B5 ~ A5 ~ G5 ~ E5 ~ | G#5 ~ ~ ~ B5 ~ ~ ~ E6 ~ ~ ~ ~ ~ . . |' },
        { type: 'triangle', vol: 0.24, notes:
          'A2 . A3 . A2 . A3 . A2 . A3 . A2 . A3 . | F2 . F3 . F2 . F3 . F2 . F3 . F2 . F3 . |' +
          'A2 . A3 . A2 . A3 . A2 . A3 . A2 . A3 . | G2 . G3 . G2 . G3 . E2 . E3 . E2 . E3 . |' +
          'F2 . F3 . F2 . F3 . F2 . F3 . F2 . F3 . | G2 . G3 . G2 . G3 . G2 . G3 . G2 . G3 . |' +
          'A2 . A3 . A2 . A3 . A2 . A3 . A2 . A3 . | E2 . E3 . E2 . E3 . E2 . E3 . E2 . E3 . |' },
        { drum: true, vol: 0.12, notes: 'k . h . s . h . k . k h s . h . |' },
      ],
    },

    // 보스: 긴장되게 (D 마이너, 빠르게)
    boss: {
      bpm: 168,
      tracks: [
        { type: 'square', vol: 0.09, notes:
          'D5 ~ . D5 F5 ~ . D5 A5 ~ G#5 ~ G5 ~ F5 ~ | E5 ~ . E5 G5 ~ . E5 A#5 ~ A5 ~ G5 ~ E5 ~ |' +
          'D5 ~ . D5 F5 ~ . D5 A5 ~ G#5 ~ G5 ~ A5 ~ | D6 ~ ~ ~ C6 ~ ~ ~ A#5 ~ ~ ~ A5 ~ ~ ~ |' },
        { type: 'sawtooth', vol: 0.07, notes:
          'D2 D2 D3 D2 D2 D2 D3 D2 D2 D2 D3 D2 D2 D2 D3 D2 | E2 E2 E3 E2 E2 E2 E3 E2 E2 E2 E3 E2 E2 E2 E3 E2 |' +
          'D2 D2 D3 D2 D2 D2 D3 D2 D2 D2 D3 D2 D2 D2 D3 D2 | A#1 A#1 A#2 A#1 A#1 A#1 A#2 A#1 A1 A1 A2 A1 A1 A1 A2 A1 |' },
        { drum: true, vol: 0.13, notes: 'k h k h s h k h k h k h s h s s |' },
      ],
    },
  };

  // 'A#4' → 주파수
  function freq(n) {
    const m = /^([A-G])(#?)(\d)$/.exec(n);
    if (!m) return 0;
    const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0);
    return 440 * Math.pow(2, ((+m[3] + 1) * 12 + base - 69) / 12);
  }

  for (const s of Object.values(SONGS)) {
    for (const tr of s.tracks) tr.tokens = tr.notes.split(/\s+/).filter((t) => t && t !== '|');
  }

  let song = null, name = null, step = 0, nextTime = 0, paused = false;

  function tick() {
    const A = G.audio;
    if (!song || paused || !A.ready) { if (A.ctx) nextTime = A.ctx.currentTime + 0.05; return; }
    const now = A.ctx.currentTime, sp = 60 / song.bpm / 4;
    if (nextTime < now) nextTime = now + 0.05;
    while (nextTime < now + 0.15) {             // 0.15초 앞까지 미리 예약
      for (const tr of song.tracks) {
        const T = tr.tokens, tok = T[step % T.length];
        if (tok === '.' || tok === '~') continue;
        if (tr.drum) { A.drum(tok, nextTime, tr.vol); continue; }
        let len = 1;
        while (len < 32 && T[(step + len) % T.length] === '~') len++;
        A.tone(freq(tok), len * sp * 0.92, tr.type, tr.vol, nextTime);
      }
      step++;
      nextTime += sp;
    }
  }
  setInterval(tick, 25);

  G.music = {
    // 같은 곡이면 그대로 계속, null 이면 멈춤
    play(n) {
      if (n === name) return;
      name = n;
      song = n ? SONGS[n] : null;
      step = 0;
    },
    pause(p) { paused = p; },
    get current() { return name; },
  };
})();
