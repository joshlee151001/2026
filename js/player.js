// ===== 플레이어 비행기 (1P, 2P) =====
G.Player = class {
  constructor(n, planeIdx) {
    const C = G.CFG;
    this.n = n;                       // 1 또는 2
    this.plane = G.PLANES[planeIdx];
    this.color = n === 2 && this.plane.color2 ? this.plane.color2 : this.plane.color;   // 1P · 2P 색
    // 상점 강화 적용
    const id = this.plane.id, lv = (st) => G.save.level(id, st);
    this.dmgMul = 1 + C.UP_ATK * lv('atk');
    this.speed = this.plane.speed * (1 + C.UP_SPD * lv('spd'));
    this.chargeTime = Math.round(C.CHARGE_TIME * (1 - C.UP_CHG * lv('chg')));
    this.maxHp = this.plane.hp + C.UP_HP * lv('hp');   // 체력 칸 수
    this.hp = this.maxHp;
    this.hurtT = 0;                                    // 맞았을 때 빨갛게 번쩍
    this.lives = C.LIVES;
    this.bombs = C.BOMB_START;
    this.power = 1;
    this.r = C.PLAYER_HIT_R;
    this.alive = false;
    this.out = false;                 // 목숨 다 씀
    this.respawn = 0;
    this.cool = 0;
    this.subCool = 0;
    this.charge = 0;                  // 차지 게이지 (CHARGE_TIME 이면 가득)
    this.tilt = 0;
    this.spawn();
  }

  startX() { return this.n === 1 ? G.CFG.W * 0.33 : G.CFG.W * 0.67; }

  spawn() {
    const C = G.CFG;
    this.alive = true;
    this.x = this.startX();
    this.y = C.H - 70;
    this.inv = C.RESPAWN_INV;
    this.charge = 0;
    this.hp = this.maxHp;
    this.bombs = Math.max(this.bombs, C.BOMB_START);   // 1945 처럼 폭탄은 기본 개수로 다시 채움
  }

  update(game) {
    if (this.out) return;
    if (!this.alive) {
      if (--this.respawn <= 0) this.spawn();
      return;
    }
    const C = G.CFG, I = G.input, sp = this.speed;
    let dx = 0, dy = 0;
    if (I.p(this.n, 'left')) dx--;
    if (I.p(this.n, 'right')) dx++;
    if (I.p(this.n, 'up')) dy--;
    if (I.p(this.n, 'down')) dy++;
    if (dx && dy) { dx *= 0.7071; dy *= 0.7071; }     // 대각선도 같은 속도
    const t = G.touch.take(this.n, sp * 2.5);          // 터치로 끈 만큼 (빠른 비행기는 더 빨리 따라옴)
    this.x = G.U.clamp(this.x + dx * sp + t.dx, 14, C.W - 14);
    this.y = G.U.clamp(this.y + dy * sp + t.dy, 20, C.H - 20);
    this.tilt = dx || G.U.clamp(t.dx / sp, -1, 1);

    if (this.inv > 0) this.inv--;
    if (this.hurtT > 0) this.hurtT--;
    if (this.cool > 0) this.cool--;
    if (this.subCool > 0) this.subCool--;
    if (game.phase === 'story') return;               // 대화 중엔 못 쏨

    // 총 · 차지샷
    //  - 총을 안 쏘고 있으면 차지가 모임 (1.5초)
    //  - 가득 찼을 때 총을 누르면 → 차지샷
    //  - 꾹 누르고 있으면 → 보통 총 (차지는 0으로)
    if (I.pp(this.n, 'fire') && this.charge >= this.chargeTime) {
      G.chargeAttack(game, this);
      this.charge = 0;
      this.cool = 15;
    } else if (I.p(this.n, 'fire')) {
      this.charge = 0;
      if (this.cool <= 0) { this.shoot(game); this.cool = this.plane.rate; }
      if (this.power >= C.HOMING_FROM && this.subCool <= 0) {
        G.launchHoming(game, this);
        this.subCool = C.HOMING_RATE[this.power] || 24;
      }
    } else if (this.charge < this.chargeTime) {
      if (++this.charge === this.chargeTime) G.sfx.play('charge');
    }

    if (I.pp(this.n, 'bomb')) this.useBomb(game);
    if (I.pp(this.n, 'give')) G.giveLife(game, this);
  }

  shoot(game) {
    const spd = G.CFG.P_BULLET_SPEED;
    for (const s of this.plane.shots(this.power)) {
      const a = G.U.deg(s.a);
      game.pBullets.push({
        x: this.x + s.x, y: this.y - 14 + s.y,
        vx: Math.sin(a) * spd, vy: -Math.cos(a) * spd,
        a, dmg: s.dmg * this.dmgMul, w: s.w, h: s.h, r: Math.max(4, s.w / 2 + 2),
        owner: this.n, color: this.color, kind: this.plane.shotKind,
      });
    }
    G.sfx.play('shot');
  }

  useBomb(game) {
    const C = G.CFG, b = game.bomb;
    if (this.bombs <= 0) return;
    if (b.time > 0) {
      // 상대가 폭탄을 쓴 지 0.5초 안이면 → 합체 폭탄!
      if (!b.combo && b.owner !== this.n && b.max - b.time <= C.COMBO_WINDOW) {
        this.bombs--;
        this.inv = Math.max(this.inv, C.COMBO_TIME);
        G.comboBomb(game, this);
      }
      return;                                         // 아니면 아낌 (낭비 방지)
    }
    this.bombs--;
    this.inv = Math.max(this.inv, C.BOMB_TIME);
    G.bombBlast(game, this);
  }

  canBeHit() {
    return this.alive && this.inv <= 0 && !G.CFG.DEBUG_GOD;
  }

  // 맞음: 체력 1칸 줄고 잠깐 무적. 체력이 0 이면 폭발 (목숨 -1)
  hurt(game, dmg = 1) {
    if (!this.canBeHit()) return;
    this.hp -= dmg;
    if (this.hp <= 0) { this.hp = 0; this.die(game); return; }
    this.inv = G.CFG.HIT_INV;
    this.hurtT = 20;
    G.fx.explode(game, this.x, this.y, 'small', '#ff5252');
    G.fx.shake(game, 6);
    G.sfx.play('hurt');
  }

  die(game) {
    this.alive = false;
    G.fx.explode(game, this.x, this.y, 'big', this.color);
    G.fx.shake(game, 12);
    G.sfx.play('die');
    this.lives--;
    this.charge = 0;
    // 무기 1단계 잃고, 잃은 만큼 P 아이템을 흘림 (다시 주울 수 있음)
    if (this.power > 1) {
      this.power--;
      G.spawnItem(game, 'P', this.x, this.y);
    }
    if (this.lives <= 0) this.out = true;
    else this.respawn = G.CFG.RESPAWN_DELAY;
  }

  // 다 죽은 사람을 다시 살리기 (목숨 주기 · 목숨 보너스)
  revive() {
    this.out = false;
    this.lives = 1;
    this.hp = this.maxHp;
    this.power = 1;
    this.alive = false;
    this.respawn = 1;      // 다음 프레임에 나옴 (무적으로)
  }
};

