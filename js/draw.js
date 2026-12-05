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
    if (!stage) {                                          // 타이틀 · 홈: 밤하늘
      const gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#05070f'); gr.addColorStop(1, '#1a2340');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      for (const s of stars) {
        ctx.fillStyle = (Math.floor(scroll / 20 + s.x) % 7) ? '#ffffff88' : '#fff';
        ctx.fillRect(snap(s.x), snap((s.y + scroll * s.sp) % H), 2, 2);
      }
      return;
    }
    const tile = SP.get(stage.city ? 'city' : 'sea');
    const T = tile.height * SC, off = (scroll * SCROLL_GROUND) % T;
    for (let y = off - T; y < H; y += T) ctx.drawImage(tile, 0, Math.round(y), tile.width * SC, T);
    // 항구 도시 보스 앞: 바다가 서서히 나타남 (전함은 바다 위에)
    if (stage.city && game && game.toSea) {
      ctx.globalAlpha = Math.min(1, game.seaT / 150);
      const sea = SP.get('sea');
      for (let y = off - T; y < H; y += T) ctx.drawImage(sea, 0, Math.round(y), sea.width * SC, T);
      ctx.globalAlpha = 1;
    }
    // 저녁 노을 (스테이지 2)
    if (stage.city) {
      const gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, 'rgba(60,20,80,0.35)'); gr.addColorStop(1, 'rgba(255,120,60,0.18)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    }
  };

  // 구름 (땅 적보다 위, 비행기보다 아래)
  D.clouds = (ctx, game) => {
    const { H } = G.CFG;
    ctx.globalAlpha = 0.55;
    for (const c of cloudSpots) {
      const y = ((c.y + game.scroll * c.sp) % (H + 200)) - 100;
      spr(ctx, SP.get('clouds')[c.k], c.x, y, 3);
    }
    ctx.globalAlpha = 1;
  };

  // ----- 비행기 (플레이어 · 선택 · 상점) -----
  D.plane = (ctx, x, y, planeOrColor, tilt = 0, scale = 1) => {
    const id = typeof planeOrColor === 'object' ? planeOrColor.id : (G.PLANES.find((p) => p.color === planeOrColor) || G.PLANES[0]).id;
    const img = SP.get('plane_' + id);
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
      D.plane(ctx, p.x, p.y, p.plane, p.tilt);
      ctx.fillStyle = '#fff';                               // 맞는 범위 (흰 점)
      ctx.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 2, 4, 4);
      ctx.fillStyle = '#ff1744';
      ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 2, 2);
    }
    ctx.fillStyle = p.plane.color;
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

  // ----- 내 총알 -----
  D.pBullet = (ctx, b, frame) => {
    if (b.kind === 'homing') {
      if (b.fire) { spr(ctx, SP.get('fireball'), b.x, b.y, 2 + ((frame >> 2) % 2) * 0.3); return; }
      spr(ctx, SP.get('homing'), b.x, b.y, 2, b.a);
      return;
    }
    if (b.kind === 'bigmissile') {
      spr(ctx, SP.get('bigmissile'), b.x, b.y, 2);
      flame(ctx, b.x, b.y + 15, frame, 2);
      return;
    }
    ctx.save();
    ctx.translate(Math.round(b.x), Math.round(b.y));
    if (b.a) ctx.rotate(b.a);
    const w = snap(b.w) || 2, h = snap(b.h);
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
    ctx.fillStyle = '#1b5e20'; ctx.fillRect(x - w / 2 - 4, 0, w + 8, bm.y);
    ctx.fillStyle = '#66bb6a'; ctx.fillRect(x - w / 2, 0, w, bm.y);
    ctx.fillStyle = (frame >> 1) % 2 ? '#ffffff' : '#c8e6c9';
    ctx.fillRect(x - w / 4, 0, w / 2, bm.y);
    ctx.fillStyle = '#e8f5e9';
    for (let y = (frame * 12) % 24; y < bm.y; y += 24) ctx.fillRect(x - w / 2, y, w, 4);
  };

  D.eBullet = (ctx, b) => spr(ctx, SP.get('eBullet'), b.x, b.y, (b.r * 2 + 2) / 5);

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
    spr(ctx, b.flash ? art.white : art.img, x, y, s);
  };

  // ----- 아이템 -----
  D.item = (ctx, it) => {
    if (it.kind === 'M') {
      const frames = SP.get(G.medalShiny(it) ? 'medalShiny' : 'medal');
      spr(ctx, frames[Math.floor(it.t / 6) % 4], it.x, it.y);
      return;
    }
    spr(ctx, SP.get(it.kind === 'P' ? 'itemP' : 'itemB'), it.x, it.y + Math.sin(it.t * 0.15) * 2);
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
      } else if (p.kind === 'flash') {
        ctx.globalAlpha = 1;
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
    for (const p of game.players) D.player(ctx, p, frame);
    for (const it of game.items) D.item(ctx, it);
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
