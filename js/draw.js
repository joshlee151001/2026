// ===== 그림 그리기 (임시 그래픽) =====
// 지금은 도형으로만 그림. 나중에 픽셀 아트 작업할 때 이 파일만 바꾸면 됨.
// (게임 규칙 · 판정은 다른 파일에 있어서 여기를 바꿔도 게임 진행은 그대로)
G.draw = {};

(function () {
  const D = G.draw;
  const TAU = Math.PI * 2;

  // ----- 배경 -----
  const stars = Array.from({ length: 70 }, () => ({
    x: Math.random() * 480, y: Math.random() * 720, sp: G.U.rand(0.5, 2.5), s: G.U.rand(1, 2.5),
  }));
  // 도시 블록 (같은 줄은 항상 같은 모양이 나오게)
  const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

  D.bg = (ctx, game, stage) => {
    const { W, H, SCROLL_GROUND } = G.CFG;
    const sky = stage ? stage.sky : ['#05070f', '#101830'];
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
    const scroll = game ? game.scroll : performance.now() / 16;

    if (stage && stage.city) {                       // 항구 도시: 왼쪽 바다 + 건물 블록
      const g = scroll * SCROLL_GROUND, T = 80, off = g % T, base = Math.floor(g / T);
      ctx.fillStyle = 'rgba(20,40,80,0.5)';
      ctx.fillRect(0, 0, 90, H);
      for (let row = -1; row <= H / T; row++) {
        const id = base - row, y = row * T + off;
        for (let col = 0; col < 5; col++) {
          const h = hash(id, col);
          if (h < 0.35) continue;
          const x = 100 + col * 76;
          ctx.fillStyle = `rgba(${40 + h * 40},${30 + h * 30},${50 + h * 30},0.75)`;
          ctx.fillRect(x + 6, y + 6, 60, 60 * h + 10);
        }
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (const s of stars) {
      const y = (s.y + scroll * s.sp) % H;
      ctx.fillRect(s.x, y, s.s, s.s * 3);
    }
  };

  // ----- 비행기 모양 (플레이어 · 선택 화면 · 대화창) -----
  D.plane = (ctx, x, y, color, tilt = 0, scale = 1) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale * (1 - Math.abs(tilt) * 0.15), scale);
    ctx.fillStyle = color;
    ctx.beginPath();                       // 몸통
    ctx.moveTo(0, -18); ctx.lineTo(5, -4); ctx.lineTo(5, 14); ctx.lineTo(-5, 14); ctx.lineTo(-5, -4);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();                       // 날개
    ctx.moveTo(-18, 4); ctx.lineTo(18, 4); ctx.lineTo(14, 10); ctx.lineTo(-14, 10);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(-8, 14, 16, 3);           // 꼬리
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(-2, -10, 4, 6);           // 조종석
    ctx.restore();
  };

  D.player = (ctx, p, frame) => {
    if (!p.alive) return;
    const C = G.CFG;
    if (!(p.inv > 0 && (frame >> 2) % 2)) {               // 무적일 때 깜빡임
      D.plane(ctx, p.x, p.y, p.plane.color, p.tilt);
      ctx.fillStyle = '#fff';                               // 맞는 범위 (흰 점)
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 1, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.n + 'P', p.x, p.y + 30);
    // 차지 게이지
    if (p.charge > 10) {
      const full = p.charge >= C.CHARGE_TIME;
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(p.x - 16, p.y + 34, 32, 4);
      ctx.fillStyle = full ? ((frame >> 2) % 2 ? '#fff' : '#ffeb3b') : '#90caf9';
      ctx.fillRect(p.x - 16, p.y + 34, 32 * Math.min(1, p.charge / C.CHARGE_TIME), 4);
      if (full) {                                           // 가득: 비행기 앞에 빛 모임
        ctx.fillStyle = 'rgba(255,255,180,0.6)';
        ctx.beginPath(); ctx.arc(p.x, p.y - 24, 5 + Math.sin(frame * 0.4) * 2, 0, TAU); ctx.fill();
      }
    }
  };

  // ----- 내 총알 -----
  D.pBullet = (ctx, b) => {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.a);
    if (b.kind === 'homing') {                     // 유도 미사일
      ctx.fillStyle = '#eee'; ctx.fillRect(-2, -5, 4, 10);
      ctx.fillStyle = '#ff7043'; ctx.fillRect(-2, 5, 4, 4);
    } else if (b.kind === 'bigmissile') {          // 기가 미사일
      ctx.fillStyle = '#ffb74d'; ctx.fillRect(-7, -15, 14, 30);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-7, -15); ctx.lineTo(0, -24); ctx.lineTo(7, -15); ctx.fill();
      ctx.fillStyle = `rgba(255,${150 + Math.random() * 100},0,0.9)`;
      ctx.beginPath(); ctx.moveTo(-6, 15); ctx.lineTo(0, 30 + Math.random() * 10); ctx.lineTo(6, 15); ctx.fill();
    } else {
      ctx.fillStyle = '#fff';
      ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      ctx.fillStyle = b.color;
      ctx.fillRect(-b.w / 2, 0, b.w, b.h / 2);
    }
    ctx.restore();
  };

  // 하이퍼 레이저
  D.beam = (ctx, bm, frame) => {
    const k = bm.t / bm.life, w = bm.w * (k < 0.1 ? k * 10 : k > 0.85 ? (1 - k) / 0.15 : 1);
    ctx.fillStyle = 'rgba(129,199,132,0.45)';
    ctx.fillRect(bm.x - w / 2 - 6, 0, w + 12, bm.y);
    ctx.fillStyle = (frame >> 1) % 2 ? '#e8f5e9' : '#b9f6ca';
    ctx.fillRect(bm.x - w / 4, 0, w / 2, bm.y);
  };

  // 적 총알: 눈에 잘 띄게 분홍 테두리 + 흰 속
  D.eBullet = (ctx, b) => {
    ctx.fillStyle = '#ff4081';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 1.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 1.5, 0, TAU); ctx.fill();
  };

  // ----- 적 -----
  const ENEMY_COLOR = { zako: '#e53935', swoop: '#8e24aa', shooter: '#fb8c00', big: '#546e7a', tank: '#6d7b3a', turret: '#5d4037' };
  D.enemy = (ctx, e) => {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.fillStyle = e.flash ? '#fff' : ENEMY_COLOR[e.type];
    const r = e.r;
    ctx.beginPath();
    if (e.type === 'zako') {                      // 마름모
      ctx.moveTo(0, r); ctx.lineTo(r, 0); ctx.lineTo(0, -r); ctx.lineTo(-r, 0);
    } else if (e.type === 'swoop') {              // 아래를 향한 삼각형
      ctx.moveTo(0, r); ctx.lineTo(r, -r * 0.8); ctx.lineTo(-r, -r * 0.8);
    } else if (e.type === 'shooter') {            // 네모
      ctx.rect(-r, -r * 0.8, r * 2, r * 1.6);
    } else if (e.type === 'tank') {               // 탱크 몸
      ctx.rect(-r * 0.8, -r, r * 1.6, r * 2);
    } else if (e.type === 'turret') {             // 포대 (팔각형 느낌)
      ctx.arc(0, 0, r, 0, TAU);
    } else {                                      // 큰 적: 넓은 몸 + 날개
      ctx.rect(-r, -r * 0.6, r * 2, r * 1.2);
      ctx.rect(-r * 1.5, -r * 0.2, r * 3, r * 0.4);
    }
    ctx.closePath(); ctx.fill();
    if (e.ground) {                               // 포신 (플레이어를 향함)
      ctx.rotate(e.ang - Math.PI / 2);
      ctx.fillStyle = '#222';
      ctx.fillRect(-3, 0, 6, r + 6);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, TAU); ctx.fill();
    } else if (e.type === 'shooter' || e.type === 'big') {   // 포탑
      ctx.fillStyle = '#222';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, TAU); ctx.fill();
    }
    ctx.restore();
    if ((e.type === 'big' || e.type === 'turret') && e.hp < e.maxHp) {   // 체력 줄
      ctx.fillStyle = '#300'; ctx.fillRect(e.x - 30, e.y - e.r - 10, 60, 4);
      ctx.fillStyle = '#f44'; ctx.fillRect(e.x - 30, e.y - e.r - 10, 60 * Math.max(0, e.hp / e.maxHp), 4);
    }
  };

  // ----- 보스 -----
  D.boss = (ctx, b, frame) => {
    const angry = b.phase >= 2;
    let x = b.x, y = b.y;
    if (b.phase === 2 || b.phase === 4) { x += G.U.rand(-3, 3); y += G.U.rand(-3, 3); }   // 덜덜
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = b.flash ? '#fff' : angry ? b.def.color2 : b.def.color;
    ctx.beginPath(); ctx.ellipse(0, 0, b.rx, b.ry, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#263238';
    if (b.def.shape === 'ship') {                              // 전함: 갑판 + 포탑 줄
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(-b.rx * 0.5, -b.ry * 0.7, b.rx, b.ry * 1.4);
      ctx.fillStyle = '#263238';
      for (const sy of [-60, -20, 40]) { ctx.beginPath(); ctx.arc(0, sy * (b.ry / 110), 12, 0, TAU); ctx.fill(); }
      for (const [sx, sy] of [[-36, -50], [36, -50], [-36, 30], [36, 30]]) { ctx.beginPath(); ctx.arc(sx, sy, 7, 0, TAU); ctx.fill(); }
    } else {                                                   // 요새: 날개 띠 + 포탑 3개
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(-b.rx - 10, -6, b.rx * 2 + 20, 12);
      ctx.fillStyle = '#263238';
      for (const sx of [-60, 0, 60]) { ctx.beginPath(); ctx.arc(sx, 10, sx ? 9 : 14, 0, TAU); ctx.fill(); }
    }
    if (angry) {                                               // 2단계: 빨간 눈
      ctx.fillStyle = (frame >> 3) % 2 ? '#ff1744' : '#ffea00';
      ctx.beginPath(); ctx.arc(0, -14, 8, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };

  // ----- 아이템 -----
  D.item = (ctx, it) => {
    if (it.kind === 'M') {
      const shiny = G.medalShiny(it);
      ctx.fillStyle = shiny ? '#fff59d' : '#c9a227';
      ctx.beginPath(); ctx.ellipse(it.x, it.y, 9 * Math.abs(Math.cos(it.t * 0.1)) + 2, 10, 0, 0, TAU); ctx.fill();
      return;
    }
    ctx.fillStyle = it.kind === 'P' ? '#e53935' : '#43a047';
    ctx.fillRect(it.x - 12, it.y - 12, 24, 24);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.strokeRect(it.x - 12, it.y - 12, 24, 24);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(it.kind, it.x, it.y + 1);
    ctx.textBaseline = 'alphabetic';
  };

  D.parts = (ctx, parts) => {
    for (const p of parts) {
      const a = p.life / p.max;
      ctx.globalAlpha = a;
      if (p.kind === 'spark') {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
      } else if (p.kind === 'ring') {
        ctx.strokeStyle = p.color; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.stroke();
      } else if (p.kind === 'text') {
        ctx.fillStyle = p.color;
        ctx.font = `bold ${p.size || 14}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(p.str, p.x, p.y);
      }
    }
    ctx.globalAlpha = 1;
  };

  // ----- 비장의 무기 (폭탄) 애니메이션 — 비행기마다 다름 -----
  D.BOMB = {
    // 스톰 레인: 하늘에서 미사일 비가 쏟아짐
    storm(ctx, b, k) {
      const { W, H } = G.CFG;
      for (let i = 0; i < 28; i++) {
        const x = (i * 73 + 17) % W + Math.sin(i) * 10;
        const y = ((k * 16 + i * 61) % (H + 160)) - 80;
        ctx.strokeStyle = 'rgba(179,229,252,0.8)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x, y - 50); ctx.lineTo(x, y); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, y - 6, 6, 10);
      }
      ctx.fillStyle = `rgba(79,195,247,${0.15 * (1 - k / b.max)})`;
      ctx.fillRect(0, 0, W, H);
    },
    // 썬더 크로스: 비행기 위치에서 십자 번개 빛줄기
    thunder(ctx, b, k) {
      const { W, H } = G.CFG, a = (k >> 1) % 2 ? 0.9 : 0.5, w = 50 + Math.sin(k * 0.5) * 10;
      ctx.fillStyle = `rgba(144,202,249,${a * 0.5})`;
      ctx.fillRect(b.x - w / 2, 0, w, H); ctx.fillRect(0, b.y - w / 2, W, w);
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.fillRect(b.x - 6, 0, 12, H); ctx.fillRect(0, b.y - 6, W, 12);
      ctx.strokeStyle = '#e3f2fd'; ctx.lineWidth = 2;                 // 지그재그 번개
      for (let j = 0; j < 4; j++) {
        ctx.beginPath();
        let px = b.x, py = b.y;
        const ang = j * Math.PI / 2 + Math.PI / 4;
        ctx.moveTo(px, py);
        for (let s = 0; s < 10; s++) {
          px += Math.cos(ang) * 40 + G.U.rand(-15, 15); py += Math.sin(ang) * 40 + G.U.rand(-15, 15);
          ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    },
    // 메가 블래스트: 거대한 충격파 3겹
    mega(ctx, b, k) {
      for (let i = 0; i < 3; i++) {
        const kk = k - i * 12;
        if (kk < 0) continue;
        const r = kk * 9;
        ctx.strokeStyle = `rgba(255,183,77,${Math.max(0, 1 - kk / 80)})`;
        ctx.lineWidth = 22 - i * 5;
        ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, TAU); ctx.stroke();
      }
      ctx.fillStyle = `rgba(255,224,178,${Math.max(0, 0.5 - k / 60)})`;
      ctx.beginPath(); ctx.arc(b.x, b.y, 60 + k * 2, 0, TAU); ctx.fill();
    },
    // 더블 스트라이크 (합체): 두 비행기에서 무지개 빛기둥 + 화면 전체 번쩍
    combo(ctx, b, k, game) {
      const { W, H } = G.CFG;
      ctx.fillStyle = `hsla(${(k * 8) % 360},100%,60%,0.18)`;
      ctx.fillRect(0, 0, W, H);
      for (const p of game.players) {
        if (!p.alive) continue;
        const w = 70 + Math.sin(k * 0.3) * 15;
        ctx.fillStyle = `hsla(${(k * 8 + p.n * 120) % 360},100%,70%,0.55)`;
        ctx.fillRect(p.x - w / 2, 0, w, p.y);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fillRect(p.x - 8, 0, 16, p.y);
      }
      ctx.strokeStyle = `hsla(${(k * 12) % 360},100%,75%,0.8)`; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(W / 2, H / 2, (k * 7) % 500, 0, TAU); ctx.stroke();
    },
  };

  // 게임 화면 한 장 그리기
  D.world = (ctx, game, frame) => {
    const { W, H } = G.CFG;
    ctx.save();
    if (game.shake > 0) ctx.translate(G.U.rand(-1, 1) * game.shake * 0.5, G.U.rand(-1, 1) * game.shake * 0.5);
    D.bg(ctx, game, G.STAGES[game.stage]);
    for (const e of game.enemies) if (e.ground) D.enemy(ctx, e);      // 땅 적이 먼저 (아래에)
    if (game.boss && game.boss.def.ground) D.boss(ctx, game.boss, frame);
    for (const e of game.enemies) if (!e.ground) D.enemy(ctx, e);
    if (game.boss && !game.boss.def.ground) D.boss(ctx, game.boss, frame);
    for (const bm of game.beams) D.beam(ctx, bm, frame);
    for (const b of game.pBullets) D.pBullet(ctx, b);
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
