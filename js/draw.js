// ===== 그림 그리기 (픽셀 아트) =====
// 그림 데이터는 sprites.js, 여기서는 "어디에 · 어떻게" 그릴지만 정함.
// (게임 규칙 · 판정은 다른 파일에 있어서 여기를 바꿔도 게임 진행은 그대로)
G.draw = {};

(function () {
  const D = G.draw;
  const SP = G.SPR;
  const SC = 2;                         // 점 1개 = 화면 2픽셀
  const TAU = Math.PI * 2;
  const snap = (v) => Math.round(v / SC) * SC;

  // 그림 하나 그리기 (가운데 기준, 점이 번지지 않게)
  function spr(ctx, img, x, y, scale = SC, rot = 0) {
    if (!img) return;
    const w = img.width * scale, h = img.height * scale;
    ctx.imageSmoothingEnabled = false;
    if (rot) {
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.rotate(rot);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    } else {
      ctx.drawImage(img, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
    }
  }
  D.spr = spr;

  // 빛나는 효과: 밝게 더하기(lighter)로 겹쳐 그림
  function glow(ctx, x, y, r, color, alpha = 1) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.drawImage(SP.glow(color), x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  D.glow = glow;

  // 점으로 된 동그라미 테두리
  function pxRing(ctx, x, y, r, color, size = 4) {
    ctx.fillStyle = color;
    const n = Math.max(12, Math.floor(r * 0.7));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      ctx.fillRect(snap(x + Math.cos(a) * r) - size / 2, snap(y + Math.sin(a) * r) - size / 2, size, size);
    }
  }

  // ----- 배경 -----
  const cloudSpots = Array.from({ length: 6 }, (_, i) => ({ x: (i * 97) % 440 + 20, y: i * 160, k: i % 3, sp: 2 + (i % 3) * 0.6 }));
  const stars = Array.from({ length: 70 }, () => ({ x: Math.random() * 480, y: Math.random() * 720, sp: G.U.rand(0.3, 1.5) }));

  D.bg = (ctx, game, stage) => {
    const { W, H, SCROLL_GROUND } = G.CFG;
    const scroll = game ? game.scroll : performance.now() / 16;
    ctx.imageSmoothingEnabled = false;
    if (!stage) {                                          // 타이틀 · 홈: 네온 미래 (2026)
      const gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#05010f'); gr.addColorStop(0.55, '#1a0638'); gr.addColorStop(1, '#2a0a4a');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      for (const s of stars) {
        if (s.y > H * 0.6) continue;
        ctx.fillStyle = (Math.floor(scroll / 20 + s.x) % 7) ? '#ffffff66' : '#fff';
        ctx.fillRect(snap(s.x), snap(s.y), 2, 2);
      }
      const hz = Math.round(H * 0.62);                      // 지평선
      // 네온 해 (줄무늬)
      const sun = ctx.createLinearGradient(0, hz - 170, 0, hz);
      sun.addColorStop(0, '#ffe066'); sun.addColorStop(0.5, '#ff5fa2'); sun.addColorStop(1, '#b000ff');
      ctx.save();
      ctx.beginPath(); ctx.arc(W / 2, hz, 130, Math.PI, 0); ctx.closePath(); ctx.clip();
      ctx.fillStyle = sun; ctx.fillRect(0, hz - 140, W, 140);
      ctx.fillStyle = '#1a0638';
      for (let i = 0; i < 7; i++) { const yy = hz - 10 - i * 14; ctx.fillRect(0, yy, W, 2 + (6 - i) * 0.8); }
      ctx.restore();
      glow(ctx, W / 2, hz - 40, 220, '#ff2bd6', 0.35);
      // 바닥 격자 (앞으로 움직임)
      ctx.fillStyle = '#0a0118'; ctx.fillRect(0, hz, W, H - hz);
      ctx.strokeStyle = 'rgba(255,43,214,0.75)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, hz); ctx.lineTo(W, hz); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,240,255,0.45)';
      for (let i = -12; i <= 12; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 14, hz); ctx.lineTo(W / 2 + i * 110, H); ctx.stroke(); }
      const ph = (scroll * 0.02) % 1;
      for (let i = 0; i < 12; i++) {
        const t = (i + ph) / 12, yy = hz + (H - hz) * t * t;
        ctx.globalAlpha = 0.2 + t * 0.6; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      return;
    }
    const tile = SP.get(stage.bg || 'sea');
    const T = tile.height * SC, off = (scroll * SCROLL_GROUND) % T;
    for (let y = off - T; y < H; y += T) ctx.drawImage(tile, 0, Math.round(y), tile.width * SC, T);
    // 항구 도시 보스 앞: 바다가 서서히 나타남 (전함은 바다 위에)
    if (stage.toSea && game && game.toSea) {
      ctx.globalAlpha = Math.min(1, game.seaT / 150);
      const sea = SP.get('sea');
      for (let y = off - T; y < H; y += T) ctx.drawImage(sea, 0, Math.round(y), sea.width * SC, T);
      ctx.globalAlpha = 1;
    }
    if (stage.bg === 'space') {                           // 우주: 빠르게 지나가는 별
      ctx.fillStyle = '#ffffff';
      for (const s of stars) ctx.fillRect(snap(s.x), snap((s.y + scroll * s.sp * 4) % H), 2, 2 + Math.round(s.sp * 3));
    }
    if (stage.bg === 'night') {                           // 한밤 도시: 어둡게 + 네온 빛
      ctx.fillStyle = 'rgba(10,0,30,0.25)'; ctx.fillRect(0, 0, W, H);
    }
    if (stage.bg === 'volcano') {                         // 화산: 아래에서 올라오는 붉은 빛
      const gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, 'rgba(0,0,0,0.15)'); gr.addColorStop(1, 'rgba(255,80,0,0.18)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    }
    if (stage.bg === 'storm') {                           // 번개: 가끔 화면이 번쩍
      const k = scroll % 260;
      if (k < 4 || (k > 9 && k < 12)) { ctx.fillStyle = 'rgba(220,235,255,0.35)'; ctx.fillRect(0, 0, W, H); }
    }
    if (stage.bg === 'moon') {                            // 달: 위쪽은 우주 (검은 하늘 + 별)
      ctx.fillStyle = '#ffffff';
      for (const s of stars) ctx.fillRect(snap(s.x), snap((s.y + scroll * s.sp * 0.5) % H), 2, 2);
    }
    // 저녁 노을 (스테이지 2)
    if (stage.bg === 'city') {
      const gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, 'rgba(60,20,80,0.35)'); gr.addColorStop(1, 'rgba(255,120,60,0.18)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    }
  };

  // 구름 (땅 적보다 위, 비행기보다 아래)
  D.clouds = (ctx, game) => {
    const { H } = G.CFG;
    const st = G.STAGES[game.stage];
    if (st && (st.bg === 'space' || st.bg === 'moon' || st.bg === 'night')) return;   // 우주 · 달 · 밤 도시엔 구름 없음
    ctx.globalAlpha = 0.55;
    for (const c of cloudSpots) {
      const y = ((c.y + game.scroll * c.sp) % (H + 200)) - 100;
      spr(ctx, SP.get('clouds')[c.k], c.x, y, 3);
    }
    ctx.globalAlpha = 1;
  };

  // ----- 비행기 (플레이어 · 선택 · 상점) -----
  // n = 2 면 2P 색 그림
  D.plane = (ctx, x, y, planeOrColor, tilt = 0, scale = 1, n = 1) => {
    const id = typeof planeOrColor === 'object' ? planeOrColor.id : (G.PLANES.find((p) => p.color === planeOrColor) || G.PLANES[0]).id;
    const img = (n === 2 && SP.get('plane_' + id + '_2')) || SP.get('plane_' + id)
      || (n === 2 ? SP.get('plane_t1_2') : SP.get('plane_t1'));   // 그림 없는 새 비행기는 일단 T-1 그림
    const s = SC * scale;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(1 - Math.abs(tilt) * 0.15, 1);              // 옆으로 가면 살짝 기울어 보임
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, -img.width * s / 2, -img.height * s / 2, img.width * s, img.height * s);
    ctx.restore();
  };

  // 엔진 불꽃 (깜빡깜빡)
  function flame(ctx, x, y, frame, big = 1) {
    const f = (frame >> 1) % 3;
    ctx.fillStyle = '#ffeb3b'; ctx.fillRect(snap(x) - 2, snap(y), 4, 4 + f * 2 * big);
    ctx.fillStyle = '#ff6d00'; ctx.fillRect(snap(x) - 2, snap(y) + 4 + f * 2 * big, 4, 2 * big);
  }

  D.player = (ctx, p, frame) => {
    if (!p.alive) return;
    if (!(p.inv > 0 && (frame >> 2) % 2)) {               // 무적일 때 깜빡임
      flame(ctx, p.x, p.y + 15, frame);
      D.plane(ctx, p.x, p.y, p.plane, p.tilt, 1, p.n);
      ctx.fillStyle = '#fff';                               // 맞는 범위 (흰 점)
      ctx.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 2, 4, 4);
      ctx.fillStyle = '#ff1744';
      ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 2, 2);
    }
    ctx.fillStyle = p.color;
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(p.n + 'P', p.x, p.y + 30);
    // 차지 게이지
    if (p.charge > 10) {
      const full = p.charge >= p.chargeTime;
      const x0 = snap(p.x - 16), y0 = snap(p.y + 34);
      ctx.fillStyle = '#141423'; ctx.fillRect(x0 - 2, y0 - 2, 36, 8);
      ctx.fillStyle = full ? ((frame >> 2) % 2 ? '#fff' : '#ffeb3b') : '#4fc3f7';
      ctx.fillRect(x0, y0, snap(32 * Math.min(1, p.charge / p.chargeTime)), 4);
      if (full) {                                           // 가득: 비행기 앞에 빛이 모임
        const r = 4 + ((frame >> 2) % 3) * 2;
        ctx.fillStyle = '#fff59d'; ctx.fillRect(snap(p.x) - r / 2, snap(p.y - 26) - r / 2, r, r);
        ctx.fillStyle = '#fff'; ctx.fillRect(snap(p.x) - 1, snap(p.y - 26) - 1, 2, 2);
      }
    }
  };

  // 복사 전투기 (T-3): 주인이랑 똑같은 그림, 살짝 투명 + 빛
  D.clone = (ctx, c, frame) => {
    const p = c.owner, end = c.life < 40 && (frame >> 2) % 2;   // 사라지기 전 깜빡
    ctx.globalAlpha = end ? 0.35 : 0.8;
    glow(ctx, c.x, c.y, 26, p.color, 0.5);
    flame(ctx, c.x, c.y + 15, frame);
    D.plane(ctx, c.x, c.y, p.plane, c.tilt, 1, p.n);
    ctx.globalAlpha = 1;
  };

  // ----- 내 총알 -----
  D.pBullet = (ctx, b, frame) => {
    if (b.kind === 'chunk') {                             // T-2: 덩어리 레이저 (굵고 짧은 빛 덩어리)
      const w = b.w, h = b.h;
      glow(ctx, b.x, b.y, Math.max(w, h) * 0.9, b.color, b.big2 ? 0.9 : 0.6);
      ctx.save(); ctx.translate(Math.round(b.x), Math.round(b.y)); if (b.a) ctx.rotate(b.a);
      ctx.fillStyle = '#141423'; ctx.fillRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4);
      ctx.fillStyle = b.color; ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = '#fff'; ctx.fillRect(-w / 4, -h / 2 + 2, w / 2, h - 6);
      ctx.restore();
      return;
    }
    if (b.kind === 'homing') {
      if (b.fire) { spr(ctx, SP.get('fireball'), b.x, b.y, 2 + ((frame >> 2) % 2) * 0.3); return; }
      if (b.ai) {                                          // T-AI 소총: 빛나는 추적탄
        glow(ctx, b.x, b.y, 16, b.color, 0.6);
        ctx.fillStyle = '#141423'; ctx.fillRect(snap(b.x) - 6, snap(b.y) - 6, 12, 12);
        ctx.fillStyle = b.color; ctx.fillRect(snap(b.x) - 4, snap(b.y) - 4, 8, 8);
        ctx.fillStyle = '#fff'; ctx.fillRect(snap(b.x) - 2, snap(b.y) - 2, 4, 4);
        ctx.fillStyle = b.color; ctx.fillRect(snap(b.x - b.vx) - 2, snap(b.y - b.vy) - 2, 4, 4); ctx.fillRect(snap(b.x - b.vx * 2) - 1, snap(b.y - b.vy * 2) - 1, 2, 2);
        return;
      }
      spr(ctx, SP.get('homing'), b.x, b.y, 2, b.a);
      return;
    }
    if (b.kind === 'bigmissile') {
      spr(ctx, SP.get('bigmissile'), b.x, b.y, 2);
      flame(ctx, b.x, b.y + 15, frame, 2);
      return;
    }
    if (b.kind === 'cannon') {                            // 타이탄 캐논: 큰 포탄
      glow(ctx, b.x, b.y, 40, '#ffcc80', 0.8);
      ctx.fillStyle = '#141423'; ctx.fillRect(snap(b.x) - 12, snap(b.y) - 16, 24, 32);
      ctx.fillStyle = '#b0bec5'; ctx.fillRect(snap(b.x) - 10, snap(b.y) - 10, 20, 24);
      ctx.fillStyle = '#eceff1'; ctx.fillRect(snap(b.x) - 8, snap(b.y) - 14, 16, 6); ctx.fillRect(snap(b.x) - 6, snap(b.y) - 16, 12, 2);
      flame(ctx, b.x, b.y + 16, frame, 2);
      return;
    }
    if (b.kind === 'blade') {                             // 섀도 블레이드: 초승달 칼날
      glow(ctx, b.x, b.y, 30, '#b388ff', 0.9);
      ctx.save(); ctx.translate(Math.round(b.x), Math.round(b.y)); ctx.rotate(b.a);
      for (let i = -7; i <= 7; i++) {
        const y = Math.round((i * i) * 0.18) - 4;
        ctx.fillStyle = Math.abs(i) > 5 ? '#7e57c2' : '#ede7f6';
        ctx.fillRect(i * 2 - 1, y, 2, 4);
      }
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.translate(Math.round(b.x), Math.round(b.y));
    if (b.a) ctx.rotate(b.a);
    const w = snap(b.w) || 2, h = snap(b.h);
    if (b.big || b.pierce) { ctx.restore(); glow(ctx, b.x, b.y, 16, b.color, 0.7); ctx.save(); ctx.translate(Math.round(b.x), Math.round(b.y)); if (b.a) ctx.rotate(b.a); }
    ctx.fillStyle = b.big ? '#4fc3f7' : b.color;
    ctx.fillRect(-w / 2 - 2, -h / 2, w + 4, h);
    ctx.fillStyle = '#fff';
    ctx.fillRect(-w / 2, -h / 2, w, h - 4);
    ctx.restore();
  };

  // 하이퍼 레이저 (점 느낌 줄무늬)
  D.beam = (ctx, bm, frame) => {
    const k = bm.t / bm.life, w = snap(bm.w * (k < 0.1 ? k * 10 : k > 0.85 ? (1 - k) / 0.15 : 1));
    const x = snap(bm.x);
    glow(ctx, x, bm.y - 10, 40, bm.prism ? '#ffffff' : '#69f0ae', 0.9);
    ctx.fillStyle = bm.prism ? `hsl(${(frame * 8 + bm.dx * 3) % 360},100%,35%)` : '#1b5e20'; ctx.fillRect(x - w / 2 - 4, 0, w + 8, bm.y);
    ctx.fillStyle = bm.prism ? `hsl(${(frame * 8 + bm.dx * 3) % 360},100%,65%)` : '#66bb6a'; ctx.fillRect(x - w / 2, 0, w, bm.y);
    ctx.fillStyle = (frame >> 1) % 2 ? '#ffffff' : '#c8e6c9';
    ctx.fillRect(x - w / 4, 0, w / 2, bm.y);
    ctx.fillStyle = '#e8f5e9';
    for (let y = (frame * 12) % 24; y < bm.y; y += 24) ctx.fillRect(x - w / 2, y, w, 4);
  };

  D.eBullet = (ctx, b) => spr(ctx, SP.get('eBullet'), b.x, b.y, (b.r * 2 + 2) / 5);
  D.eBulletGlow = (ctx, list) => {                          // 적 총알 뒤에 분홍 빛 (잘 보이게)
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.55;
    const img = SP.glow('#ff4081');
    for (const b of list) ctx.drawImage(img, b.x - 14, b.y - 14, 28, 28);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };

  // ----- 적 -----
  D.enemy = (ctx, e, frame) => {
    const w = e.flash ? '_w' : '';
    if (e.type === 'tank') {
      spr(ctx, SP.get('tank' + w), e.x, e.y);
      ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y)); ctx.rotate(e.ang - Math.PI / 2);
      ctx.fillStyle = '#141423'; ctx.fillRect(-3, 0, 6, 20); ctx.fillStyle = '#55602a'; ctx.fillRect(-1, 2, 2, 16);
      ctx.restore();
      spr(ctx, SP.get('tankTop' + w), e.x, e.y);
    } else if (e.type === 'turret') {
      spr(ctx, SP.get('turret' + w), e.x, e.y);
      ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y)); ctx.rotate(e.ang - Math.PI / 2);
      for (const sx of [-6, 0, 6]) { ctx.fillStyle = '#141423'; ctx.fillRect(sx - 3, 4, 6, 20); ctx.fillStyle = '#3e2723'; ctx.fillRect(sx - 1, 6, 2, 16); }
      ctx.restore();
      ctx.fillStyle = e.flash ? '#fff' : '#a1887f'; ctx.fillRect(snap(e.x) - 6, snap(e.y) - 6, 12, 12);
    } else if (e.type === 'heli') {
      spr(ctx, SP.get('heli' + w), e.x, e.y);
      ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y + 4)); ctx.rotate(frame * 0.5);   // 프로펠러
      ctx.fillStyle = 'rgba(20,20,35,0.75)'; ctx.fillRect(-22, -2, 44, 4); ctx.fillRect(-2, -22, 4, 44);
      ctx.restore();
    } else if (e.type === 'drone') {
      glow(ctx, e.x, e.y, 18, '#ff1744', 0.5 + 0.3 * Math.sin(frame * 0.3));
      spr(ctx, SP.get('drone' + w), e.x, e.y);
    } else {
      if (e.type !== 'big') flame(ctx, e.x, e.y - e.r - 6, frame);
      spr(ctx, SP.get(e.type + w), e.x, e.y);
    }
    if ((e.type === 'big' || e.type === 'turret') && e.hp < e.maxHp) {   // 체력 줄
      const x0 = snap(e.x - 30), y0 = snap(e.y - e.r - 12);
      ctx.fillStyle = '#141423'; ctx.fillRect(x0 - 2, y0 - 2, 64, 8);
      ctx.fillStyle = '#ff5252'; ctx.fillRect(x0, y0, snap(60 * Math.max(0, e.hp / e.maxHp)), 4);
    }
  };

  // ----- 보스 -----
  D.boss = (ctx, b) => {
    const angry = b.phase >= 3 || (b.phase === 2 && b.pt > 50);   // 변신 중간부터 화난 모습
    const art = G.SPR.boss(b.def, angry);
    let x = b.x, y = b.y;
    if (b.phase === 2 || b.phase === 4) { x += G.U.rand(-3, 3); y += G.U.rand(-3, 3); }   // 덜덜
    const s = SC * (b.rx / b.def.rx);
    if (b.def.shape === 'core' || b.def.shape === 'blackcore') {   // 코어: 빛 + 도는 구슬
      const black = b.def.shape === 'blackcore';
      glow(ctx, x, y, b.rx * 1.8, angry ? '#ff1744' : black ? '#7c4dff' : '#00e5ff', 0.5);
      for (let i = 0; i < 8; i++) {
        const a = b.t * 0.03 + i * Math.PI / 4, R = b.rx + 18;
        ctx.fillStyle = '#141423'; ctx.fillRect(snap(x + Math.cos(a) * R) - 6, snap(y + Math.sin(a) * R) - 6, 12, 12);
        ctx.fillStyle = angry ? '#ff5252' : black ? '#b388ff' : '#80deea'; ctx.fillRect(snap(x + Math.cos(a) * R) - 4, snap(y + Math.sin(a) * R) - 4, 8, 8);
      }
    }
    if (b.def.shape === 'storm') glow(ctx, x, y, b.rx * 1.4, angry ? '#ffea00' : '#80d8ff', 0.25 + 0.15 * Math.sin(b.t * 0.3));   // 번개 빛
    if (b.cloak) ctx.globalAlpha = 0.18 + 0.08 * Math.sin(b.t * 0.5);   // 스텔스: 투명해짐
    spr(ctx, art.img, x, y, s);
    ctx.globalAlpha = 1;
    if (b.flash && b.t % 8 < 2) {                          // 맞으면 살짝 하얗게 번쩍 (계속 하얗지 않게)
      ctx.globalAlpha = 0.45; spr(ctx, art.white, x, y, s); ctx.globalAlpha = 1;
    }
  };

  // ----- 아이템 -----
  D.item = (ctx, it) => {
    if (it.kind === 'M') {
      const frames = SP.get(G.medalShiny(it) ? 'medalShiny' : 'medal');
      spr(ctx, frames[Math.floor(it.t / 6) % 4], it.x, it.y);
      return;
    }
    glow(ctx, it.x, it.y, 22, it.kind === 'P' ? '#ff5252' : it.kind === 'H' ? '#ff80ab' : '#69f0ae', 0.6);
    spr(ctx, SP.get('item' + it.kind), it.x, it.y + Math.sin(it.t * 0.15) * 2);
  };

  D.parts = (ctx, parts) => {
    for (const p of parts) {
      const a = p.life / p.max;
      if (p.kind === 'spark') {
        const s = p.s || 4;
        ctx.globalAlpha = a > 0.5 ? 1 : a * 2;
        ctx.fillStyle = p.color;
        ctx.fillRect(snap(p.x) - s / 2, snap(p.y) - s / 2, s, s);
      } else if (p.kind === 'ring') {
        ctx.globalAlpha = a;
        pxRing(ctx, p.x, p.y, p.r, p.color);
      } else if (p.kind === 'guns') {                      // T-대형 총: 비행기 앞에 총 7개
        const o = p.owner, x0 = o ? o.x : p.x, y0 = o ? o.y : p.y;
        for (let i = 0; i < 7; i++) {
          const x = Math.round(x0 + (i - 3) * 22), y = Math.round(y0 - 16 + Math.abs(i - 3) * 6);
          ctx.fillStyle = '#141423'; ctx.fillRect(x - 5, y - 18, 10, 22);
          ctx.fillStyle = p.color; ctx.fillRect(x - 3, y - 6, 6, 9);
          ctx.fillStyle = '#e0e0e0'; ctx.fillRect(x - 2, y - 16, 4, 10);
          if (p.life % 8 > 4) { ctx.fillStyle = '#fff59d'; ctx.fillRect(x - 3, y - 24, 6, 6); }
        }
      } else if (p.kind === 'flash') {
        ctx.globalAlpha = 1;
        glow(ctx, p.x, p.y, p.R * 2.2 * a + 10, '#ffb74d', a);
        const r = snap(p.R * a);
        ctx.fillStyle = a > 0.6 ? '#fff' : '#ffeb3b';
        ctx.fillRect(snap(p.x) - r, snap(p.y) - r / 2, r * 2, r);
        ctx.fillRect(snap(p.x) - r / 2, snap(p.y) - r, r, r * 2);
      } else if (p.kind === 'text') {
        ctx.globalAlpha = a;
        ctx.font = `bold ${p.size || 14}px "Malgun Gothic", sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3; ctx.strokeStyle = '#141423';
        ctx.strokeText(p.str, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.str, p.x, p.y);
      }
    }
    ctx.globalAlpha = 1;
  };

  // ----- 비장의 무기 (폭탄) 애니메이션 — 비행기마다 다름 -----
  D.BOMB = {
    // 분신술: 분신은 D.clone 이 그림. 여기선 시작할 때 번쩍 + 내 색 살짝
    clones(ctx, b, k) {
      const { W, H } = G.CFG, c = b.color || '#b388ff';
      if (k < 20) { glow(ctx, b.x, b.y, 40 + k * 12, c, 0.8 - k / 25); }
      ctx.fillStyle = c; ctx.globalAlpha = 0.06; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    },
    // T-대형 자동 총: 화면 아래 총 8개 + 번쩍이는 총구
    autoGuns(ctx, b, k) {
      const { W, H } = G.CFG, c = b.color || '#b388ff';
      const up = Math.min(1, k / 12) * Math.min(1, b.time / 12);
      for (let i = 0; i < 8; i++) {
        const x = 30 + i * 60, y = Math.round(H - 30 + (1 - up) * 50);
        ctx.fillStyle = '#141423'; ctx.fillRect(x - 10, y - 4, 20, 22); ctx.fillRect(x - 4, y - 20, 8, 18);
        ctx.fillStyle = c; ctx.fillRect(x - 8, y - 2, 16, 18);
        ctx.fillStyle = '#e0e0e0'; ctx.fillRect(x - 2, y - 18, 4, 16);
        if (k % 3 === 0) { glow(ctx, x, y - 22, 20, '#ffffff', 0.9); ctx.fillStyle = '#fff59d'; ctx.fillRect(x - 4, y - 28, 8, 8); }
      }
      ctx.fillStyle = c; ctx.globalAlpha = 0.08; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    },
    // T-AI 드론: 작은 드론들이 적에게 날아가 레이저로 처치
    aiDrones(ctx, b, k) {
      const c = b.color || '#b388ff';
      if (!b.drones) return;
      for (const d of b.drones) {
        if (d.zap && d.t) {                                  // 공격 레이저
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.t.x, d.t.y); ctx.stroke();
          ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.stroke();
        }
        glow(ctx, d.x, d.y, 18, c, 0.8);
        const x = snap(d.x), y = snap(d.y);
        ctx.fillStyle = '#141423'; ctx.fillRect(x - 8, y - 4, 16, 8); ctx.fillRect(x - 10, y - 6, 4, 2); ctx.fillRect(x + 6, y - 6, 4, 2);
        ctx.fillStyle = c; ctx.fillRect(x - 6, y - 2, 12, 4);
        ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 2, 2);
        ctx.fillStyle = (k >> 1) % 2 ? '#fff' : c; ctx.fillRect(x - 12, y - 6, 4, 1); ctx.fillRect(x + 8, y - 6, 4, 1);   // 프로펠러
      }
    },
    // T-스트라이크: 내 색깔 큰 빛 고리 + 화면 번쩍
    tstrike(ctx, b, k) {
      const { W, H } = G.CFG, c = b.color || '#b388ff';
      const R = k * 14;
      glow(ctx, b.x, b.y, Math.min(600, R * 1.4 + 60), c, Math.max(0, 0.9 - k / 70));
      for (let i = 0; i < 3; i++) if (R - i * 60 > 0) pxRing(ctx, b.x, b.y, R - i * 60, i ? '#ffffff' : c, 6);
      ctx.fillStyle = c; ctx.globalAlpha = Math.max(0, 0.25 - k / 300); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    },
    // 스톰 레인: 하늘에서 미사일 비
    storm(ctx, b, k) {
      const { W, H } = G.CFG;
      ctx.fillStyle = `rgba(79,195,247,${0.18 * (1 - k / b.max)})`;
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 28; i++) {
        const x = (i * 73 + 17) % W + Math.sin(i) * 10;
        const y = ((k * 16 + i * 61) % (H + 160)) - 80;
        ctx.fillStyle = 'rgba(179,229,252,0.6)'; ctx.fillRect(snap(x) - 1, snap(y) - 50, 2, 40);
        spr(ctx, SP.get('homing'), x, y, 3, Math.PI);
      }
    },
    // 썬더 크로스: 비행기 위치에서 십자 번개
    thunder(ctx, b, k) {
      const { W, H } = G.CFG, on = (k >> 1) % 2, w = snap(48 + Math.sin(k * 0.5) * 10);
      const x = snap(b.x), y = snap(b.y);
      ctx.fillStyle = on ? 'rgba(144,202,249,0.55)' : 'rgba(100,181,246,0.35)';
      ctx.fillRect(x - w / 2, 0, w, H); ctx.fillRect(0, y - w / 2, W, w);
      ctx.fillStyle = on ? '#ffffff' : '#bbdefb';
      ctx.fillRect(x - 6, 0, 12, H); ctx.fillRect(0, y - 6, W, 12);
      ctx.fillStyle = '#e3f2fd';                              // 계단 모양 번개
      for (let j = 0; j < 4; j++) {
        let px = x, py = y;
        const ang = j * Math.PI / 2 + Math.PI / 4;
        for (let s = 0; s < 40; s++) {
          px += Math.cos(ang) * 10 + G.U.rand(-6, 6); py += Math.sin(ang) * 10 + G.U.rand(-6, 6);
          ctx.fillRect(snap(px), snap(py), 4, 4);
        }
      }
    },
    // 메가 블래스트: 거대한 충격파 3겹
    mega(ctx, b, k) {
      for (let i = 0; i < 3; i++) {
        const kk = k - i * 12;
        if (kk < 0) continue;
        ctx.globalAlpha = Math.max(0, 1 - kk / 80);
        pxRing(ctx, b.x, b.y, kk * 9, i === 0 ? '#fff3e0' : i === 1 ? '#ffb74d' : '#ff6d00', 10 - i * 2);
      }
      ctx.globalAlpha = 1;
      if (k < 30) {
        const r = snap(60 + k * 3);
        ctx.fillStyle = `rgba(255,224,178,${0.5 - k / 60})`;
        ctx.fillRect(snap(b.x) - r, snap(b.y) - r, r * 2, r * 2);
      }
    },
    // 피닉스 다이브: 커다란 불새가 아래에서 위로 휩쓸고 지나감
    phoenix(ctx, b, k) {
      const { W, H } = G.CFG, y = H - k * 7;
      ctx.fillStyle = `rgba(255,87,34,${0.2 * (1 - k / b.max)})`;
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 30; i++) {                          // 불꽃 꼬리
        const fx = W / 2 + Math.sin(i * 1.7 + k * 0.3) * (40 + i * 3), fy = y + 60 + i * 12;
        ctx.fillStyle = i % 3 ? '#ff9800' : '#ffeb3b';
        ctx.fillRect(snap(fx), snap(fy), 8, 8);
      }
      spr(ctx, SP.get('plane_phoenix'), W / 2, y, 10);
    },
    // 벌떼 드론: 작은 드론들이 화면을 빙글빙글 돌며 공격
    drones(ctx, b, k) {
      const { W, H } = G.CFG;
      for (let i = 0; i < 16; i++) {
        const a = k * 0.06 + i * 0.4, R = 60 + (i % 4) * 50 + k;
        const x = W / 2 + Math.cos(a) * R * 0.9, y = H * 0.45 + Math.sin(a * 1.3) * R * 0.7;
        glow(ctx, x, y, 14, '#ffee58', 0.8);
        ctx.fillStyle = '#141423'; ctx.fillRect(snap(x) - 6, snap(y) - 4, 12, 8);
        ctx.fillStyle = '#ffee58'; ctx.fillRect(snap(x) - 4, snap(y) - 2, 8, 4);
        ctx.fillStyle = '#fff'; ctx.fillRect(snap(x) - 8, snap(y) - 6, 4, 2); ctx.fillRect(snap(x) + 4, snap(y) - 6, 4, 2);
      }
    },
    // 융단 폭격: 폭격기 그림자 + 아래로 내려가는 폭발 줄 (폭발은 player.js)
    carpet(ctx, b, k) {
      const { W, H } = G.CFG, y = (k / b.max) * H;
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (let x = 40; x < W; x += 80) spr(ctx, SP.get('plane_titan'), x, y - 60, 3);
      ctx.fillStyle = `rgba(255,140,0,${0.25 * (1 - k / b.max)})`; ctx.fillRect(0, 0, W, y);
    },
    // 블랙홀: 가운데 검은 구멍이 모든 걸 빨아들임
    blackhole(ctx, b, k) {
      const { W, H } = G.CFG, cx = W / 2, cy = H * 0.4, R = Math.min(70, k * 3) * (b.time < 20 ? b.time / 20 : 1);
      ctx.fillStyle = `rgba(30,0,60,${0.35 * (b.time / b.max)})`; ctx.fillRect(0, 0, W, H);
      glow(ctx, cx, cy, R * 3, '#b388ff', 0.9);
      for (let i = 0; i < 40; i++) {                        // 빨려 들어가는 점
        const a = i * 0.6 + k * 0.15, d = ((i * 37 + k * 6) % 240) + R;
        ctx.fillStyle = i % 3 ? '#d1c4e9' : '#ffffff';
        ctx.fillRect(snap(cx + Math.cos(a) * d), snap(cy + Math.sin(a) * d), 4, 4);
      }
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      pxRing(ctx, cx, cy, R + 4, '#b388ff', 4);
    },
    // 오로라 커튼: 무지개 빛 커튼이 출렁이며 내려옴
    aurora(ctx, b, k) {
      const { W, H } = G.CFG;
      for (let x = 0; x < W; x += 8) {
        const h = H * Math.min(1, k / 40) * (0.6 + 0.4 * Math.sin(x * 0.03 + k * 0.15));
        ctx.fillStyle = `hsla(${(x * 0.8 + k * 6) % 360},100%,65%,0.35)`;
        ctx.fillRect(x, 0, 8, h);
      }
      glow(ctx, W / 2, H * 0.3, 300, '#64ffda', 0.4 * (b.time / b.max));
    },
    // 더블 스트라이크 (합체): 두 비행기에서 무지개 빛기둥
    combo(ctx, b, k, game) {
      const { W, H } = G.CFG;
      ctx.fillStyle = `hsla(${(k * 8) % 360},100%,60%,0.18)`;
      ctx.fillRect(0, 0, W, H);
      for (const p of game.players) {
        if (!p.alive) continue;
        const w = snap(70 + Math.sin(k * 0.3) * 15), x = snap(p.x);
        ctx.fillStyle = `hsla(${(k * 8 + p.n * 120) % 360},100%,65%,0.6)`;
        ctx.fillRect(x - w / 2, 0, w, p.y);
        ctx.fillStyle = '#fff';
        ctx.fillRect(x - 8, 0, 16, p.y);
        for (let y = (k * 16) % 32; y < p.y; y += 32) ctx.fillRect(x - w / 2, y, w, 4);
      }
      pxRing(ctx, W / 2, H / 2, (k * 7) % 500, `hsl(${(k * 12) % 360},100%,75%)`, 8);
    },
  };

  // 게임 화면 한 장 그리기
  D.world = (ctx, game, frame) => {
    const { W, H } = G.CFG;
    ctx.save();
    if (game.shake > 0) ctx.translate(snap(G.U.rand(-1, 1) * game.shake * 0.5), snap(G.U.rand(-1, 1) * game.shake * 0.5));
    D.bg(ctx, game, G.STAGES[game.stage]);
    for (const e of game.enemies) if (e.ground) D.enemy(ctx, e, frame);      // 땅 적이 먼저 (아래에)
    if (game.boss && game.boss.def.ground) D.boss(ctx, game.boss, frame);
    D.clouds(ctx, game);
    for (const e of game.enemies) if (!e.ground) D.enemy(ctx, e, frame);
    if (game.boss && !game.boss.def.ground) D.boss(ctx, game.boss, frame);
    for (const bm of game.beams) D.beam(ctx, bm, frame);
    for (const b of game.pBullets) D.pBullet(ctx, b, frame);
    for (const c of game.clones || []) D.clone(ctx, c, frame);
    for (const p of game.players) D.player(ctx, p, frame);
    for (const it of game.items) D.item(ctx, it);
    D.eBulletGlow(ctx, game.eBullets);
    for (const b of game.eBullets) D.eBullet(ctx, b);
    if (game.bomb.time > 0) D.BOMB[game.bomb.kind](ctx, game.bomb, game.bomb.max - game.bomb.time, game);
    D.parts(ctx, game.parts);
    ctx.restore();
    if (game.flashA > 0) {
      ctx.fillStyle = `rgba(255,255,255,${game.flashA * 0.7})`;
      ctx.fillRect(0, 0, W, H);
    }
  };
})();
