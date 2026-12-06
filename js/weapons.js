// ===== 특수 무기: 차지샷 · 유도 미사일 · 폭발 =====

// ----- 차지샷 (비행기마다 다름) -----
G.CHARGE = {
  // 스패로: 큰 총알 15발을 넓게
  spread(game, p) {
    for (let i = 0; i < 15; i++) {
      const a = G.U.deg(-63 + i * 9), spd = 11;
      game.pBullets.push({
        x: p.x, y: p.y - 14, vx: Math.sin(a) * spd, vy: -Math.cos(a) * spd,
        a, dmg: 9 * p.dmgMul, w: 10, h: 20, r: 9, owner: p.n, color: '#e1f5fe', big: true,
      });
    }
    G.sfx.play('spread');
  },
  // 호크: 앞으로 굵은 레이저 (0.8초, 관통)
  laser(game, p) {
    game.beams.push({ owner: p, t: 0, life: 50, w: 30, dmg: 2.5 * p.dmgMul });
    G.sfx.play('laser');
  },
  // 불독: 큰 미사일, 닿으면 넓게 폭발
  bigmissile(game, p) {
    game.pBullets.push({
      x: p.x, y: p.y - 20, vx: 0, vy: -3, a: 0, dmg: 0, w: 14, h: 30, r: 14,
      owner: p.n, color: '#ffb74d', kind: 'bigmissile', blastDmg: 80 * p.dmgMul,
    });
    G.sfx.play('bigshot');
  },
  // 피닉스: 적을 따라가는 불덩이 8개
  fireball(game, p) {
    for (let i = 0; i < 8; i++) {
      const a = G.U.deg(-70 + i * 20);
      game.pBullets.push({
        x: p.x, y: p.y - 10, vx: Math.sin(a) * 6, vy: -Math.cos(a) * 6,
        a, dmg: 12 * p.dmgMul, w: 10, h: 10, r: 9, owner: p.n, color: '#ff7043',
        kind: 'homing', fire: true, life: 160, target: null,
      });
    }
    G.sfx.play('spread');
  },
  // T-1: T-AI 소총 — 총알 5발이 각자 랜덤 적을 따라감
  aiRifle(game, p) {
    for (let i = 0; i < 5; i++) {
      const a = G.U.deg(-40 + i * 20);
      game.pBullets.push({
        x: p.x, y: p.y - 14, vx: Math.sin(a) * 7, vy: -Math.cos(a) * 7, a,
        dmg: 14 * p.dmgMul, w: 8, h: 14, r: 8, owner: p.n, color: p.color,
        kind: 'homing', ai: true, life: 200, target: G.randomTarget(game),
      });
    }
    G.sfx.play('missile');
  },
  // T-2: T-대형 총 — 비행기 둘레에 대형 총 7개가 나타나 동시에 3연발
  bigGuns(game, p) {
    for (let w = 0; w < 3; w++) {
      for (let i = 0; i < 7; i++) {
        const gx = p.x + (i - 3) * 22, a = G.U.deg((i - 3) * 3);
        game.pBullets.push({
          x: gx, y: p.y - 20 + w * 28 + Math.abs(i - 3) * 6, vx: Math.sin(a) * 12, vy: -Math.cos(a) * 12, a,
          dmg: 9 * p.dmgMul, w: 12, h: 26, r: 10, owner: p.n, color: p.color, kind: 'chunk', big2: true,
        });
      }
    }
    game.parts.push({ kind: 'guns', x: p.x, y: p.y, vx: 0, vy: 0, life: 24, max: 24, color: p.color, owner: p });
    G.fx.shake(game, 5);
    G.sfx.play('bigshot');
  },
  // (예전 T-1 추천) 앞으로 큰 총알 5발
  tburst(game, p) {
    for (let i = 0; i < 5; i++) {
      const a = G.U.deg((i - 2) * 4);
      game.pBullets.push({
        x: p.x + (i - 2) * 8, y: p.y - 20, vx: Math.sin(a) * 13, vy: -Math.cos(a) * 13, a,
        dmg: 16 * p.dmgMul, w: 10, h: 22, r: 10, owner: p.n, color: p.color, big: true,
      });
    }
    G.sfx.play('bigshot');
  },
  // 스팅어: 뚫고 나가는 바늘 24개 (줄지어)
  needle(game, p) {
    for (let i = 0; i < 24; i++) {
      game.pBullets.push({
        x: p.x + ((i % 5) - 2) * 7, y: p.y - 14 - i * 12, vx: 0, vy: -16, a: 0,
        dmg: 4 * p.dmgMul, w: 3, h: 18, r: 5, owner: p.n, color: '#ffee58', pierce: true, hits: new Set(),
      });
    }
    G.sfx.play('spread');
  },
  // 타이탄: 거대한 관통 포탄 (보스에 닿으면 크게 터짐)
  cannon(game, p) {
    game.pBullets.push({
      x: p.x, y: p.y - 24, vx: 0, vy: -7, a: 0, dmg: 60 * p.dmgMul, bossDmg: 150 * p.dmgMul,
      w: 22, h: 30, r: 20, owner: p.n, color: '#90a4ae', kind: 'cannon', pierce: true, hits: new Set(),
    });
    G.fx.shake(game, 6);
    G.sfx.play('bigshot');
  },
  // 섀도: 초승달 칼날 3개 (뚫고 나감)
  blade(game, p) {
    for (const deg of [-18, 0, 18]) {
      const a = G.U.deg(deg);
      game.pBullets.push({
        x: p.x, y: p.y - 20, vx: Math.sin(a) * 9, vy: -Math.cos(a) * 9, a,
        dmg: 25 * p.dmgMul, w: 30, h: 12, r: 16, owner: p.n, color: '#b388ff', kind: 'blade', pierce: true, hits: new Set(),
      });
    }
    G.sfx.play('laser');
  },
  // 오로라: 무지개 레이저 3줄기
  prism(game, p) {
    for (const dx of [-36, 0, 36]) game.beams.push({ owner: p, dx, t: 0, life: 45, w: 18, dmg: 1.6 * p.dmgMul, prism: true });
    G.sfx.play('laser');
  },
  // T-3: 복사 전투기 — 똑같은 T-3 1대가 3초 동안 AI로 같이 싸움
  copyJet(game, p) {
    G.addClones(game, p, 1, 180, 1);
    G.sfx.play('extend');
  },
};

