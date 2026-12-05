// ===== 홈 (격납고): 출격 · 비행기 상점 · 강화 · 랭킹 =====
// 1P · 2P 누구나 조작: 위아래(또는 좌우) = 고르기, 총 = 결정, 폭탄 / Esc = 뒤로
G.home = (function () {
  const MENU = [
    { id: 'sortie', label: '출격!', desc: '비행기 고르고 바로 출발' },
    { id: 'shop', label: '비행기 상점', desc: '코인으로 새 비행기 사기' },
    { id: 'up', label: '강화', desc: '공격력 · 속도 · 차지 속도 올리기' },
    { id: 'rank', label: '랭킹', desc: 'TOP 10 기록 보기' },
    { id: 'title', label: '처음 화면', desc: '타이틀로' },
  ];
  const st = { page: 'menu', i: 0, plane: 0, stat: 0, confirm: false, msg: '', msgT: 0 };
  const any = (I, act) => I.pp(1, act) || I.pp(2, act);
  const say = (m) => { st.msg = m; st.msgT = 150; };

  function cycleOwned(dir) {
    const own = G.save.ownedIndexes();
    const k = own.indexOf(st.plane);
    st.plane = own[(k + dir + own.length) % own.length];
  }

  // 돌려주는 값: { go: 'select', player } / { go: 'title' } / null
  function update(I) {
    if (st.msgT > 0) st.msgT--;
    if (I.pressed(['F9'])) { G.save.addCoins(5000); say('테스트용 코인 +5000'); }   // 테스트용 (README 참고)
    const N = G.PLANES.length;
    const back = any(I, 'bomb') || I.sys('back');
    const fireBy = I.pp(1, 'fire') ? 1 : I.pp(2, 'fire') ? 2 : 0;

    if (st.page === 'menu') {
      if (any(I, 'up')) { st.i = (st.i + MENU.length - 1) % MENU.length; G.sfx.play('select'); }
      if (any(I, 'down')) { st.i = (st.i + 1) % MENU.length; G.sfx.play('select'); }
      if (fireBy) {
        const m = MENU[st.i].id;
        G.sfx.play('power');
        if (m === 'sortie') return { go: 'select', player: fireBy };
        if (m === 'title') return { go: 'title' };
        st.page = m; st.confirm = false; st.stat = 0;
        if (m === 'up' && !G.save.owns(G.PLANES[st.plane].id)) st.plane = G.save.ownedIndexes()[0];
      } else if (back) return { go: 'title' };

    } else if (st.page === 'shop') {
      if (any(I, 'left')) { st.plane = (st.plane + N - 1) % N; st.confirm = false; G.sfx.play('select'); }
      if (any(I, 'right')) { st.plane = (st.plane + 1) % N; st.confirm = false; G.sfx.play('select'); }
      if (fireBy) {
        const p = G.PLANES[st.plane], price = G.save.price(p.id);
        if (G.save.owns(p.id)) say('이미 가지고 있어요');
        else if (G.save.coins < price) { say(`코인이 ${(price - G.save.coins).toLocaleString()} 부족해요`); G.sfx.play('pause'); }
        else if (!st.confirm) { st.confirm = true; say('한 번 더 누르면 구매!'); G.sfx.play('select'); }
        else { G.save.buyPlane(p.id); st.confirm = false; say(p.name + ' 구매 완료!'); G.sfx.play('extend'); }
      } else if (back) { st.page = 'menu'; G.sfx.play('pause'); }

    } else if (st.page === 'up') {
      if (any(I, 'left')) { cycleOwned(-1); G.sfx.play('select'); }
      if (any(I, 'right')) { cycleOwned(1); G.sfx.play('select'); }
      if (any(I, 'up')) { st.stat = (st.stat + G.UPGRADES.length - 1) % G.UPGRADES.length; G.sfx.play('select'); }
      if (any(I, 'down')) { st.stat = (st.stat + 1) % G.UPGRADES.length; G.sfx.play('select'); }
      if (fireBy) {
        const id = G.PLANES[st.plane].id, u = G.UPGRADES[st.stat], cost = G.save.upCost(id, u.id);
        if (cost === null) say('이미 최대 레벨이에요');
        else if (G.save.coins < cost) { say(`코인이 ${(cost - G.save.coins).toLocaleString()} 부족해요`); G.sfx.play('pause'); }
        else { G.save.buyUp(id, u.id); say(`${u.name} Lv.${G.save.level(id, u.id)}!`); G.sfx.play('power'); }
      } else if (back) { st.page = 'menu'; G.sfx.play('pause'); }

    } else if (st.page === 'rank') {
      if (fireBy || back) { st.page = 'menu'; G.sfx.play('pause'); }
    }
    return null;
  }

  // ---------- 그리기 ----------
  const T = (...a) => G.hud.text(...a);

  function coinBar(ctx) {
    const { W } = G.CFG;
    G.draw.spr(ctx, G.SPR.get('coin'), W - 150, 28, 3);
    T(ctx, G.save.coins.toLocaleString(), W - 130, 36, 20, '#ffca28', 'left');
  }

  function panel(ctx, x, y, w, h, on) {
    ctx.fillStyle = '#141423'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = on ? '#3a3360' : '#22223a'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = on ? '#ffd54f' : '#3c3c5c'; ctx.fillRect(x, y, w, 2);
  }

  function pips(ctx, x, y, lv) {
    for (let i = 0; i < G.CFG.UPGRADE_MAX; i++) {
      ctx.fillStyle = '#141423'; ctx.fillRect(x + i * 18, y, 14, 10);
      ctx.fillStyle = i < lv ? '#69f0ae' : '#3c3c5c'; ctx.fillRect(x + i * 18 + 2, y + 2, 10, 6);
    }
  }

  // 비행기 능력치 (0~1, 막대용)
  function stats(p) {
    const fire = p.shots(4).reduce((s, b) => s + b.dmg, 0) / p.rate;
    const spread = Math.max(...p.shots(4).map((b) => Math.abs(b.a)));
    return [['속도', (p.speed - 3) / 2.4], ['화력', fire / 3], ['범위', spread / 35]];
  }

  function render(ctx, frame) {
    const { W, H } = G.CFG;
    G.draw.bg(ctx, null, null);
    coinBar(ctx);

    if (st.page === 'menu') {
      T(ctx, '격납고', W / 2, 90, 34, '#fff');
      T(ctx, 'HOME', W / 2, 116, 14, '#90caf9');
      // 가진 비행기들이 줄지어 있음
      const own = G.save.ownedIndexes();
      own.forEach((idx, k) => G.draw.plane(ctx, W / 2 + (k - (own.length - 1) / 2) * 80, 190 + Math.sin(frame * 0.05 + k) * 3, G.PLANES[idx], 0, 1.5));
      MENU.forEach((m, i) => {
        const y = 270 + i * 66, on = i === st.i;
        panel(ctx, 80, y, W - 160, 52, on);
        T(ctx, (on ? '▶ ' : '') + m.label, W / 2, y + 26, on ? 22 : 18, on ? '#ffd54f' : '#ddd');
        T(ctx, m.desc, W / 2, y + 44, 11, '#999');
      });
      T(ctx, '위아래 = 고르기 · 총 = 결정 · 폭탄 = 뒤로', W / 2, H - 30, 12, '#888');

    } else if (st.page === 'shop') {
      const p = G.PLANES[st.plane], owned = G.save.owns(p.id), price = G.save.price(p.id);
      T(ctx, '비행기 상점', W / 2, 90, 30, '#fff');
      T(ctx, `${st.plane + 1} / ${G.PLANES.length}`, W / 2, 116, 13, '#888');
      panel(ctx, 60, 140, W - 120, 210, false);
      G.draw.plane(ctx, W / 2, 245, p, 0, 4);
      if (!owned) { ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(60, 140, W - 120, 210); T(ctx, '🔒', W / 2, 180, 26); }
      T(ctx, '◀', 40, 250, 26, '#ffd54f'); T(ctx, '▶', W - 40, 250, 26, '#ffd54f');
      T(ctx, p.name, W / 2, 390, 28, p.color);
      T(ctx, p.desc, W / 2, 414, 13, '#ccc');
      stats(p).forEach(([name, v], i) => {
        const y = 440 + i * 22;
        T(ctx, name, 130, y + 9, 12, '#aaa', 'right');
        ctx.fillStyle = '#141423'; ctx.fillRect(140, y, 204, 12);
        ctx.fillStyle = '#4fc3f7'; ctx.fillRect(142, y + 2, Math.round(200 * Math.max(0.08, Math.min(1, v))), 8);
      });
      T(ctx, '차지샷  ' + p.charge.name, W / 2, 525, 13, '#90caf9');
      T(ctx, '비장의 무기  ' + p.bomb.name + '  (' + p.bomb.desc + ')', W / 2, 547, 13, '#ffd54f');
      if (owned) T(ctx, '보유 중', W / 2, 600, 24, '#69f0ae');
      else {
        G.draw.spr(ctx, G.SPR.get('coin'), W / 2 - 60, 592, 3);
        T(ctx, price.toLocaleString(), W / 2 - 40, 600, 24, G.save.coins >= price ? '#ffca28' : '#ff5252', 'left');
        if (st.confirm && blink(frame)) T(ctx, '한 번 더 누르면 구매!', W / 2, 630, 15, '#fff');
      }
      T(ctx, '좌우 = 고르기 · 총 = 사기 · 폭탄 = 뒤로', W / 2, H - 30, 12, '#888');

    } else if (st.page === 'up') {
      const p = G.PLANES[st.plane];
      T(ctx, '강화', W / 2, 90, 30, '#fff');
      G.draw.plane(ctx, W / 2, 190, p, 0, 3);
      T(ctx, '◀  ' + p.name + '  ▶', W / 2, 270, 22, p.color);
      G.UPGRADES.forEach((u, i) => {
        const y = 300 + i * 92, on = i === st.stat, lv = G.save.level(p.id, u.id), cost = G.save.upCost(p.id, u.id);
        panel(ctx, 50, y, W - 100, 78, on);
        T(ctx, (on ? '▶ ' : '') + u.name, 70, y + 26, 18, on ? '#ffd54f' : '#ddd', 'left');
        T(ctx, 'Lv.' + lv, W - 70, y + 26, 16, '#69f0ae', 'right');
        T(ctx, u.desc, 70, y + 48, 11, '#999', 'left');
        pips(ctx, 70, y + 58, lv);
        if (cost === null) T(ctx, 'MAX', W - 70, y + 68, 14, '#69f0ae', 'right');
        else {
          G.draw.spr(ctx, G.SPR.get('coin'), W - 150, y + 63, 2);
          T(ctx, cost.toLocaleString(), W - 70, y + 68, 14, G.save.coins >= cost ? '#ffca28' : '#ff5252', 'right');
        }
      });
      T(ctx, '좌우 = 비행기 · 위아래 = 항목 · 총 = 강화 · 폭탄 = 뒤로', W / 2, H - 30, 12, '#888');

    } else if (st.page === 'rank') {
      T(ctx, 'TOP 10', W / 2, 100, 32, '#ffd54f');
      const list = G.rank.list();
      if (!list.length) T(ctx, '아직 기록이 없어요', W / 2, 200, 16, '#888');
      list.forEach((r, i) => {
        const y = 160 + i * 40, c = i === 0 ? '#ffd54f' : i < 3 ? '#fff' : '#bbb';
        panel(ctx, 40, y - 26, W - 80, 34, i === 0);
        T(ctx, (i + 1) + '.', 80, y, 17, c, 'right');
        T(ctx, r.name, 100, y, 17, c, 'left');
        T(ctx, String(r.score).padStart(8, '0'), 310, y, 17, c, 'right');
        T(ctx, 'ST' + r.stage, 330, y, 12, '#888', 'left');
        T(ctx, (r.date || '').slice(5), 380, y, 12, '#888', 'left');
      });
      T(ctx, '총 또는 폭탄 = 뒤로', W / 2, H - 30, 12, '#888');
    }

    if (st.msgT > 0) {
      panel(ctx, 60, H - 110, W - 120, 40, true);
      T(ctx, st.msg, W / 2, H - 84, 16, '#fff');
    }
  }

  const blink = (f) => Math.floor(f / 20) % 2 === 0;

  return { update, render, open() { st.page = 'menu'; st.confirm = false; }, get state() { return st; } };
})();
