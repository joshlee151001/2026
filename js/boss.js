// ===== 보스 =====
// 단계(phase):
//   0 등장 (무적)  →  1 1단계 공격  →  2 변신 중 (무적, 총알 삭제)
//   →  3 2단계 공격 (더 빠르고 세짐)  →  4 터지는 중  →  dead
// 체력이 반(50%) 아래로 떨어지면 변신함.
// 보스마다 움직임 · 공격은 아래 G.BOSS_AI 에 따로 있음 (stage.js 의 boss.ai 로 고름).
G.BOSS_AI = {
  // STAGE 1: 강철 요새 (하늘을 나는 요새)
  fortress: {
    p1(b, game, k) {
      const W = G.CFG.W;
      b.x = W / 2 + Math.sin(k * 0.012) * 130;
      const c = k % 360;
      if (c < 180 && c % 45 === 0) G.fan(game, b.x, b.y + 30, G.aim(game, b.x, b.y), 5, 0.2, 3.5);
      if (c >= 200 && c < 340 && c % 35 === 0) G.ring(game, b.x, b.y, 14, 2.6, c * 0.05);
      if (k % 90 === 60) for (const sx of [-60, 60]) G.eShot(game, b.x + sx, b.y + 10, G.aim(game, b.x + sx, b.y), 4);
    },
    p2(b, game, k) {
      const W = G.CFG.W;
      b.x = W / 2 + Math.sin(k * 0.02) * 150;
      b.y = 150 + Math.sin(k * 0.031) * 30;
      if (k % 5 === 0) { b.spin += 0.21; G.ring(game, b.x, b.y, 3, 2.6, b.spin); }   // 빙글빙글
      if (k % 80 === 40) G.fan(game, b.x, b.y + 30, G.aim(game, b.x, b.y), 3, 0.15, 4.5);
    },
  },

  // STAGE 2: 강철 전함 (바다 위 배 — 땅 적처럼 몸에 부딪혀도 안 죽음)
  ship: {
    p1(b, game, k) {
      const W = G.CFG.W;
      b.x = W / 2 + Math.sin(k * 0.008) * 90;
      const c = k % 240;
      const bowY = b.y + b.ry - 10;                                   // 뱃머리
      if (c < 64 && c % 8 === 0) G.eShot(game, b.x, bowY, G.aim(game, b.x, bowY), 4.2);   // 연사
      if (c === 140 || c === 200) {
        for (const [sx, sy] of [[-36, -50], [36, -50], [-36, 30], [36, 30]]) {
          G.fan(game, b.x + sx, b.y + sy, G.aim(game, b.x + sx, b.y + sy), 3, 0.3, 3);
        }
      }
      if (k % 120 === 60) G.ring(game, b.x, b.y, 10, 2.2, k * 0.03);
    },
    p2(b, game, k) {
      const W = G.CFG.W;
      b.x = W / 2 + Math.sin(k * 0.015) * 120;
      if (k % 6 === 0) {                                              // 반대로 도는 소용돌이 두 개
        b.spin += 0.17;
        G.ring(game, b.x, b.y, 2, 2.6, b.spin);
        G.ring(game, b.x, b.y, 2, 2.6, -b.spin);
      }
      if (k % 90 === 45) G.fan(game, b.x, b.y + b.ry - 10, G.aim(game, b.x, b.y), 5, 0.12, 4.5);
    },
  },
};

G.Boss = class {
  constructor(def) {
    this.def = def;                  // stage.js 의 boss: { name, ai, shape, hp, score, color, color2, ... }
    this.x = G.CFG.W / 2;
    this.rx = def.rx || 80; this.ry = def.ry || 40;   // 몸 크기 (타원)
    this.y = -this.ry - 60;
    this.r = 0;
    this.maxHp = def.hp;
    this.hp = def.hp;
    this.phase = 0;
    this.t = 0;                      // 전체 시간
    this.pt = 0;                     // 지금 단계 시간
    this.flash = 0;
    this.spin = 0;
    this.dead = false;
  }

  hittable() { return this.phase === 1 || this.phase === 3; }

  setPhase(p) { this.phase = p; this.pt = 0; }

  update(game) {
    this.t++; this.pt++;
    if (this.flash > 0) this.flash--;
    const W = G.CFG.W, k = this.pt, AI = G.BOSS_AI[this.def.ai];

    if (this.phase === 0) {                                     // 등장
      this.y += ((this.def.y || 150) - this.y) * 0.03;
      if (k > 150) this.setPhase(1);

    } else if (this.phase === 1) {
      AI.p1(this, game, k);

    } else if (this.phase === 2) {                              // 변신 중
      if (k % 10 === 0) {
        G.fx.explode(game, this.x + G.U.rand(-this.rx, this.rx), this.y + G.U.rand(-this.ry, this.ry), 'mid');
        G.sfx.play('boom');
      }
      this.x += (W / 2 - this.x) * 0.05;
      if (k >= 100) {
        this.rx *= 1.12; this.ry *= 1.12;                       // 조금 커짐
        G.fx.flash(game, 0.8);
        G.sfx.play('bigboom');
        this.setPhase(3);
      }

    } else if (this.phase === 3) {
      AI.p2(this, game, k);

    } else if (this.phase === 4) {                              // 터지는 중
      if (k % 6 === 0) {
        G.fx.explode(game, this.x + G.U.rand(-this.rx, this.rx), this.y + G.U.rand(-this.ry, this.ry), k % 18 === 0 ? 'big' : 'mid');
        G.sfx.play('boom');
      }
      this.y += 0.4;
      if (k >= 150) {
        G.fx.explode(game, this.x, this.y, 'big');
        G.fx.explode(game, this.x, this.y, 'big', '#fff');
        G.fx.flash(game, 1);
        G.fx.shake(game, 25);
        G.sfx.play('bigboom');
        for (let i = 0; i < 8; i++) G.spawnItem(game, 'M', this.x, this.y);
        this.dead = true;
      }
    }
  }

  // 총알이 몸에 닿았는지
  touches(o) { return this.phase !== 4 && G.U.hitEllipse(o, this.x, this.y, this.rx, this.ry); }

  // 플레이어 몸이 부딪혔는지 (배 같은 땅 보스는 안 부딪힘)
  rams(p) { return !this.def.ground && this.touches(p); }

  damage(game, d) {
    if (!this.hittable()) return;
    this.hp -= d;
    this.flash = 2;
    if (this.phase === 1 && this.hp <= this.maxHp * 0.5) {    // 변신!
      this.hp = this.maxHp * 0.5;
      G.clearEnemyBullets(game);
      G.fx.shake(game, 15);
      G.sfx.play('bigboom');
      this.setPhase(2);
    } else if (this.phase === 3 && this.hp <= 0) {             // 격파!
      this.hp = 0;
      G.clearEnemyBullets(game);
      G.addScore(game, this.def.score, this.x, this.y);
      this.setPhase(4);
    }
  }
};
