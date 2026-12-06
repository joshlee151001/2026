// ===== 화면 글씨 · 점수판 (게임 중, 타이틀, 선택, 대화, 일시정지, 게임 오버, 이름 넣기) =====
// 디자인 도구(둥근 카드 · 버튼 · 클릭)는 ui.js
G.hud = {};

(function () {
  const H = G.hud;
  const UI = G.ui;

  // 글씨 (테두리 있음 — 게임 화면 위에서도 잘 보이게)
  function text(ctx, str, x, y, px, color = '#fff', align = 'center', weight = '800') {
    ctx.font = `${weight} ${px}px ${UI.FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, px * 0.18);
    ctx.strokeStyle = 'rgba(0,0,10,0.75)';
    ctx.strokeText(str, x, y);
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }
  H.text = text;

  // 빛나는 큰 글씨
  function glowText(ctx, str, x, y, px, color, blur = 20) {
    ctx.save();
    ctx.shadowColor = color; ctx.shadowBlur = blur;
    text(ctx, str, x, y, px, color);
    ctx.restore();
    UI.text(ctx, str, x, y, px, color, 'center', '800');
  }

  const pad = (n) => String(Math.floor(n)).padStart(8, '0');
  const blink = (f, speed = 30) => Math.floor(f / speed) % 2 === 0;
  const keyName = { 1: { give: 'L' }, 2: { give: '숫자3' } };
  const pColor = { 1: '#b388ff', 2: '#69f0ae' };

  // 체력 칸 (둥근 칸)
  function hpCells(ctx, x, y, p, alignRight, frame) {
    const n = p.maxHp, w = Math.min(16, Math.floor(110 / n) - 3), gap = 3;
    const total = n * (w + gap) - gap, x0 = alignRight ? x - total : x;
    const low = p.hp <= 1;
    for (let i = 0; i < n; i++) {
      const cx = x0 + i * (w + gap), on = i < p.hp;
      UI.rr(ctx, cx, y, w, 9, 3);
      if (on) {
        ctx.save();
        const c = low ? (blink(frame, 8) ? '#ff5252' : '#ff8a80') : p.hp <= n / 2 ? '#ffca28' : '#69f0ae';
        ctx.shadowColor = c; ctx.shadowBlur = 8; ctx.fillStyle = c; ctx.fill();
        ctx.restore();
      } else { ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill(); }
    }
  }

  // ----- 게임 중 점수판 -----
  H.play = (ctx, game, frame) => {
    const { W, H: HH } = G.CFG;

    // 위: 점수 (유리 바)
    const tg = ctx.createLinearGradient(0, 0, 0, 44);
    tg.addColorStop(0, 'rgba(8,10,30,0.75)'); tg.addColorStop(1, 'rgba(8,10,30,0)');
    ctx.fillStyle = tg; ctx.fillRect(0, 0, W, 44);
    UI.text(ctx, 'SCORE', 12, 15, 9, 'rgba(255,255,255,0.55)', 'left', '700');
    text(ctx, pad(game.score), 12, 33, 17, '#fff', 'left');
    UI.text(ctx, 'HI', W - 12, 15, 9, 'rgba(255,213,79,0.7)', 'right', '700');
    text(ctx, pad(Math.max(G.hiscore, game.score)), W - 12, 33, 17, '#ffd54f', 'right');
    const S = G.STAGES[game.stage];
    if (S) UI.text(ctx, S.name, W / 2, 15, 9, 'rgba(255,255,255,0.45)', 'center', '700');

    // 아래: 플레이어 카드 (1P 왼쪽, 2P 오른쪽)
    for (const p of game.players) {
      const left = p.n === 1, cw = 170, ch = 66;
      const x = left ? 8 : W - 8 - cw, y = HH - ch - 6;
      const mate = game.players.find((q) => q !== p);
      // 비행기가 카드 근처에 오면 카드를 흐리게 (안 가리게)
      const near = game.players.some((q) => q.alive && q.x > x - 20 && q.x < x + cw + 20 && q.y > y - 30);
      const fade = near ? 0.3 : 1;
      ctx.save(); ctx.globalAlpha = fade;
      UI.card(ctx, x, y, cw, ch, { r: 14, top: 'rgba(16,20,48,0.72)', bottom: 'rgba(8,10,28,0.8)' });
      UI.rr(ctx, x, y + 10, 3, ch - 20, 1.5); ctx.fillStyle = pColor[p.n]; ctx.fill();   // 색 줄
      const lx = x + 12, rx = x + cw - 10;
      if (p.out) {
        UI.text(ctx, p.n + 'P GAME OVER', lx, y + 28, 13, '#888', 'left', '800');
        ctx.restore();
        if (mate && !mate.out && mate.lives >= 2 && blink(frame, 20)) {
          text(ctx, `${mate.n}P가 ${keyName[mate.n].give} = 부활!`, lx, y + 50, 12, '#69f0ae', 'left', '700');
        }
        continue;
      }
      UI.text(ctx, p.n + 'P', lx, y + 20, 13, pColor[p.n], 'left', '800');
      UI.text(ctx, p.plane.name, lx + 26, y + 20, 11, 'rgba(255,255,255,0.7)', 'left', '600');
      UI.text(ctx, '♥ ' + p.lives, rx, y + 20, 13, '#ff80ab', 'right', '800');
      // 체력
      UI.text(ctx, 'HP', lx, y + 38, 9, 'rgba(255,255,255,0.5)', 'left', '700');
      hpCells(ctx, lx + 20, y + 30, p, false, frame);
      // 폭탄 · 파워
      UI.text(ctx, 'B', lx, y + 58, 9, 'rgba(255,255,255,0.5)', 'left', '700');
      for (let i = 0; i < G.CFG.BOMB_MAX; i++) {
        ctx.beginPath(); ctx.arc(lx + 24 + i * 11, y + 55, 4, 0, Math.PI * 2);
        ctx.fillStyle = i < p.bombs ? '#69f0ae' : 'rgba(255,255,255,0.12)'; ctx.fill();
      }
      UI.text(ctx, 'P', lx + 84, y + 58, 9, 'rgba(255,255,255,0.5)', 'left', '700');
      for (let i = 0; i < G.CFG.POWER_MAX; i++) {
        UI.rr(ctx, lx + 96 + i * 13, y + 51, 10, 8, 2);
        ctx.fillStyle = i < p.power ? '#ff8a65' : 'rgba(255,255,255,0.12)'; ctx.fill();
      }
      ctx.restore();
      if (mate && mate.out && p.lives >= 2) text(ctx, `${keyName[p.n].give} = ${mate.n}P에게 목숨 주기`, left ? x : x + cw, y - 8, 11, '#69f0ae', left ? 'left' : 'right', '700');
      if (p.hurtT > 0) {                                                   // 맞으면 화면 가장자리 빨갛게
        ctx.fillStyle = `rgba(255,23,68,${p.hurtT / 60})`;
        ctx.fillRect(0, 0, W, 6); ctx.fillRect(0, HH - 6, W, 6); ctx.fillRect(0, 0, 6, HH); ctx.fillRect(W - 6, 0, 6, HH);
      }
    }

    // 보스 체력 (빛나는 막대)
    const b = game.boss;
    if (b && b.phase > 0 && b.phase < 4) {
      const bx = 50, bw = W - 100, by = 50;
      UI.rr(ctx, bx, by, bw, 10, 5); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
      const v = Math.max(0, b.hp / b.maxHp);
      ctx.save();
      const c1 = b.phase >= 2 ? '#ff1744' : '#ffca28', c2 = b.phase >= 2 ? '#ff80ab' : '#ff7043';
      const gr = ctx.createLinearGradient(bx, 0, bx + bw, 0); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
      ctx.shadowColor = c1; ctx.shadowBlur = 12;
      UI.rr(ctx, bx, by, Math.max(10, bw * v), 10, 5); ctx.fillStyle = gr; ctx.fill();
      ctx.restore();
      text(ctx, b.def.name + (b.phase >= 2 ? '  ·  변신!' : ''), W / 2, by + 28, 12, '#fff', 'center', '700');
    }

    // 비장의 무기 이름 (처음 1초 남짓)
    const bm = game.bomb;
    if (bm.time > 0 && bm.max - bm.time < 70) {
      const k = bm.max - bm.time, s = Math.min(1, k / 8);
      const color = bm.combo ? `hsl(${(k * 15) % 360},100%,70%)` : '#fff';
      glowText(ctx, bm.name + '!', W / 2, HH * 0.42, Math.round(20 + s * (bm.combo ? 22 : 16)), color, 24);
      if (bm.combo) text(ctx, '합체 비장의 무기', W / 2, HH * 0.42 + 30, 14, '#fff59d');
    }

    // 가운데 큰 글씨 (STAGE 1, WARNING, STAGE CLEAR)
    const bn = game.banner;
    if (bn && bn.t > 0) {
      const warn = bn.text === 'WARNING';
      const a = Math.min(1, bn.t / 20);
      ctx.save(); ctx.globalAlpha = a;
      if (warn) {                                                       // 경고 띠
        ctx.fillStyle = 'rgba(255,23,68,0.18)'; ctx.fillRect(0, HH / 2 - 70, W, 110);
        ctx.fillStyle = '#ff1744';
        for (let x = -40 + (frame * 2) % 40; x < W; x += 40) { ctx.fillRect(x, HH / 2 - 70, 20, 4); ctx.fillRect(x, HH / 2 + 36, 20, 4); }
      }
      if (!warn || blink(frame, 15)) glowText(ctx, bn.text, W / 2, HH / 2 - 14, 40, warn ? '#ff1744' : '#ffffff', 26);
      if (bn.sub) text(ctx, bn.sub, W / 2, HH / 2 + 18, 16, 'rgba(255,255,255,0.85)', 'center', '700');
      ctx.restore();
    }

    if (G.touch.used && !game.dialog) touchButtons(ctx, game, frame);
    if (game.dialog) H.dialog(ctx, game.dialog, frame);
    if (G.sfx.muted) UI.text(ctx, '🔇 소리 끔 (M)', W / 2, 32, 11, '#aaa', 'center', '600');
  };

  // ----- 터치 버튼 (터치로 한 번 하면 나타남): 폭탄 · 목숨 주기 · 일시정지 -----
  function roundBtn(ctx, x, y, r, label, color, on, fn) {
    ctx.save();
    ctx.globalAlpha = on ? 0.9 : 0.35;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10,6,30,0.55)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = color; ctx.shadowColor = color; ctx.shadowBlur = on ? 14 : 0; ctx.stroke();
    ctx.shadowBlur = 0;
    UI.text(ctx, label, x, y + r * 0.28, Math.round(r * 0.8), '#fff', 'center', '800');
    ctx.restore();
    if (on) UI.zone(x - r - 6, y - r - 6, (r + 6) * 2, (r + 6) * 2, fn, true);   // 손가락은 넉넉하게
  }
  function touchButtons(ctx, game, frame) {
    const { W, H: HH } = G.CFG, I = G.input;
    roundBtn(ctx, W - 30, 76, 18, 'Ⅱ', 'rgba(255,255,255,0.7)', true, () => I.tapSys('pause'));
    for (const p of game.players) {
      if (p.out) continue;
      const left = p.n === 1, x = left ? 46 : W - 46, y = HH - 116;
      roundBtn(ctx, x, y, 30, '💣', pColor[p.n], p.alive && p.bombs > 0, () => I.tap(p.n, 'bomb'));
      UI.text(ctx, '×' + p.bombs, x + (left ? 26 : -26), y + 30, 12, '#fff', 'center', '800');
      const mate = game.players.find((q) => q !== p);
      if (mate && mate.out && p.lives >= 2) {
        roundBtn(ctx, x + (left ? 70 : -70), y + 6, 24, '❤', '#69f0ae', true, () => I.tap(p.n, 'give'));
      }
    }
  }

  // ----- 대화창 -----
  function wrap(ctx, str, maxW) {
    ctx.font = `500 15px ${UI.FONT}`;
    const lines = [];
    let cur = '';
    for (const ch of str) {
      if (ctx.measureText(cur + ch).width > maxW && cur) { lines.push(cur); cur = ch; }
      else cur += ch;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  H.dialog = (ctx, d, frame) => {
    const { W, H: HH } = G.CFG;
    const [who, line] = d.lines[d.i];
    const c = G.CAST[who];
    const y0 = HH - 240;
    UI.card(ctx, 12, y0, W - 24, 140, { r: 18, glow: c.color + '88', top: 'rgba(14,18,44,0.92)', bottom: 'rgba(6,8,24,0.95)' });
    // 얼굴 (픽셀 아트 16x16 → 4배)
    UI.rr(ctx, 24, y0 + 14, 68, 68, 14); ctx.fillStyle = c.color; ctx.fill();
    ctx.save(); UI.rr(ctx, 24, y0 + 14, 68, 68, 14); ctx.clip();
    G.draw.spr(ctx, G.SPR.get('faces')[who], 58, y0 + 48, 4);
    ctx.restore();
    UI.text(ctx, c.tag, 58, y0 + 100, 10, 'rgba(255,255,255,0.5)', 'center', '600');
    UI.text(ctx, c.name, 106, y0 + 34, 16, c.color, 'left', '800');
    const shown = line.slice(0, Math.floor(d.shown));
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left';
    wrap(ctx, shown, W - 146).forEach((l, i) => ctx.fillText(l, 106, y0 + 62 + i * 22));
    if (d.shown >= line.length && blink(frame, 20)) UI.text(ctx, '▼ 총 버튼', W - 30, y0 + 128, 11, '#ccc', 'right', '600');
    UI.text(ctx, 'Esc = 건너뛰기', 30, y0 + 128, 10, 'rgba(255,255,255,0.4)', 'left', '500');
  };

  // ----- 랭킹 목록 (타이틀 · 홈에서 같이 씀) -----
  H.rankList = (ctx, y0) => {
    const { W } = G.CFG;
    const list = G.rank.list();
    if (!list.length) { UI.text(ctx, '아직 기록이 없어요', W / 2, y0 + 60, 15, 'rgba(255,255,255,0.5)', 'center', '600'); return; }
    const medal = ['#ffd54f', '#cfd8dc', '#ffab91'];
    list.forEach((r, i) => {
      const y = y0 + i * 44;
      UI.card(ctx, 36, y, W - 72, 38, { r: 12, active: i === 0 });
      if (i < 3) { ctx.beginPath(); ctx.arc(62, y + 19, 11, 0, Math.PI * 2); ctx.fillStyle = medal[i]; ctx.fill(); }
      UI.text(ctx, String(i + 1), 62, y + 24, 13, i < 3 ? '#1a1a2e' : 'rgba(255,255,255,0.6)', 'center', '800');
      UI.text(ctx, r.name, 86, y + 25, 16, '#fff', 'left', '800');
      UI.text(ctx, pad(r.score), 300, y + 25, 16, i === 0 ? '#ffd54f' : '#fff', 'right', '700');
      UI.text(ctx, 'ST' + r.stage, 314, y + 24, 11, 'rgba(255,255,255,0.5)', 'left', '600');
      UI.text(ctx, (r.date || '').slice(5), W - 48, y + 24, 11, 'rgba(255,255,255,0.4)', 'right', '500');
    });
  };

  // ----- 조작법 창 (타이틀에서 "조작법" 버튼) -----
  H.help = (ctx) => {
    const { W, H: HH } = G.CFG;
    ctx.fillStyle = 'rgba(4,2,16,0.75)'; ctx.fillRect(0, 0, W, HH);
    UI.anywhere(() => {});                                  // 뒤 버튼 안 눌리게
    UI.card(ctx, 20, 70, W - 40, 580, { r: 24, glow: 'rgba(255,43,214,0.45)' });
    UI.text(ctx, '🎮 조작법', W / 2, 112, 24, '#fff', 'center', '900');
    // 키 표
    const rows = [['', '1P', '2P'], ['이동', 'W A S D', '방향키'], ['총 (꾹)', 'J', '숫자1  ( . )'], ['폭탄', 'K', '숫자2  ( / )'], ['목숨 주기', 'L', '숫자3  ( , )']];
    rows.forEach((r, i) => {
      const y = 150 + i * 38;
      if (i) { UI.rr(ctx, 40, y - 4, W - 80, 32, 10); ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fill(); }
      UI.text(ctx, r[0], 60, y + 17, 13, 'rgba(255,255,255,0.7)', 'left', '700');
      UI.text(ctx, r[1], 250, y + 17, 14, i ? '#fff' : '#b388ff', 'center', '800');
      UI.text(ctx, r[2], 370, y + 17, 14, i ? '#fff' : '#69f0ae', 'center', '800');
    });
    let ly = 352;
    const L = (s, c = 'rgba(255,255,255,0.85)', px = 13, w = '500') => { UI.text(ctx, s, W / 2, ly, px, c, 'center', w); ly += 24; };
    L('일시정지 P · 소리 M · 뒤로 Esc · 메뉴는 마우스로도 OK', 'rgba(255,255,255,0.6)', 12);
    L('📱 터치: 끌기 = 이동 + 총 · 떼면 차지 · 💣 버튼 = 폭탄', '#69f0ae', 12, '700');
    ly += 6;
    L('알아 두기', UI.NEON.a, 14, '800');
    L('총 꾹 = 계속 쏨 · P 아이템 = 무기 업 · 3단계부터 유도 미사일');
    L('1.5초 안 쏘면 차지 → 총 = 차지샷');
    L('폭탄 = 비장의 무기 (적 총알 전부 삭제!)');
    L('맞으면 체력 1칸 ↓ · 다 떨어지면 목숨 -1 · H = 체력 회복');
    L('친구 목숨이 0 이면 목숨 주기 버튼으로 살리기');
    L('둘이 거의 동시에 폭탄 = 합체 폭탄', '#ffd54f', 13, '700');
    UI.button(ctx, W / 2 - 80, 580, 160, 46, '닫기', () => G.input.tap(1, 'bomb'), { primary: true, px: 16 });
  };

  // ----- 타이틀 (시작 · 조작법 버튼 + TOP 10) -----
  H.title = (ctx, frame, help) => {
    const { W, H: HH } = G.CFG;
    const tap = () => { G.input.tap(1, 'fire'); };
    if (!help) UI.anywhere(tap);
    // 로고
    const y = 140 + Math.sin(frame * 0.04) * 4;
    ctx.save();
    ctx.font = `900 96px ${UI.FONT}`; ctx.textAlign = 'center';
    // 글리치: 가끔 시안 · 핑크로 갈라짐 (지지직)
    const gl = frame % 140 < 8 ? (frame % 4 < 2 ? 6 : -4) : 0;
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(0,240,255,0.7)'; ctx.fillText('2026', W / 2 - 3 - gl, y);
    ctx.fillStyle = 'rgba(255,43,214,0.7)'; ctx.fillText('2026', W / 2 + 3 + gl, y);
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowColor = '#ff2bd6'; ctx.shadowBlur = 30;
    const gr = ctx.createLinearGradient(0, y - 80, 0, y);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#9ff9ff'); gr.addColorStop(1, '#ff7ae6');
    ctx.fillStyle = gr; ctx.fillText('2026', W / 2, y);
    if (gl) { ctx.shadowBlur = 0; ctx.fillStyle = '#0a0118'; ctx.fillRect(W / 2 - 120, y - 40 + gl * 3, 240, 4); }
    ctx.restore();
    UI.text(ctx, '2 P L A Y E R   C O - O P   S H O O T E R', W / 2, y + 30, 11, UI.NEON.a, 'center', '700');
    UI.text(ctx, '2인 협동 비행 슈팅', W / 2, y + 52, 15, 'rgba(255,255,255,0.85)', 'center', '700');
    G.draw.plane(ctx, 92 + Math.sin(frame * 0.03) * 8, 263, G.PLANES[0], 0, 1.3, 1);
    G.draw.plane(ctx, 388 + Math.sin(frame * 0.03 + 2) * 8, 263, G.PLANES[G.PLANES.length > 1 ? 1 : 0], 0, 1.3, 2);

    UI.button(ctx, W / 2 - 110, 238, 220, 50, '▶  시작하기', tap, { primary: true, px: 20 });
    UI.button(ctx, W / 2 - 80, 300, 160, 40, '🎮  조작법', () => G.input.tap(1, 'bomb'), { px: 15, arrow: false, r: 20 });
    UI.text(ctx, '시작 = 총 버튼 (J) · 조작법 = 폭탄 버튼 (K)', W / 2, 360, 11, 'rgba(255,255,255,0.45)', 'center', '500');

    // TOP 10
    UI.card(ctx, 28, 376, W - 56, 310, { r: 20 });
    UI.text(ctx, 'TOP 10', W / 2, 402, 15, '#ffd54f', 'center', '800');
    const list = G.rank.list();
    if (!list.length) UI.text(ctx, '아직 기록이 없어요', W / 2, 460, 14, 'rgba(255,255,255,0.5)', 'center', '600');
    list.forEach((r, i) => {
      const yy = 412 + i * 27, c = i === 0 ? '#ffd54f' : i < 3 ? '#fff' : 'rgba(255,255,255,0.7)';
      UI.text(ctx, (i + 1) + '.', 84, yy + 17, 13, c, 'right', '800');
      UI.text(ctx, r.name, 96, yy + 17, 13, c, 'left', '800');
      UI.text(ctx, pad(r.score), 300, yy + 17, 13, c, 'right', '700');
      UI.text(ctx, 'ST' + r.stage, 314, yy + 16, 11, 'rgba(255,255,255,0.45)', 'left', '600');
      UI.text(ctx, (r.date || '').slice(5), W - 60, yy + 16, 11, 'rgba(255,255,255,0.4)', 'right', '500');
    });

    if (help) H.help(ctx);
    UI.text(ctx, G.PLANES.length + (G.PLANES.length > 1 ? ' PLANES · ' : ' PLANE · ') + G.STAGES.length + ' STAGES', W / 2, HH - 16, 10, 'rgba(255,255,255,0.3)', 'center', '600');
  };

  // ----- 출격 준비 (챕터 고르기 + 참가). 비행기는 홈 → "비행기" 에서 고른 것 -----
  H.select = (ctx, sel, frame) => {
    const { W, H: HH } = G.CFG;
    const I = G.input;
    ctx.fillStyle = 'rgba(6,8,24,0.35)'; ctx.fillRect(0, 0, W, HH);
    UI.button(ctx, 16, 18, 76, 36, '‹ 홈', () => I.tapSys('back'), { px: 14, arrow: false, r: 18 });
    UI.text(ctx, '출격 준비', W / 2, 48, 26, '#fff', 'center', '800');
    UI.text(ctx, '챕터를 고르고 출격!', W / 2, 70, 12, 'rgba(255,255,255,0.5)', 'center', '500');

    // 챕터 카드
    G.CHAPTERS.forEach((c, i) => {
      const y = 86 + i * 96, on = i === sel.ch, open = G.save.chapterOpen(i + 1);
      UI.card(ctx, 24, y, W - 48, 84, { r: 18, active: on, glow: on ? 'rgba(255,43,214,0.45)' : null });
      UI.buttons.push({ x: 24, y, w: W - 48, h: 84, fn: () => { sel.ch = i; G.sfx.play('select'); } });
      UI.text(ctx, c.name, 46, y + 32, 20, open ? (on ? '#fff' : 'rgba(255,255,255,0.8)') : 'rgba(255,255,255,0.35)', 'left', '900');
      UI.text(ctx, open ? c.sub : '🔒 ' + c.sub, 46, y + 54, 13, open ? UI.NEON.a : 'rgba(255,255,255,0.35)', 'left', '700');
      const st = G.STAGES.slice(c.from, c.to + 1).map((s) => s.sub.split(' — ')[0]).join(' · ');
      UI.text(ctx, st, 46, y + 72, 9, 'rgba(255,255,255,0.45)', 'left', '500');
      UI.text(ctx, `STAGE ${c.from + 1}~${c.to + 1}`, W - 44, y + 54, 11, 'rgba(255,255,255,0.5)', 'right', '700');
      if (!open) UI.text(ctx, `CHAPTER ${i} 를 깨면 열려요`, W - 44, y + 32, 11, 'rgba(255,255,255,0.45)', 'right', '600');
      else if (G.save.chapterOpen(i + 2) ) UI.text(ctx, '✓ CLEAR', W - 44, y + 32, 12, '#69f0ae', 'right', '800');
    });

    // 1P · 2P 카드 (고른 비행기)
    const cy = 86 + G.CHAPTERS.length * 96 + 8;
    for (const n of [1, 2]) {
      const s = sel[n], cx = n === 1 ? W * 0.26 : W * 0.74, x = cx - 108;
      UI.card(ctx, x, cy, 216, 236, { r: 20, active: s.joined, glow: s.joined ? pColor[n] + '66' : null });
      UI.text(ctx, n + 'P', cx, cy + 30, 20, pColor[n], 'center', '900');
      if (!s.joined) {
        if (blink(frame)) UI.text(ctx, '참가하려면', cx, cy + 100, 14, 'rgba(255,255,255,0.6)', 'center', '600');
        UI.text(ctx, n === 1 ? '총 버튼 (J)' : '총 버튼 (숫자1 / .)', cx, cy + 122, 12, 'rgba(255,255,255,0.45)', 'center', '500');
        UI.button(ctx, cx - 66, cy + 146, 132, 44, '+ 참가', () => I.tap(n, 'fire'), { primary: true, px: 15 });
        continue;
      }
      const pl = G.PLANES[G.save.selected(n)], col = n === 2 && pl.color2 ? pl.color2 : pl.color;
      const g = ctx.createRadialGradient(cx, cy + 86, 5, cx, cy + 86, 70);
      g.addColorStop(0, col + '55'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(x, cy + 40, 216, 100);
      G.draw.plane(ctx, cx, cy + 86 + Math.sin(frame * 0.06 + n) * 3, pl, 0, 2, n);
      UI.text(ctx, pl.name, cx, cy + 152, 20, col, 'center', '900');
      const hp = pl.hp + G.CFG.UP_HP * G.save.level(pl.id, 'hp');
      UI.text(ctx, `체력 ${hp}칸 · ${pl.charge.name}`, cx, cy + 172, 10, 'rgba(255,255,255,0.6)', 'center', '600');
      UI.button(ctx, cx - 50, cy + 186, 100, 34, '나가기', () => I.tap(n, 'bomb'), { px: 12, arrow: false, r: 17 });
    }

    const first = [1, 2].find((n) => sel[n].joined) || 1;
    const open = G.save.chapterOpen(sel.ch + 1);
    UI.button(ctx, 70, cy + 252, W - 140, 56, open ? `✈  ${G.CHAPTERS[sel.ch].name} 출격!` : '🔒 아직 잠김', () => I.tap(first, 'fire'),
      { primary: open, disabled: !open, px: 19, r: 28 });
    if (sel.msgT > 0) glowText(ctx, sel.msg, W / 2, cy + 330, 15, '#ffd54f', 12);
    UI.text(ctx, '좌우·위아래 = 챕터 · 총 = 참가 / 출격 · 폭탄 = 나가기 · 비행기는 홈 → 비행기', W / 2, HH - 16, 10, 'rgba(255,255,255,0.4)', 'center', '500');
  };

  H.pause = (ctx) => {
    const { W, H: HH } = G.CFG;
    ctx.fillStyle = 'rgba(4,6,20,0.6)'; ctx.fillRect(0, 0, W, HH);
    UI.card(ctx, 70, HH / 2 - 120, W - 140, 240, { r: 24, glow: 'rgba(77,208,225,0.4)' });
    UI.text(ctx, '일시정지', W / 2, HH / 2 - 66, 32, '#fff', 'center', '900');
    UI.button(ctx, 110, HH / 2 - 36, W - 220, 50, '▶  계속하기 (P)', () => G.input.tapSys('pause'), { primary: true, px: 17 });
    UI.button(ctx, 110, HH / 2 + 26, W - 220, 46, '그만하고 홈으로 (Esc)', () => G.input.tapSys('back'), { px: 14, arrow: false, r: 23 });
    UI.text(ctx, '그만해도 코인은 받아요', W / 2, HH / 2 + 98, 11, 'rgba(255,255,255,0.45)', 'center', '500');
  };

  H.over = (ctx, game, frame, cleared) => {
    const { W, H: HH } = G.CFG;
    ctx.fillStyle = 'rgba(4,6,20,0.65)'; ctx.fillRect(0, 0, W, HH);
    UI.card(ctx, 40, HH / 2 - 190, W - 80, 380, { r: 24, glow: cleared ? 'rgba(105,240,174,0.5)' : 'rgba(255,82,82,0.4)' });
    if (cleared) {
      glowText(ctx, 'ALL CLEAR!', W / 2, HH / 2 - 128, 42, '#69f0ae', 26);
      UI.text(ctx, (G.CHAPTERS[game.chapter || 0] || G.CHAPTERS[0]).ending, W / 2, HH / 2 - 96, 13, '#ffd54f', 'center', '700');
      if ((game.chapter || 0) + 1 < G.CHAPTERS.length) UI.text(ctx, G.CHAPTERS[(game.chapter || 0) + 1].name + ' 가 열렸어요!', W / 2, HH / 2 - 76, 12, '#69f0ae', 'center', '700');
    } else {
      glowText(ctx, 'GAME OVER', W / 2, HH / 2 - 118, 42, '#ff5252', 22);
    }
    UI.text(ctx, 'SCORE', W / 2, HH / 2 - 56, 11, 'rgba(255,255,255,0.5)', 'center', '700');
    UI.text(ctx, pad(game.score), W / 2, HH / 2 - 26, 30, '#fff', 'center', '800');
    if (game.newHi) glowText(ctx, '★ 최고 점수! ★', W / 2, HH / 2 + 4, 16, '#ffd54f', 12);
    UI.text(ctx, '도달: ' + (G.STAGES[game.stage] ? G.STAGES[game.stage].name : ''), W / 2, HH / 2 + 26, 11, 'rgba(255,255,255,0.5)', 'center', '600');
    const cy = HH / 2 + 66;
    UI.rr(ctx, W / 2 - 110, cy - 26, 220, 40, 20); ctx.fillStyle = 'rgba(255,202,40,0.12)'; ctx.fill();
    G.draw.spr(ctx, G.SPR.get('coin'), W / 2 - 80, cy - 6, 3);
    UI.text(ctx, '+' + (game.coinsEarned || 0).toLocaleString(), W / 2 - 58, cy + 2, 20, '#ffca28', 'left', '800');
    UI.text(ctx, `점수 ${Math.floor(game.score / G.CFG.COIN_SCORE_DIV)} + 메달 ${game.medals || 0} + 보스 ${(game.bosses || 0) * G.CFG.COIN_BOSS}`, W / 2, cy + 32, 11, 'rgba(255,255,255,0.5)', 'center', '500');
    if (game.endT > 90) UI.button(ctx, W / 2 - 100, HH / 2 + 118, 200, 48, '다음 ›', () => G.input.tap(1, 'fire'), { primary: true, px: 17 });
  };

  // ----- 랭킹 이름 넣기 -----
  H.name = (ctx, ne, game, frame) => {
    const { W, H: HH } = G.CFG;
    const I = G.input;
    ctx.fillStyle = 'rgba(4,6,20,0.8)'; ctx.fillRect(0, 0, W, HH);
    glowText(ctx, 'NEW RECORD!', W / 2, 160, 38, '#ffd54f', 24);
    UI.text(ctx, 'SCORE ' + pad(game.score), W / 2, 200, 18, '#fff', 'center', '700');
    UI.text(ctx, '팀 이름을 넣어 줘 (3글자)', W / 2, 256, 15, 'rgba(255,255,255,0.7)', 'center', '600');
    const CH = G.rank.CHARS;
    for (let i = 0; i < 3; i++) {
      const x = W / 2 + (i - 1) * 90, on = i === ne.pos;
      const sel = () => { ne.pos = i; };
      UI.button(ctx, x - 26, 276, 52, 36, '▲', () => { sel(); I.tap(1, 'up'); }, { px: 14, arrow: false, r: 12 });
      UI.card(ctx, x - 34, 320, 68, 84, { r: 16, active: on, glow: on ? 'rgba(255,213,79,0.5)' : null });
      UI.buttons.push({ x: x - 34, y: 320, w: 68, h: 84, fn: sel });
      UI.text(ctx, CH[ne.chars[i]], x, 378, 44, on && blink(frame, 15) ? '#ffd54f' : '#fff', 'center', '900');
      UI.button(ctx, x - 26, 412, 52, 36, '▼', () => { sel(); I.tap(1, 'down'); }, { px: 14, arrow: false, r: 12 });
    }
    UI.button(ctx, W / 2 - 100, 480, 200, 50, '완료 ✓', () => { ne.pos = 2; I.tap(1, 'fire'); }, { primary: true, px: 18 });
    UI.text(ctx, '위아래 = 글자 · 좌우 = 칸 · 총 = 다음 칸 / 끝 · 폭탄 = 앞 칸', W / 2, 566, 11, 'rgba(255,255,255,0.45)', 'center', '500');
    UI.text(ctx, '1P · 2P 누구나 조작 가능', W / 2, 588, 11, 'rgba(255,255,255,0.35)', 'center', '500');
  };
})();
