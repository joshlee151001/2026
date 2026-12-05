// ===== 아이템 =====
//   P : 무기 1단계 업. 화면 안에서 튕겨 다니다가 시간이 지나면 아래로 빠져나감
//   B : 폭탄 +1. 천천히 떨어짐
//   H : 체력 +1칸. 천천히 떨어짐
//   M : 점수 메달. 반짝일 때 먹으면 점수가 큼
G.spawnItem = (game, kind, x, y) => {
  const it = { kind, x, y, r: 12, t: 0, vx: 0, vy: 0 };
  if (kind === 'P') { it.vx = (Math.random() < 0.5 ? -1 : 1) * 1.6; it.vy = -1.6; }
  else if (kind === 'B' || kind === 'H') { it.vy = 1.1; }
  else { it.vx = G.U.rand(-1.2, 1.2); it.vy = G.U.rand(-2, -0.5); }
  game.items.push(it);
};

G.medalShiny = (it) => Math.floor(it.t / 20) % 3 === 0;

G.updateItems = (game) => {
  const { W, H, ITEM_P_TIME } = G.CFG;
  for (const it of game.items) {
    it.t++;
    if (it.kind === 'P') {
      it.x += it.vx; it.y += it.vy;
      if (it.t < ITEM_P_TIME) {                     // 벽에 튕기기
        if (it.x < 16 || it.x > W - 16) it.vx *= -1;
        if (it.y < 16 && it.vy < 0) it.vy *= -1;
        if (it.y > H - 16 && it.vy > 0) it.vy *= -1;
      }
    } else if (it.kind === 'B' || it.kind === 'H') {
      it.y += it.vy;
    } else {                                        // 메달: 튀어 올랐다가 떨어짐
      it.vy = Math.min(it.vy + 0.05, 1.4);
      it.vx *= 0.98;
      it.x += it.vx; it.y += it.vy;
    }
  }
  game.items = game.items.filter((it) => !it.gone && it.y < H + 30 && it.x > -30 && it.x < W + 30);
};

// 플레이어가 아이템을 먹었을 때
G.collectItem = (game, p, it) => {
  const C = G.CFG;
  it.gone = true;
  if (it.kind === 'P') {
    if (p.power < C.POWER_MAX) {
      p.power++;
      G.fx.text(game, p.x, p.y - 30, p.power === C.POWER_MAX ? 'MAX POWER!' : 'POWER UP', '#ff8a80');
      G.sfx.play('power');
    } else {
      G.addScore(game, C.POWER_MAX_BONUS, it.x, it.y);
      G.sfx.play('item');
    }
  } else if (it.kind === 'H') {                       // 체력 회복
    if (p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + C.HEAL_ITEM);
      G.fx.text(game, p.x, p.y - 30, '체력 +1', '#69f0ae');
      G.sfx.play('heal');
    } else {
      G.addScore(game, 1000, it.x, it.y);
      G.sfx.play('item');
    }
  } else if (it.kind === 'B') {
    if (p.bombs < C.BOMB_MAX) {
      p.bombs++;
      G.fx.text(game, p.x, p.y - 30, 'BOMB +1', '#b9f6ca');
    } else {
      G.addScore(game, C.BOMB_MAX_BONUS, it.x, it.y);
    }
    G.sfx.play('item');
  } else {
    G.addScore(game, G.medalShiny(it) ? C.MEDAL_HIGH : C.MEDAL_LOW, it.x, it.y);
    game.medals = (game.medals || 0) + 1;                // 메달 수 = 코인
    G.sfx.play('item');
  }
};
