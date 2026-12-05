// ===== 적 (작은 적들) =====
// 종류별 기본값. 스테이지에서 G.spawnEnemy(game, '종류', {옵션}) 으로 부름.
G.ENEMY_TYPES = {
  zako:    { hp: 4,  r: 13, score: 100 },   // 그냥 내려오는 작은 적
  swoop:   { hp: 5,  r: 13, score: 150 },   // 내려오다가 옆으로 휘는 적
  shooter: { hp: 14, r: 16, score: 300 },   // 멈춰서 총 쏘고 가는 적
  big:     { hp: 90, r: 34, score: 2000 },  // 큰 적 (총알 많이 쏨, 메달 떨굼)
  heli:    { hp: 18, r: 16, score: 500 },   // 헬기: 멈춰서 옆으로 왔다갔다, 3연발
  jet:     { hp: 6,  r: 14, score: 250 },   // 제트기: 빠르게 대각선으로 지나감
  drone:   { hp: 3,  r: 10, score: 120 },   // 드론: 물결처럼 흔들리며 내려옴
  // 땅 위의 적: 땅과 같이 내려옴. 몸에 부딪혀도 안 죽음 (총알만 조심)
  tank:    { hp: 10, r: 14, score: 400, ground: true },   // 탱크: 조금씩 움직이며 조준 사격
  turret:  { hp: 40, r: 18, score: 800, ground: true },   // 포대: 가만히 3갈래 사격
};

// 옵션: x, y, vx, vy, drop('P'|'B'|'M'), shootAt(쏘는 프레임), dir(swoop 방향), stopY, stay ...
G.spawnEnemy = (game, type, o = {}) => {
  const T = G.ENEMY_TYPES[type];
  const e = {
    type, o,
    x: o.x, y: o.y ?? -30,
    vx: o.vx ?? 0, vy: o.vy ?? 2.5,
    hp: T.hp, maxHp: T.hp, r: T.r, score: T.score, ground: !!T.ground, ang: Math.PI / 2,
    drop: o.drop || null,
    t: 0, flash: 0, dead: false,
  };
  game.enemies.push(e);
  return e;
};

// 화면 아래쪽 너무 가까이선 안 쏨 (피할 틈 없는 총알 방지)
const canFire = (e) => e.y > 10 && e.y < G.CFG.H - 200;

