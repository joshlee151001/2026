// ===== 효과 (폭발 조각, 점수 글씨, 화면 번쩍 · 흔들림) =====
// 게임 진행에는 영향 없음. 그래픽 작업 때 모양만 바꾸면 됨.
G.fx = {
  explode(game, x, y, size = 'small', color = '#ffcc66') {
    const n = size === 'big' ? 28 : size === 'mid' ? 16 : 8;
    const spd = size === 'big' ? 6 : size === 'mid' ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = G.U.rand(0.5, spd);
      const life = G.U.rand(20, 45);
      game.parts.push({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, color });
    }
    const R = size === 'big' ? 70 : size === 'mid' ? 40 : 22;
    game.parts.push({ kind: 'ring', x, y, r: 4, R, life: 20, max: 20, color: '#fff' });
  },

  // 총알이 지워질 때 작은 반짝
  spark(game, x, y) {
    game.parts.push({ kind: 'spark', x, y, vx: G.U.rand(-1, 1), vy: G.U.rand(-1, 1), life: 15, max: 15, color: '#aef' });
  },

  text(game, x, y, str, color = '#fff', size = 14) {
    game.parts.push({ kind: 'text', x, y, vx: 0, vy: -0.7, str, life: 50, max: 50, color, size });
  },

  flash(game, a = 1) { game.flashA = Math.max(game.flashA, a); },
  shake(game, n) { game.shake = Math.max(game.shake, n); },

  update(game) {
    for (const p of game.parts) {
      p.life--;
      if (p.kind === 'ring') p.r += (p.R - p.r) * 0.2;
      else { p.x += p.vx; p.y += p.vy; p.vx *= 0.96; p.vy *= 0.96; }
    }
    game.parts = game.parts.filter((p) => p.life > 0);
    if (game.flashA > 0) game.flashA = Math.max(0, game.flashA - 0.04);
    if (game.shake > 0) game.shake = Math.max(0, game.shake - 1);
  },
};