// ===== 목숨 주기 =====
// 상대가 목숨을 다 썼을 때, 내 목숨이 2개 이상이면 1개를 줘서 다시 참가시킴
G.giveLife = (game, p) => {
  const mate = game.players.find((q) => q !== p);
  if (!mate || !mate.out || !p.alive || p.lives < 2) return;
  p.lives--;
  mate.revive();
  G.fx.text(game, p.x, p.y - 40, `${mate.n}P 에게 목숨 주기!`, '#69f0ae');
  G.sfx.play('give');
};

// ===== 비장의 무기 (폭탄) =====
// 쓰는 즉시: 화면의 적 총알 전부 삭제 + 화면 안 적 전부에 데미지 + 쓴 사람 무적
// 지속 시간 동안: 새로 생기는 적 총알도 계속 지우고, 적에게 계속 데미지
// 모양 · 이름은 비행기마다 다름 (planes.js 의 bomb, 그림은 draw.js)
G.bombBlast = (game, p) => {
  const C = G.CFG;
  game.bomb = {
    time: C.BOMB_TIME, max: C.BOMB_TIME, owner: p.n, x: p.x, y: p.y,
    kind: p.plane.bomb.kind, name: p.plane.bomb.name, combo: false, mul: 1, color: p.color,
  };
  G.clearEnemyBullets(game);
  hitAll(game, C.BOMB_HIT);
  G.fx.flash(game, 1);
  G.fx.shake(game, 20);
  G.sfx.play('bomb');
};

// 합체 폭탄: 지금 터지는 폭탄을 더 세고 길게 바꿈
G.comboBomb = (game, p) => {
  const C = G.CFG, b = game.bomb;
  Object.assign(b, {
    time: C.COMBO_TIME, max: C.COMBO_TIME, combo: true, mul: 2,
    kind: G.COMBO_BOMB.kind, name: G.COMBO_BOMB.name,
  });
  for (const q of game.players) if (q.alive) q.inv = Math.max(q.inv, C.COMBO_TIME);
  G.clearEnemyBullets(game);
  hitAll(game, C.BOMB_HIT * C.COMBO_MUL);
  G.fx.flash(game, 1);
  G.fx.shake(game, 30);
  G.sfx.play('combo');
};

function hitAll(game, dmg) {
  for (const e of game.enemies) if (G.U.onscreen(e)) G.damageEnemy(game, e, dmg);
  if (game.boss) game.boss.damage(game, dmg);
}