G.ENEMY_AI = {
  zako(e, game) {
    e.x += e.vx; e.y += e.vy;
    if (e.o.shootAt && e.t === e.o.shootAt && canFire(e)) G.eShot(game, e.x, e.y, G.aim(game, e.x, e.y), 3.5);
  },

  swoop(e, game) {
    const turnY = e.o.turnY ?? 220, dir = e.o.dir ?? 1;
    if (e.y < turnY) { e.y += e.vy; }
    else {
      if (!e.turned) {
        e.turned = true;
        if (canFire(e)) G.eShot(game, e.x, e.y, G.aim(game, e.x, e.y), 3.5);
      }
      e.vx = G.U.clamp(e.vx + 0.15 * dir, -4.5, 4.5);
      e.vy = Math.max(e.vy - 0.05, -1);
      e.x += e.vx; e.y += e.vy;
    }
  },

  shooter(e, game) {
    const stopY = e.o.stopY ?? 160, wait = e.o.stay ?? 150;
    if (!e.stopT) {
      e.y += Math.max(0.6, (stopY - e.y) * 0.05);
      if (e.y >= stopY - 2) e.stopT = e.t;
    } else if (e.t - e.stopT < wait) {
      const k = e.t - e.stopT;
      if (k % 50 === 20 && canFire(e)) G.fan(game, e.x, e.y, G.aim(game, e.x, e.y), 3, 0.25, 3.2);
    } else {
      e.y += 2;                                    // 떠나기
    }
  },

  big(e, game) {
    const stopY = e.o.stopY ?? 130, stay = e.o.stay ?? 600;
    if (!e.stopT) {
      e.y += Math.max(0.5, (stopY - e.y) * 0.03);
      if (e.y >= stopY - 2) { e.stopT = e.t; e.cx = e.x; }
    } else if (e.t - e.stopT < stay) {
      const k = e.t - e.stopT;
      e.x = e.cx + Math.sin(k * 0.02) * 60;
      if (k % 80 === 30 && canFire(e)) G.ring(game, e.x, e.y, 12, 2.4, k * 0.1);
      if (k % 80 === 70 && canFire(e)) G.fan(game, e.x, e.y + 20, G.aim(game, e.x, e.y), 5, 0.18, 3.4);
    } else {
      e.y -= 1.5;                                  // 위로 도망
    }
  },

  heli(e, game) {
    const stopY = e.o.stopY ?? 150, stay = e.o.stay ?? 320;
    if (!e.stopT) {
      e.y += Math.max(0.8, (stopY - e.y) * 0.05);
      if (e.y >= stopY - 2) { e.stopT = e.t; e.cx = e.x; }
    } else if (e.t - e.stopT < stay) {
      const k = e.t - e.stopT;
      e.x = e.cx + Math.sin(k * 0.03) * 50;
      if (k % 80 === 20 || k % 80 === 28 || k % 80 === 36) if (canFire(e)) G.eShot(game, e.x, e.y + 10, G.aim(game, e.x, e.y), 3.4);
    } else {
      e.y -= 1.6; e.x += (e.x < 240 ? -1 : 1);
    }
  },

  jet(e, game) {
    e.x += e.vx; e.y += e.vy;
    if (!e.shot && e.y > (e.o.fireY ?? 180)) { e.shot = true; if (canFire(e)) G.eShot(game, e.x, e.y, G.aim(game, e.x, e.y), 4); }
  },

  drone(e, game) {
    if (e.bx === undefined) e.bx = e.x;
    e.y += e.vy;
    e.x = e.bx + Math.sin(e.t * 0.06 + (e.o.ph || 0)) * (e.o.amp ?? 60);
    if (e.o.shootAt && e.t === e.o.shootAt && canFire(e)) G.eShot(game, e.x, e.y, G.aim(game, e.x, e.y), 3);
  },

  tank(e, game) {
    e.y += G.CFG.SCROLL_GROUND;
    e.x += e.vx;
    e.ang = G.aim(game, e.x, e.y);                 // 포신이 플레이어를 따라감
    if (e.t % 100 === 50 && canFire(e)) G.eShot(game, e.x, e.y, e.ang, 3);
  },

  turret(e, game) {
    e.y += G.CFG.SCROLL_GROUND;
    e.ang = G.aim(game, e.x, e.y);
    if (e.t % 90 === 45 && canFire(e)) G.fan(game, e.x, e.y, e.ang, 3, 0.3, 3);
  },
};

G.updateEnemies = (game) => {
  for (const e of game.enemies) {
    e.t++;
    if (e.flash > 0) e.flash--;
    G.ENEMY_AI[e.type](e, game);
    // 화면에 들어온 뒤 밖으로 나가면 사라짐
    if (e.t > 90 && G.U.offscreen(e, 60)) e.gone = true;
  }
  game.enemies = game.enemies.filter((e) => !e.dead && !e.gone);
};

G.damageEnemy = (game, e, dmg) => {
  if (e.dead) return;
  e.hp -= dmg;
  e.flash = 3;
  if (e.hp > 0) { G.sfx.play('hit'); return; }

  e.dead = true;
  G.addScore(game, e.score, e.x, e.y);
  const big = e.type === 'big';
  G.fx.explode(game, e.x, e.y, big ? 'big' : e.type === 'shooter' || e.type === 'turret' ? 'mid' : 'small');
  if (big) { G.fx.shake(game, 10); G.sfx.play('bigboom'); } else G.sfx.play('boom');
  if (e.drop) G.spawnItem(game, e.drop, e.x, e.y);
  if (big) for (let i = 0; i < 4; i++) G.spawnItem(game, 'M', e.x, e.y);
  if (big && Math.random() < 0.35) G.spawnItem(game, 'H', e.x, e.y);   // 큰 적은 가끔 체력 회복도
};
