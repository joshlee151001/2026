// ===== 홈 (격납고): 출격 · 비행기 상점 · 비교 · 강화 · 랭킹 =====
// 키보드: 1P · 2P 누구나. 위아래(또는 좌우) = 고르기, 총 = 결정, 폭탄 / Esc = 뒤로
// 마우스 · 터치: 버튼을 바로 누르면 됨 (ui.js)
G.home = (function () {
  const MENU = [
    { id: 'sortie', label: '출격!', desc: '고른 비행기로 출발 · 챕터 고르기', icon: '✈' },
    { id: 'shop', label: '비행기', desc: '1P · 2P 비행기 고르기 · 사기 · 비교', icon: '🛒' },
    { id: 'up', label: '강화', desc: '공격력 · 속도 · 차지 · 체력 올리기', icon: '⬆' },
    { id: 'rank', label: '랭킹', desc: 'TOP 10 기록 보기', icon: '🏆' },
    { id: 'title', label: '처음 화면', desc: '타이틀로', icon: '⌂' },
  ];
  const st = { page: 'menu', i: 0, plane: 0, stat: 0, confirm: false, msg: '', msgT: 0, cmp: 0, anim: 0 };
  const any = (I, act) => I.pp(1, act) || I.pp(2, act);
  const say = (m) => { st.msg = m; st.msgT = 150; };
  const go = (page) => { st.page = page; st.anim = 0; st.confirm = false; };

  function cycleOwned(dir) {
    const own = G.save.ownedIndexes();
    const k = own.indexOf(st.plane);
    st.plane = own[(k + dir + own.length) % own.length];
  }

  // ----- 할 일 (키보드 · 버튼 같이 씀) -----
  function openMenu(i, by = 1) {
    const m = MENU[i].id;
    G.sfx.play('power');
    if (m === 'sortie') return { go: 'select', player: by };
    if (m === 'title') return { go: 'title' };
    go(m); st.stat = 0;
    if (m === 'shop' || m === 'up') st.plane = G.save.selected(by);   // 지금 고른 비행기부터 보여 줌
    if (m === 'up' && !G.save.owns(G.PLANES[st.plane].id)) st.plane = G.save.ownedIndexes()[0];
    return null;
  }

  // 가진 비행기 = n P 비행기로 고르기 (다음 출격 때 이 비행기로 나감)
  function pick(n) {
    const p = G.PLANES[st.plane];
    if (G.save.selected(n) === st.plane) { say(`이미 ${n}P 비행기예요`); return; }
    G.save.select(n, st.plane);
    say(`${n}P 비행기 = ${p.name}!`); G.sfx.play('power');
  }

  function buy(by = 1) {
    const p = G.PLANES[st.plane], price = G.save.price(p.id);
    if (G.save.owns(p.id)) pick(by);
    else if (G.save.coins < price) { say(`코인이 ${(price - G.save.coins).toLocaleString()} 부족해요`); G.sfx.play('pause'); }
    else if (!st.confirm) { st.confirm = true; say('한 번 더 누르면 구매!'); G.sfx.play('select'); }
    else { G.save.buyPlane(p.id); G.save.select(by, st.plane); st.confirm = false; say(`${p.name} 구매 완료! ${by}P 비행기로 골랐어요`); G.sfx.play('extend'); }
  }

  function upgrade() {
    const id = G.PLANES[st.plane].id, u = G.UPGRADES[st.stat], cost = G.save.upCost(id, u.id);
    if (cost === null) say('이미 최대 레벨이에요');
    else if (G.save.coins < cost) { say(`코인이 ${(cost - G.save.coins).toLocaleString()} 부족해요`); G.sfx.play('pause'); }
    else { G.save.buyUp(id, u.id); say(`${u.name} Lv.${G.save.level(id, u.id)}!`); G.sfx.play('power'); }
  }

  function shopMove(d) { const N = G.PLANES.length; st.plane = (st.plane + d + N) % N; st.confirm = false; G.sfx.play('select'); }
  function back() { go(st.page === 'compare' ? 'shop' : 'menu'); G.sfx.play('pause'); }

  // 돌려주는 값: { go: 'select', player } / { go: 'title' } / null
  function update(I) {
    st.anim++;
    if (st.msgT > 0) st.msgT--;
    if (I.pressed(['F9'])) { G.save.addCoins(5000); say('테스트용 코인 +5000'); }   // 테스트용 (README 참고)
    if (I.pressed(['F8'])) { G.save.openAllChapters(); say('테스트용 챕터 전부 열림'); }
    const N = G.PLANES.length;
    const isBack = any(I, 'bomb') || I.sys('back');
    const fireBy = I.pp(1, 'fire') ? 1 : I.pp(2, 'fire') ? 2 : 0;

    if (st.page === 'menu') {
      if (any(I, 'up')) { st.i = (st.i + MENU.length - 1) % MENU.length; G.sfx.play('select'); }
      if (any(I, 'down')) { st.i = (st.i + 1) % MENU.length; G.sfx.play('select'); }
      if (fireBy) return openMenu(st.i, fireBy);
      if (isBack) return { go: 'title' };

    } else if (st.page === 'shop') {
      if (any(I, 'left')) shopMove(-1);
      if (any(I, 'right')) shopMove(1);
      if (any(I, 'up') || any(I, 'down')) { st.cmp = st.plane; go('compare'); G.sfx.play('select'); }
      else if (fireBy) buy(fireBy);
      else if (isBack) back();

    } else if (st.page === 'compare') {
      if (any(I, 'up')) { st.cmp = (st.cmp + N - 1) % N; G.sfx.play('select'); }
      if (any(I, 'down')) { st.cmp = (st.cmp + 1) % N; G.sfx.play('select'); }
      if (fireBy) { st.plane = st.cmp; go('shop'); G.sfx.play('select'); }
      else if (isBack) back();

    } else if (st.page === 'up') {
      if (any(I, 'left')) { cycleOwned(-1); G.sfx.play('select'); }
      if (any(I, 'right')) { cycleOwned(1); G.sfx.play('select'); }
      if (any(I, 'up')) { st.stat = (st.stat + G.UPGRADES.length - 1) % G.UPGRADES.length; G.sfx.play('select'); }
      if (any(I, 'down')) { st.stat = (st.stat + 1) % G.UPGRADES.length; G.sfx.play('select'); }
      if (fireBy) upgrade();
      else if (isBack) back();

    } else if (st.page === 'rank') {
      if (fireBy || isBack) back();
    }
    return null;
  }

  // ---------- 그리기 ----------
  const UI = G.ui;
  const T = (ctx, s, x, y, px, c, al, w) => UI.text(ctx, s, x, y, px, c, al, w);

  // 비행기 능력치 (0~1, 막대용). 화력은 모든 비행기 중 제일 센 것 = 1
  const firepower = (p) => p.shots(4).reduce((s, b) => s + b.dmg, 0) / p.rate;
  let maxFire = 0;
  function stats(p) {
    if (!maxFire) maxFire = Math.max(...G.PLANES.map(firepower));
    const spread = Math.max(...p.shots(4).map((b) => Math.abs(b.a)));
    return [
      ['속도', (p.speed - 3) / 2.8, '#4dd0e1'],
      ['화력', firepower(p) / maxFire, '#ff8a65'],
      ['범위', spread / 35, '#ffd54f'],
      ['체력', p.hp / 6, '#69f0ae'],
    ];
  }

  // 둥근 막대
  function bar(ctx, x, y, w, h, v, color) {
    UI.rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill();
    const vw = Math.max(h, Math.round(w * Math.max(0.06, Math.min(1, v))));
    ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 8;
    UI.rr(ctx, x, y, vw, h, h / 2); ctx.fillStyle = color; ctx.fill();
    ctx.restore();
  }

  function header(ctx, title, sub) {
    const { W } = G.CFG;
    UI.button(ctx, 16, 18, 76, 36, '‹ 뒤로', back, { px: 14, arrow: false, r: 18 });
    T(ctx, title, W / 2, 46, 26, '#fff');
    if (sub) T(ctx, sub, W / 2, 68, 12, 'rgba(255,255,255,0.5)', 'center', '500');
  }

  function coinBar(ctx) {
    const { W } = G.CFG;
    UI.card(ctx, W - 136, 18, 120, 36, { r: 18 });
    G.draw.spr(ctx, G.SPR.get('coin'), W - 114, 36, 2.5);
    T(ctx, G.save.coins.toLocaleString(), W - 28, 42, 17, '#ffca28', 'right');
  }

  function render(ctx, frame) {
    const { W, H } = G.CFG;
    G.draw.bg(ctx, null, null);
    ctx.fillStyle = 'rgba(6,8,24,0.35)'; ctx.fillRect(0, 0, W, H);
    const ease = Math.min(1, st.anim / 14);                        // 화면 바뀔 때 살짝 올라오는 애니메이션
    const slide = Math.round((1 - ease) * (1 - ease) * 30);
    ctx.save(); ctx.globalAlpha = 0.3 + 0.7 * ease; ctx.translate(0, slide);

    if (st.page === 'menu') {
      T(ctx, '격납고', 30, 50, 30, '#fff', 'left');
      T(ctx, 'HANGAR · 2026', 32, 72, 12, UI.NEON.a, 'left', '700');
      // 가진 비행기들 (빛나는 바닥 위)
      const own = G.save.ownedIndexes();
      UI.card(ctx, 24, 96, W - 48, 130, { r: 20 });
      const g = ctx.createRadialGradient(W / 2, 200, 10, W / 2, 200, 200);
      g.addColorStop(0, 'rgba(255,43,214,0.25)'); g.addColorStop(1, 'rgba(255,43,214,0)');
      ctx.fillStyle = g; ctx.fillRect(24, 96, W - 48, 130);
      const gap = Math.min(80, (W - 100) / Math.max(1, own.length - 1));
      own.forEach((idx, k) => {
        const x = W / 2 + (k - (own.length - 1) / 2) * gap;
        G.draw.plane(ctx, x, 160 + Math.sin(frame * 0.05 + k) * 3, G.PLANES[idx], 0, own.length > 5 ? 1.1 : 1.5);
        const tags = [1, 2].filter((n) => G.save.selected(n) === idx);   // 고른 비행기 표시
        tags.forEach((n, j) => T(ctx, n + 'P', x + (j - (tags.length - 1) / 2) * 24, 122, 11, n === 1 ? '#b388ff' : '#69f0ae', 'center', '800'));
      });
      T(ctx, `내 비행기 ${own.length} / ${G.PLANES.length}  ·  1P ${G.PLANES[G.save.selected(1)].name} · 2P ${G.PLANES[G.save.selected(2)].name}`, W / 2, 216, 11, 'rgba(255,255,255,0.55)', 'center', '500');

      MENU.forEach((m, i) => {
        const y = 248 + i * 76, primary = m.id === 'sortie';
        UI.button(ctx, 40, y, W - 80, 62, `${m.icon}  ${m.label}`, () => { st.i = i; return openMenu(i); },
          { active: i === st.i, sub: m.desc, px: primary ? 22 : 19, primary, r: 18 });
      });
      T(ctx, '키보드: 위아래 = 고르기 · 총 = 결정  |  마우스로 눌러도 돼요', W / 2, H - 22, 11, 'rgba(255,255,255,0.4)', 'center', '500');

    } else if (st.page === 'shop') {
      const p = G.PLANES[st.plane], owned = G.save.owns(p.id), price = G.save.price(p.id);
      header(ctx, '비행기', `${st.plane + 1} / ${G.PLANES.length} · 가진 비행기는 여기서 골라요`);
      // 큰 카드
      UI.card(ctx, 40, 92, W - 80, 220, { r: 22, glow: p.color + '66' });
      const g = ctx.createRadialGradient(W / 2, 200, 5, W / 2, 200, 140);
      g.addColorStop(0, p.color + '55'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(40, 92, W - 80, 220);
      G.draw.plane(ctx, W / 2, 196 + Math.sin(frame * 0.05) * 4, p, 0, 4);
      if (!owned) {
        UI.rr(ctx, W / 2 - 40, 104, 80, 24, 12); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
        T(ctx, '🔒 잠김', W / 2, 121, 12, '#fff', 'center', '600');
      } else {
        const who = [1, 2].filter((n) => G.save.selected(n) === st.plane).map((n) => n + 'P').join(' · ');
        const lab = who ? '✓ ' + who + ' 사용 중' : '✓ 보유';
        const bw = who ? 130 : 80;
        UI.rr(ctx, W / 2 - bw / 2, 104, bw, 24, 12); ctx.fillStyle = 'rgba(105,240,174,0.2)'; ctx.fill();
        T(ctx, lab, W / 2, 121, 12, '#69f0ae', 'center', '600');
      }
      UI.button(ctx, 8, 176, 44, 56, '‹', () => shopMove(-1), { px: 30, arrow: false, r: 14 });
      UI.button(ctx, W - 52, 176, 44, 56, '›', () => shopMove(1), { px: 30, arrow: false, r: 14 });
      T(ctx, p.name, W / 2, 292, 24, p.color);

      T(ctx, p.desc, W / 2, 334, 13, 'rgba(255,255,255,0.7)', 'center', '500');
      stats(p).forEach(([name, v, c], i) => {
        const y = 352 + i * 24;
        T(ctx, name, 104, y + 10, 12, 'rgba(255,255,255,0.6)', 'right', '600');
        bar(ctx, 114, y, 230, 10, v, c);
        if (name === '체력') T(ctx, p.hp + '칸', 356, y + 10, 11, '#69f0ae', 'left', '600');
      });
      UI.card(ctx, 40, 456, W - 80, 74, { r: 14 });
      T(ctx, '차지샷', 60, 480, 11, UI.NEON.a, 'left', '600');
      T(ctx, p.charge.name + ' — ' + p.charge.desc, 60, 498, 13, '#fff', 'left', '600');
      T(ctx, '비장의 무기', 60, 516, 11, '#ffd54f', 'left', '600');
      T(ctx, p.bomb.name + ' — ' + p.bomb.desc, 132, 516, 12, '#fff', 'left', '600');

      if (owned) {
        for (const n of [1, 2]) {                         // 1P · 2P 각각 고르기
          const on = G.save.selected(n) === st.plane, col = n === 1 ? '#b388ff' : '#69f0ae';
          const x = n === 1 ? 52 : W / 2 + 6;
          if (on) UI.button(ctx, x, 548, W / 2 - 58, 52, `✓ ${n}P 사용 중`, null, { disabled: true, r: 26, px: 16 });
          else UI.button(ctx, x, 548, W / 2 - 58, 52, `${n}P 고르기`, () => pick(n), { primary: true, color: col, color2: n === 1 ? '#7c4dff' : '#00c853', px: 17 });
        }
      } else {
        const can = G.save.coins >= price;
        UI.button(ctx, 80, 548, W - 160, 52, (st.confirm ? '정말 살까요? ' : '구매  ') + '🪙 ' + price.toLocaleString(), () => buy(1),
          { primary: true, color: can ? '#ffb300' : '#78909c', color2: can ? '#ff6d00' : '#455a64', px: 19 });
      }
      UI.button(ctx, 80, 612, W - 160, 44, '📊  전체 비행기 비교', () => { st.cmp = st.plane; go('compare'); }, { px: 15, r: 22 });
      T(ctx, '좌우 = 넘기기 · 총 = 그 사람 비행기로 고르기 / 사기 · 위아래 = 비교', W / 2, H - 22, 11, 'rgba(255,255,255,0.4)', 'center', '500');

    } else if (st.page === 'compare') {
      header(ctx, '비행기 비교', '한눈에 보기 · 누르면 상점에서 보기');
      const cols = [['속도', '#4dd0e1'], ['화력', '#ff8a65'], ['범위', '#ffd54f'], ['체력', '#69f0ae']];
      cols.forEach(([n, c], k) => T(ctx, n, 196 + k * 66 + 28, 100, 11, c, 'center', '700'));
      G.PLANES.forEach((p, i) => {
        const y = 110 + i * 64, on = i === st.cmp, owned = G.save.owns(p.id);
        UI.card(ctx, 14, y, W - 28, 56, { r: 14, active: on });
        UI.buttons.push({ x: 14, y, w: W - 28, h: 56, fn: () => { st.plane = i; go('shop'); } });
        G.draw.plane(ctx, 42, y + 28, p, 0, 1.1);
        T(ctx, p.name, 70, y + 25, 15, p.color, 'left');
        T(ctx, owned ? '✓ 보유' : '🪙 ' + G.save.price(p.id).toLocaleString(), 70, y + 44, 11, owned ? '#69f0ae' : '#ffca28', 'left', '600');
        stats(p).forEach(([, v, c], k) => bar(ctx, 196 + k * 66, y + 24, 56, 8, v, c));
      });
      T(ctx, '위아래 = 고르기 · 총 = 상점에서 보기 · 폭탄 = 뒤로', W / 2, H - 22, 11, 'rgba(255,255,255,0.4)', 'center', '500');

    } else if (st.page === 'up') {
      const p = G.PLANES[st.plane];
      header(ctx, '강화', '비행기마다 따로 강화돼요');
      UI.card(ctx, 40, 88, W - 80, 150, { r: 22, glow: p.color + '55' });
      G.draw.plane(ctx, W / 2, 152 + Math.sin(frame * 0.05) * 3, p, 0, 3);
      T(ctx, p.name, W / 2, 226, 20, p.color);
      UI.button(ctx, 8, 136, 44, 56, '‹', () => { cycleOwned(-1); }, { px: 30, arrow: false, r: 14 });
      UI.button(ctx, W - 52, 136, 44, 56, '›', () => { cycleOwned(1); }, { px: 30, arrow: false, r: 14 });
      G.UPGRADES.forEach((u, i) => {
        const y = 254 + i * 92, on = i === st.stat, lv = G.save.level(p.id, u.id), cost = G.save.upCost(p.id, u.id);
        UI.card(ctx, 28, y, W - 56, 80, { r: 16, active: on });
        UI.buttons.push({ x: 28, y, w: W - 170, h: 80, fn: () => { st.stat = i; } });
        T(ctx, u.name, 48, y + 30, 18, on ? '#fff' : 'rgba(255,255,255,0.85)', 'left');
        T(ctx, 'Lv.' + lv, 48 + ctx.measureText(u.name).width + 10, y + 30, 13, '#69f0ae', 'left', '700');
        T(ctx, u.desc, 48, y + 50, 11, 'rgba(255,255,255,0.5)', 'left', '500');
        for (let k = 0; k < G.CFG.UPGRADE_MAX; k++) {
          UI.rr(ctx, 48 + k * 26, y + 60, 22, 7, 3.5);
          ctx.fillStyle = k < lv ? '#69f0ae' : 'rgba(255,255,255,0.1)'; ctx.fill();
        }
        if (cost === null) UI.button(ctx, W - 136, y + 18, 92, 44, 'MAX', null, { disabled: true, px: 15, r: 22 });
        else {
          const can = G.save.coins >= cost;
          UI.button(ctx, W - 136, y + 18, 92, 44, '🪙 ' + cost.toLocaleString(), () => { st.stat = i; upgrade(); },
            { primary: true, color: can ? UI.NEON.a : '#78909c', color2: can ? UI.NEON.b : '#455a64', px: 14 });
        }
      });
      T(ctx, '좌우 = 비행기 · 위아래 = 항목 · 총 = 강화 · 폭탄 = 뒤로', W / 2, H - 22, 11, 'rgba(255,255,255,0.4)', 'center', '500');

    } else if (st.page === 'rank') {
      header(ctx, 'TOP 10', '이 컴퓨터 기록');
      G.hud.rankList(ctx, 96);
    }
    ctx.restore();

    coinBar(ctx);
    if (st.msgT > 0) {
      const a = Math.min(1, st.msgT / 15);
      ctx.save(); ctx.globalAlpha = a;
      UI.card(ctx, 60, H - 96, W - 120, 44, { r: 22, active: true, glow: 'rgba(255,43,214,0.5)' });
      T(ctx, st.msg, W / 2, H - 68, 15, '#fff');
      ctx.restore();
    }
  }

  return { update, render, open() { go('menu'); }, get state() { return st; } };
})();