G.updateBomb = (game) => {
  const b = game.bomb;
  if (b.time <= 0) return;
  b.time--;
  const owner = game.players.find((q) => q.n === b.owner);
  if (owner && owner.alive) { b.x = owner.x; b.y = owner.y; }
  if (game.eBullets.length) G.clearEnemyBullets(game);
  hitAll(game, G.CFG.BOMB_DPS * b.mul);

  // 터지는 효과 (모양마다 다름)
  const { W, H } = G.CFG, k = b.max - b.time, R = G.U.rand;
  if (b.kind === 'storm' && k % 3 === 0) G.fx.explode(game, R(20, W - 20), R(40, H * 0.7), 'small', '#81d4fa');
  if (b.kind === 'thunder' && k % 6 === 0) {
    G.fx.explode(game, b.x + R(-20, 20), R(0, H), 'small', '#e1f5fe');
    G.fx.explode(game, R(0, W), b.y + R(-20, 20), 'small', '#e1f5fe');
  }
  if (b.kind === 'mega' && k % 20 === 0) game.parts.push({ kind: 'ring', x: b.x, y: b.y, r: 20, R: 600, life: 40, max: 40, color: '#ffcc80' });
  if (b.kind === 'phoenix' && k % 3 === 0) {                     // 불새가 아래에서 위로 휩쓸며 지나감
    const by = H - k * 7;
    G.fx.explode(game, R(20, W - 20), by + R(-30, 30), 'small');
  }
  if (b.kind === 'autoGuns' && k % 3 === 0) {                   // T-대형 자동 총: 화면 아래 총 8개가 난사
    const owner2 = game.players.find((q) => q.n === b.owner), dm = owner2 ? owner2.dmgMul : 1;
    for (let i = 0; i < 8; i++) {
      const gx = 30 + i * 60, a = G.U.deg(R(-12, 12));
      game.pBullets.push({ x: gx, y: H - 30, vx: Math.sin(a) * 16, vy: -Math.cos(a) * 16, a, dmg: 3 * dm * b.mul, w: 6, h: 18, r: 6, owner: b.owner, color: b.color, kind: 'chunk' });
    }
    if (k % 9 === 0) G.sfx.play('shot');
  }
  if (b.kind === 'aiDrones') {                                   // T-AI 드론: 드론마다 랜덤 적에게 날아가 처치
    if (!b.drones) b.drones = Array.from({ length: 8 }, (_, i) => ({ x: b.x, y: b.y, a: i * Math.PI / 4, t: null, cool: i * 3 }));
    for (const d of b.drones) {
      if (!d.t || d.t.dead || (d.t.hittable && !d.t.hittable())) d.t = G.randomTarget(game);
      const tx = d.t ? d.t.x : b.x + Math.cos(d.a + k * 0.1) * 60, ty = d.t ? d.t.y : b.y - 60 + Math.sin(d.a + k * 0.1) * 30;
      d.x += (tx - d.x) * 0.12; d.y += (ty - d.y) * 0.12;
      if (d.cool > 0) d.cool--;
      if (d.t && d.cool <= 0 && (d.x - tx) ** 2 + (d.y - ty) ** 2 < 40 ** 2) {     // 가까우면 공격
        d.cool = 8; d.zap = 6;
        if (d.t === game.boss) game.boss.damage(game, 6 * b.mul); else G.damageEnemy(game, d.t, 30 * b.mul);
        G.fx.explode(game, tx + R(-6, 6), ty + R(-6, 6), 'small', b.color);
        if (d.t.dead) d.t = null;
      }
      if (d.zap > 0) d.zap--;
    }
  }
  if (b.kind === 'tstrike' && k < 60 && k % 6 === 0) {                 // T-스트라이크: 화면 곳곳 큰 폭발
    for (let i = 0; i < 3; i++) G.fx.explode(game, R(30, W - 30), R(30, H * 0.8), 'mid', b.color);
  }
  if (b.kind === 'drones' && k % 4 === 0) G.fx.explode(game, R(20, W - 20), R(20, H * 0.75), 'small', '#fff59d');
  if (b.kind === 'carpet' && k % 5 === 0) {                      // 위에서 아래로 폭발 줄
    const y = (k / b.max) * H;
    for (let x = 40; x < W; x += 80) G.fx.explode(game, x + R(-15, 15), y + R(-10, 10), 'mid');
    if (k % 15 === 0) G.sfx.play('boom');
  }
  if (b.kind === 'blackhole') {                                  // 적을 가운데로 끌어당김
    for (const e of game.enemies) if (!e.ground && !e.dead) { e.x += (W / 2 - e.x) * 0.03; e.y += (H * 0.4 - e.y) * 0.03; }
    if (k % 6 === 0) game.parts.push({ kind: 'ring', x: W / 2, y: H * 0.4, r: 260, R: 0, life: 30, max: 30, color: '#b388ff' });
  }
  if (b.kind === 'aurora' && k % 4 === 0) G.fx.explode(game, R(0, W), R(0, H * 0.8), 'small', `hsl(${R(120, 300)},100%,75%)`);
  if (b.kind === 'combo' && k % 4 === 0) {
    G.fx.explode(game, R(20, W - 20), R(20, H - 100), 'mid', `hsl(${(k * 12) % 360},100%,70%)`);
    if (k % 30 === 0) G.fx.flash(game, 0.5);
  }
};