// ----- 복사 전투기 (T-3) -----
// 주인과 똑같은 비행기가 나와서 스스로 움직이고 쏨. 안 맞음 (무적), 시간 끝나면 사라짐
//   mul = 총알 데미지 배율 (분신술은 9대라 조금 약하게)
G.addClones = (game, p, count, life, mul) => {
  if (!game.clones) game.clones = [];
  for (let i = 0; i < count; i++) {
    const a = count === 1 ? 0 : (i / count) * Math.PI * 2;
    game.clones.push({
      owner: p, x: p.x + (count === 1 ? 40 : Math.cos(a) * 50), y: p.y + (count === 1 ? 0 : Math.sin(a) * 30),
      life, max: life, mul, cool: i * 2, target: null, retarget: 0, slot: i, count, tilt: 0,
    });
    G.fx.explode(game, p.x, p.y, 'small', p.color);
  }
};

G.updateClones = (game) => {
  if (!game.clones || !game.clones.length) return;
  const { W, H } = G.CFG, R = G.U.rand;
  for (const c of game.clones) {
    const p = c.owner;
    if (--c.life <= 0 || p.out) { c.gone = true; G.fx.explode(game, c.x, c.y, 'small', p.color); continue; }
    // 목표 고르기 (가끔 바꿈)
    if (--c.retarget <= 0 || !c.target || c.target.dead || (c.target.hittable && !c.target.hittable())) {
      c.target = G.randomTarget(game); c.retarget = 50 + R(0, 40);
    }
    // 가고 싶은 곳: 목표 아래쪽 (없으면 주인 옆에서 대형)
    let tx, ty;
    if (c.target) {
      const spread = c.count > 1 ? (c.slot - (c.count - 1) / 2) * 22 : 0;
      tx = c.target.x + spread; ty = Math.max(c.target.y + 150, H * 0.45);
    } else {
      const a = c.count === 1 ? 0 : (c.slot / c.count) * Math.PI * 2 + game.st * 0.03;
      tx = p.x + (c.count === 1 ? 44 : Math.cos(a) * 60); ty = p.y + (c.count === 1 ? 6 : Math.sin(a) * 34);
    }
    // 적 총알이 가까우면 피함
    for (const b of game.eBullets) {
      const dx = c.x - b.x, dy = c.y - b.y;
      if (dx * dx + dy * dy < 34 * 34) { tx = c.x + dx * 3; ty = c.y + dy * 3; break; }
    }
    tx = G.U.clamp(tx, 14, W - 14); ty = G.U.clamp(ty, 40, H - 20);
    const sp = p.speed * 1.1, mx = G.U.clamp((tx - c.x) * 0.15, -sp, sp), my = G.U.clamp((ty - c.y) * 0.15, -sp, sp);
    c.x += mx; c.y += my; c.tilt = G.U.clamp(mx / sp, -1, 1);
    // 쏘기 (주인 무기 단계 그대로)
    if (--c.cool <= 0 && game.phase !== 'story') {
      c.cool = c.count > 1 ? p.plane.rate * 2 : p.plane.rate;   // 분신술 9대는 천천히 (총알 너무 많아지지 않게)
      const spd = G.CFG.P_BULLET_SPEED;
      for (const s of p.plane.shots(p.power)) {
        const a = G.U.deg(s.a);
        game.pBullets.push({
          x: c.x + s.x, y: c.y - 14 + s.y, vx: Math.sin(a) * spd, vy: -Math.cos(a) * spd,
          a, dmg: s.dmg * p.dmgMul * c.mul, w: s.w, h: s.h, r: Math.max(4, s.w / 2 + 2),
          owner: p.n, color: p.color, kind: p.plane.shotKind,
        });
      }
    }
  }
  game.clones = game.clones.filter((c) => !c.gone);
};
G.chargeAttack = (game, p) => {
  G.CHARGE[p.plane.charge.kind](game, p);
  G.fx.text(game, p.x, p.y - 40, p.plane.charge.name + '!', '#fff59d');
};

