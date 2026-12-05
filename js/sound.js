// ===== 효과음 =====
// 소리 파일 없이 브라우저가 직접 소리를 만들어 냄 (Web Audio). 돈 · 설치 필요 없음.
// 나중에 진짜 소리 파일로 바꾸고 싶으면 SFX 안의 함수만 바꾸면 됨.
// 배경 음악은 music.js (여기서 만든 G.audio 를 같이 씀).
(function () {
  let ctx = null, master = null, musicOut = null, muted = false, noiseBuf = null;
  const last = {};

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
      musicOut = ctx.createGain();       // 배경 음악 볼륨 (효과음보다 작게)
      musicOut.gain.value = 0.35;
      musicOut.connect(master);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function getNoise() {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }

  // 삐- 소리 (freq → freq2 로 변함). out: 어디로 보낼지 (기본 = 효과음)
  function tone(freq, freq2, dur, type = 'square', vol = 0.1, delay = 0, out = master, at = null) {
    const t = at ?? ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (freq2) o.frequency.exponentialRampToValueAtTime(freq2, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + dur + 0.02);
  }

  // 치익- 소리 (폭발 · 드럼)
  function noise(dur, vol = 0.3, cutoff = 1200, delay = 0, out = master, at = null, endCut = 60) {
    const t = at ?? ctx.currentTime + delay;
    const s = ctx.createBufferSource(); s.buffer = getNoise();
    const f = ctx.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.setValueAtTime(cutoff, t);
    f.frequency.exponentialRampToValueAtTime(endCut, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out);
    s.start(t); s.stop(t + dur + 0.02);
  }

  const SFX = {
    shot:    () => tone(900, 500, 0.05, 'square', 0.02),
    missile: () => tone(500, 900, 0.08, 'sawtooth', 0.02),
    hit:     () => tone(300, 200, 0.03, 'square', 0.015),
    boom:    () => noise(0.25, 0.25, 1500),
    bigboom: () => { noise(0.9, 0.5, 2500); tone(120, 40, 0.8, 'sine', 0.3); },
    item:    () => tone(1200, 1800, 0.08, 'square', 0.06),
    power:   () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0, 0.08, 'square', 0.06, i * 0.06)),
    charge:  () => { tone(880, 0, 0.06, 'square', 0.05); tone(1320, 0, 0.1, 'square', 0.05, 0.06); },
    laser:   () => { tone(200, 1200, 0.25, 'sawtooth', 0.12); noise(0.8, 0.15, 4000); },
    spread:  () => { tone(400, 1600, 0.15, 'square', 0.1); noise(0.3, 0.2, 3000); },
    bigshot: () => { tone(150, 600, 0.3, 'sawtooth', 0.12); },
    bomb:    () => { noise(1.2, 0.6, 3000); tone(200, 30, 1.0, 'sawtooth', 0.2); },
    combo:   () => { noise(1.8, 0.7, 4000); tone(100, 25, 1.6, 'sawtooth', 0.25); [523, 784, 1047].forEach((f, i) => tone(f, 0, 0.3, 'square', 0.08, i * 0.08)); },
    hurt:    () => { tone(300, 120, 0.15, 'square', 0.1); noise(0.15, 0.2, 2500); },
    heal:    () => [660, 880, 1100].forEach((f, i) => tone(f, 0, 0.08, 'triangle', 0.1, i * 0.05)),
    click:   () => tone(1000, 1400, 0.04, 'square', 0.04),
    die:     () => { noise(0.6, 0.4, 2000); tone(600, 80, 0.6, 'square', 0.12); },
    extend:  () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0, 0.12, 'square', 0.08, i * 0.1)),
    give:    () => [659, 880, 1319].forEach((f, i) => tone(f, 0, 0.12, 'triangle', 0.12, i * 0.08)),
    warning: () => { for (let i = 0; i < 6; i++) tone(i % 2 ? 440 : 660, 0, 0.25, 'sawtooth', 0.08, i * 0.28); },
    clear:   () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0, 0.15, 'square', 0.07, i * 0.13)),
    over:    () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0, 0.3, 'triangle', 0.12, i * 0.3)),
    select:  () => tone(600, 900, 0.06, 'square', 0.05),
    pause:   () => tone(700, 0, 0.06, 'square', 0.05),
    type:    () => tone(1000, 0, 0.02, 'square', 0.02),
  };

  // 같은 소리가 너무 자주 겹치지 않게 (프레임 간격)
  const GAP = { shot: 4, missile: 6, hit: 3, boom: 3, item: 2, type: 3 };

  G.sfx = {
    unlock,
    play(name) {
      if (muted || !ctx || ctx.state !== 'running') return;
      const now = G.frameCount || 0, gap = GAP[name] || 0;
      if (gap && last[name] !== undefined && now - last[name] < gap) return;
      last[name] = now;
      try { SFX[name](); } catch (e) { /* 소리 실패해도 게임은 계속 */ }
    },
    toggle() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;    // 음악까지 같이 꺼짐
      return muted;
    },
    get muted() { return muted; },
  };

  // 배경 음악(music.js)이 쓰는 것
  G.audio = {
    get ctx() { return ctx; },
    get ready() { return !!ctx && ctx.state === 'running'; },
    tone: (f, dur, type, vol, at) => tone(f, 0, dur, type, vol, 0, musicOut, at),
    drum(kind, at, vol) {
      if (kind === 'k') tone(150, 40, 0.12, 'sine', vol * 2.2, 0, musicOut, at);
      else if (kind === 's') noise(0.12, vol * 1.3, 5000, 0, musicOut, at, 800);
      else if (kind === 'h') noise(0.03, vol * 0.6, 9000, 0, musicOut, at, 6000);
    },
  };
})();
