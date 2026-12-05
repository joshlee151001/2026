// ===== 총알 =====
// 내 총알 = game.pBullets, 적 총알 = game.eBullets

// 적 총알 하나 쏘기 (ang = 라디안 각도, 0 = 오른쪽, PI/2 = 아래)
G.eShot = (game, x, y, ang, spd, r = 5) => {
  if (game.bomb.time > 0) return;               // 폭탄 중엔 적이 못 쏨
  game.eBullets.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r });
};

// 가장 가까운 살아 있는 플레이어 쪽 각도 (없으면 아래쪽)
G.aim = (game, x, y) => {
  let best = null, bd = Infinity;
  for (const p of game.players) {
    if (!p.alive) continue;
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bd) { bd = d; best = p; }
  }
  return best ? Math.atan2(best.y - y, best.x - x) : Math.PI / 2;
};

// 부채꼴: n 발을 spread(라디안) 간격으로
G.fan = (game, x, y, base, n, spread, spd, r) => {
  for (let i = 0; i < n; i++) G.eShot(game, x, y, base + (i - (n - 1) / 2) * spread, spd, r);
};

// 동그랗게 n 발
G.ring = (game, x, y, n, spd, off = 0, r) => {
  for (let i = 0; i < n; i++) G.eShot(game, x, y, off + (i / n) * Math.PI * 2, spd, r);
};

// 화면의 적 총알 전부 지우기 (폭탄, 보스 변신 · 격파 때)
G.clearEnemyBullets = (game) => {
  for (const b of game.eBullets) G.fx.spark(game, b.x, b.y);
  game.eBullets.length = 0;
};

G.updateBullets = (game) => {
  for (const b of game.pBullets) {
    if (b.kind === 'homing') G.steerHoming(game, b);
    else if (b.kind === 'bigmissile') {
      b.vy = Math.max(b.vy - 0.25, -12);                // 점점 빨라짐
      if (b.y < 70 && !b.gone) { b.gone = true; G.blast(game, b.x, b.y, 110, b.blastDmg); }
    }
    b.x += b.vx; b.y += b.vy;
  }
  for (const b of game.eBullets) { b.x += b.vx; b.y += b.vy; }
  game.pBullets = game.pBullets.filter((b) => !b.gone && !G.U.offscreen(b, 30));
  game.eBullets = game.eBullets.filter((b) => !b.gone && !G.U.offscreen(b, 30));
};