// ----- 유도 미사일 (3단계부터, 모든 비행기) -----
G.launchHoming = (game, p) => {
  for (const side of [-1, 1]) {
    const a = G.U.deg(side * 35);
    game.pBullets.push({
      x: p.x + side * 14, y: p.y, vx: Math.sin(a) * 6, vy: -Math.cos(a) * 6,
      a, dmg: 3 * p.dmgMul, w: 4, h: 10, r: 5, owner: p.n, color: '#ffee58',
      kind: 'homing', life: 110, target: null,
    });
  }
  G.sfx.play('missile');
};

// 가장 가까운 적 (화면 안) 또는 보스
function findTarget(game, x, y) {
  let best = null, bd = Infinity;
  for (const e of game.enemies) {
    if (e.dead || !G.U.onscreen(e)) continue;
    const d = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (d < bd) { bd = d; best = e; }
  }
  const b = game.boss;
  if (b && b.hittable() && ((b.x - x) ** 2 + (b.y - y) ** 2) < bd) best = b;
  return best;
}

// 랜덤 적 하나 (화면 안 살아 있는 적 + 맞힐 수 있는 보스). 없으면 null
G.randomTarget = (game) => {
  const list = game.enemies.filter((e) => !e.dead && e.y > 0 && e.y < G.CFG.H);
  if (game.boss && game.boss.hittable()) list.push(game.boss);
  return list.length ? G.U.pick(list) : null;
};

G.steerHoming = (game, m) => {
  m.life--;
  if (m.life <= 0) { m.gone = true; return; }
  const t = m.target;
  if (!t || t.dead || t.gone || (t.hittable && !t.hittable())) m.target = findTarget(game, m.x, m.y);
  const spd = m.ai ? 9 : 8, turn = m.ai ? 0.2 : 0.14;
  let ang = Math.atan2(m.vy, m.vx);
  if (m.target) {
    const want = Math.atan2(m.target.y - m.y, m.target.x - m.x);
    let d = want - ang;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    ang += G.U.clamp(d, -turn, turn);
  }
  m.vx = Math.cos(ang) * spd;
  m.vy = Math.sin(ang) * spd;
  m.a = ang + Math.PI / 2;
};

// ----- 넓은 폭발 (기가 미사일) -----
G.blast = (game, x, y, R, dmg) => {
  for (const e of game.enemies) {
    if (!e.dead && (e.x - x) ** 2 + (e.y - y) ** 2 < (R + e.r) ** 2) G.damageEnemy(game, e, dmg);
  }
  const b = game.boss;
  if (b && G.U.hitEllipse({ x, y, r: R }, b.x, b.y, b.rx, b.ry)) b.damage(game, dmg);
  G.fx.explode(game, x, y, 'big', '#ffcc80');
  game.parts.push({ kind: 'ring', x, y, r: 10, R, life: 25, max: 25, color: '#ffe0b2' });
  G.fx.shake(game, 10);
  G.sfx.play('bigboom');
};

// ----- 레이저 업데이트 -----
G.updateBeams = (game) => {
  for (const bm of game.beams) {
    bm.t++;
    const p = bm.owner;
    if (!p.alive || bm.t > bm.life) { bm.gone = true; continue; }
    bm.x = p.x + (bm.dx || 0); bm.y = p.y - 20;
    const half = bm.w / 2;
    for (const e of game.enemies) {
      if (!e.dead && e.y > 0 && e.y < bm.y && Math.abs(e.x - bm.x) < half + e.r) G.damageEnemy(game, e, bm.dmg);
    }
    const b = game.boss;
    if (b && b.y < bm.y && Math.abs(b.x - bm.x) < half + b.rx * 0.8) b.damage(game, bm.dmg);
  }
  game.beams = game.beams.filter((bm) => !bm.gone);
};
