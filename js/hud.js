// ===== 화면 글씨 (점수판, 타이틀, 선택, 대화, 일시정지, 게임 오버, 이름 넣기) =====
G.hud = {};

(function () {
  const H = G.hud;
  const FONT = '"Malgun Gothic", "맑은 고딕", sans-serif';
  const font = (px, bold = true) => `${bold ? 'bold ' : ''}${px}px ${FONT}`;

  function text(ctx, str, x, y, px, color = '#fff', align = 'center') {
    ctx.font = font(px);
    ctx.textAlign = align;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.strokeText(str, x, y);
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }
  H.text = text;

  const pad = (n) => String(Math.floor(n)).padStart(8, '0');
  const blink = (f, speed = 30) => Math.floor(f / speed) % 2 === 0;
  const keyName = { 1: { give: 'L' }, 2: { give: '숫자3' } };

  // ----- 게임 중 점수판 -----
  H.play = (ctx, game, frame) => {
    const { W, H: HH } = G.CFG;
    text(ctx, 'SCORE ' + pad(game.score), 10, 24, 16, '#fff', 'left');
    text(ctx, 'HI ' + pad(Math.max(G.hiscore, game.score)), W - 10, 24, 16, '#ffd54f', 'right');

    // 플레이어 정보 (1P 왼쪽 아래, 2P 오른쪽 아래)
    for (const p of game.players) {
      const left = p.n === 1;
      const x = left ? 10 : W - 10, al = left ? 'left' : 'right';
      const mate = game.players.find((q) => q !== p);
      if (p.out) {
        text(ctx, p.n + 'P GAME OVER', x, HH - 32, 13, '#888', al);
        if (mate && !mate.out && mate.lives >= 2) {
          if (blink(frame, 20)) text(ctx, `${mate.n}P가 ${keyName[mate.n].give} 누르면 부활!`, x, HH - 14, 12, '#69f0ae', al);
        }
        continue;
      }
      text(ctx, `${p.n}P ${p.plane.name}  ♥${p.lives}`, x, HH - 50, 13, p.plane.color, al);
      text(ctx, 'B ' + '●'.repeat(p.bombs) + '○'.repeat(G.CFG.BOMB_MAX - p.bombs), x, HH - 32, 13, '#b9f6ca', al);
      text(ctx, 'P ' + '■'.repeat(p.power) + '□'.repeat(G.CFG.POWER_MAX - p.power), x, HH - 14, 13, '#ff8a80', al);
      if (mate && mate.out && p.lives >= 2) text(ctx, `${keyName[p.n].give} = ${mate.n}P에게 목숨 주기`, x, HH - 68, 12, '#69f0ae', al);
    }

    // 보스 체력
    const b = game.boss;
    if (b && b.phase > 0 && b.phase < 4) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(40, 36, W - 80, 10);
      ctx.fillStyle = b.phase >= 2 ? '#ff5252' : '#ffca28';
      ctx.fillRect(40, 36, (W - 80) * (b.hp / b.maxHp), 10);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(40, 36, W - 80, 10);
      text(ctx, b.def.name + (b.phase >= 2 ? ' (변신!)' : ''), W / 2, 62, 12);
    }

    // 비장의 무기 이름 (처음 1초 남짓)
    const bm = game.bomb;
    if (bm.time > 0 && bm.max - bm.time < 70) {
      const k = bm.max - bm.time, s = Math.min(1, k / 8);
      const color = bm.combo ? `hsl(${(k * 15) % 360},100%,70%)` : '#fff';
      text(ctx, bm.name + '!', W / 2, HH * 0.42, Math.round(20 + s * (bm.combo ? 22 : 16)), color);
      if (bm.combo) text(ctx, '합체 비장의 무기', W / 2, HH * 0.42 + 30, 14, '#fff59d');
    }

    // 가운데 큰 글씨 (STAGE 1, WARNING, STAGE CLEAR)
    const bn = game.banner;
    if (bn && bn.t > 0) {
      const warn = bn.text === 'WARNING';
      if (!warn || blink(frame, 15)) text(ctx, bn.text, W / 2, HH / 2 - 20, 40, warn ? '#ff1744' : '#fff');
      if (bn.sub) text(ctx, bn.sub, W / 2, HH / 2 + 16, 18, '#ddd');
    }

    if (game.dialog) H.dialog(ctx, game.dialog, frame);
    if (G.sfx.muted) text(ctx, '소리 끔 (M)', W / 2, 24, 11, '#aaa');
  };

  // ----- 대화창 -----
  function wrap(ctx, str, maxW) {
    ctx.font = font(15, false);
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
    const y0 = HH - 230;
    ctx.fillStyle = 'rgba(0,0,20,0.82)';
    ctx.fillRect(12, y0, W - 24, 140);
    ctx.strokeStyle = c.color; ctx.lineWidth = 2;
    ctx.strokeRect(12, y0, W - 24, 140);
    // 얼굴 (픽셀 아트 16x16 → 4배)
    ctx.fillStyle = '#141423'; ctx.fillRect(22, y0 + 12, 68, 68);
    ctx.fillStyle = c.color; ctx.fillRect(24, y0 + 14, 64, 64);
    G.draw.spr(ctx, G.SPR.get('faces')[who], 56, y0 + 46, 4);
    text(ctx, c.tag, 56, y0 + 98, 10, '#aaa');
    text(ctx, c.name, 102, y0 + 32, 16, c.color, 'left');
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    const shown = line.slice(0, Math.floor(d.shown));
    wrap(ctx, shown, W - 140).forEach((l, i) => ctx.fillText(l, 102, y0 + 60 + i * 22));
    if (d.shown >= line.length && blink(frame, 20)) text(ctx, '▼ 총 버튼', W - 30, y0 + 128, 11, '#ccc', 'right');
    text(ctx, 'Esc = 건너뛰기', 30, y0 + 128, 10, '#777', 'left');
  };

  // ----- 타이틀 (조작 설명 ↔ 랭킹 번갈아) -----
  H.title = (ctx, frame, page) => {
    const { W } = G.CFG;
    text(ctx, '2026', W / 2, 170, 90, '#ffd54f');
    text(ctx, '2인 협동 비행 슈팅', W / 2, 215, 20, '#fff');
    if (blink(frame)) text(ctx, '총 버튼 = 시작!', W / 2, 290, 22, '#fff');
    text(ctx, '1P : J        2P : 숫자패드 1  ( 또는 . )', W / 2, 322, 15, '#ccc');
    G.draw.plane(ctx, 120 + Math.sin(frame * 0.03) * 10, 250, G.PLANES[0], 0, 1.2);
    G.draw.plane(ctx, 360 + Math.sin(frame * 0.03 + 2) * 10, 250, G.PLANES[2], 0, 1.2);

    if (page === 0) {
      let y = 390;
      const L = (s, c = '#ccc', px = 13) => { text(ctx, s, W / 2, y, px, c); y += 22; };
      L('조작', '#90caf9', 15);
      L('1P   이동 WASD · 총 J · 폭탄 K · 목숨 주기 L');
      L('2P   이동 방향키 · 총 숫자1 · 폭탄 숫자2 · 목숨 주기 숫자3');
      L('(숫자패드 없으면 2P 는  .  /  ,)', '#999', 12);
      L('일시정지 P · 소리 M', '#ccc');
      y += 10;
      L('알아 두기', '#90caf9', 15);
      L('총을 꾹 = 계속 쏨  ·  3단계부터 유도 미사일');
      L('1.5초 안 쏘면 차지 → 총 = 차지샷');
      L('폭탄 = 비장의 무기 (적 총알 전부 삭제!)');
      L('둘이 거의 동시에 폭탄 = 합체 폭탄', '#ffd54f');
    } else {
      text(ctx, 'TOP 10', W / 2, 390, 20, '#ffd54f');
      const list = G.rank.list();
      if (!list.length) text(ctx, '아직 기록이 없어요', W / 2, 440, 15, '#888');
      list.forEach((r, i) => {
        const y = 422 + i * 26, c = i === 0 ? '#ffd54f' : i < 3 ? '#fff' : '#bbb';
        text(ctx, String(i + 1).padStart(2, ' ') + '.', 90, y, 15, c, 'right');
        text(ctx, r.name, 110, y, 15, c, 'left');
        text(ctx, pad(r.score), 300, y, 15, c, 'right');
        text(ctx, 'ST' + r.stage, 320, y, 12, '#888', 'left');
        text(ctx, (r.date || '').slice(5), 400, y, 12, '#888', 'left');
      });
    }
  };

  // ----- 비행기 선택 -----
  H.select = (ctx, sel, frame) => {
    const { W } = G.CFG;
    text(ctx, '비행기 선택', W / 2, 70, 30, '#fff');
    for (const n of [1, 2]) {
      const s = sel[n], cx = n === 1 ? W * 0.27 : W * 0.73;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(cx - 110, 110, 220, 480);
      text(ctx, n + 'P', cx, 145, 24, n === 1 ? '#4fc3f7' : '#ffb74d');
      if (!s.joined) {
        if (blink(frame)) text(ctx, '총 버튼으로 참가', cx, 320, 16, '#aaa');
        text(ctx, n === 1 ? '(J)' : '(숫자1 또는 .)', cx, 345, 13, '#888');
        continue;
      }
      const pl = G.PLANES[s.plane];
      G.draw.plane(ctx, cx, 230, pl, 0, 2.2);
      text(ctx, '◀  ' + pl.name + '  ▶', cx, 310, 22, pl.color);
      text(ctx, pl.desc, cx, 336, 13, '#ddd');
      text(ctx, '속도 ' + '★'.repeat(Math.max(1, Math.round((pl.speed - 3.3) * 1.4))), cx, 360, 13, '#ccc');
      text(ctx, '차지샷', cx, 392, 12, '#90caf9');
      text(ctx, pl.charge.name, cx, 410, 14, '#fff');
      text(ctx, '비장의 무기', cx, 438, 12, '#ffd54f');
      text(ctx, pl.bomb.name, cx, 456, 14, '#fff');
      text(ctx, pl.bomb.desc, cx, 474, 11, '#aaa');
      if (s.ready) text(ctx, '준비 완료!', cx, 530, 22, '#69f0ae');
      else {
        text(ctx, '좌우로 고르기', cx, 520, 13, '#aaa');
        text(ctx, '총 = 결정 / 폭탄 = 취소', cx, 542, 13, '#aaa');
      }
    }
    if (sel.countdown > 0) text(ctx, Math.ceil(sel.countdown / 60) + '초 뒤 시작!', W / 2, 640, 22, '#ffd54f');
    text(ctx, '내 비행기만 고를 수 있어요 (상점에서 사기)', W / 2, 672, 12, '#888');
    text(ctx, 'Esc = 홈으로', W / 2, 695, 12, '#777');
  };

  H.pause = (ctx) => {
    const { W, H: HH } = G.CFG;
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, HH);
    text(ctx, '일시정지', W / 2, HH / 2, 40);
    text(ctx, 'P 를 누르면 계속', W / 2, HH / 2 + 40, 16, '#ccc');
    text(ctx, 'Esc = 그만하고 홈으로 (코인은 받아요)', W / 2, HH / 2 + 70, 13, '#999');
  };

  H.over = (ctx, game, frame, cleared) => {
    const { W, H: HH } = G.CFG;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, HH);
    if (cleared) {
      text(ctx, 'ALL CLEAR!', W / 2, HH / 2 - 90, 46, '#69f0ae');
      text(ctx, 'TO BE CONTINUED…  다음: 사막 기지', W / 2, HH / 2 - 50, 16, '#ffd54f');
    } else {
      text(ctx, 'GAME OVER', W / 2, HH / 2 - 60, 46, '#ff5252');
    }
    text(ctx, 'SCORE ' + pad(game.score), W / 2, HH / 2, 22);
    if (game.newHi) text(ctx, '최고 점수!', W / 2, HH / 2 + 34, 20, '#ffd54f');
    const cy = HH / 2 + 74;
    G.draw.spr(ctx, G.SPR.get('coin'), W / 2 - 86, cy - 6, 3);
    text(ctx, '코인 +' + (game.coinsEarned || 0).toLocaleString(), W / 2 - 66, cy, 20, '#ffca28', 'left');
    text(ctx, `(점수 ${Math.floor(game.score / G.CFG.COIN_SCORE_DIV)} + 메달 ${game.medals || 0} + 보스 ${(game.bosses || 0) * G.CFG.COIN_BOSS})`, W / 2, cy + 24, 11, '#aaa');
    if (game.endT > 90 && blink(frame)) text(ctx, '총 버튼 = 다음', W / 2, HH / 2 + 140, 16, '#ccc');
  };

  // ----- 랭킹 이름 넣기 -----
  H.name = (ctx, ne, game, frame) => {
    const { W, H: HH } = G.CFG;
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(0, 0, W, HH);
    text(ctx, 'NEW RECORD!', W / 2, 180, 40, '#ffd54f');
    text(ctx, 'SCORE ' + pad(game.score), W / 2, 225, 20);
    text(ctx, '팀 이름을 넣어 줘 (3글자)', W / 2, 290, 16, '#ccc');
    const CH = G.rank.CHARS;
    for (let i = 0; i < 3; i++) {
      const x = W / 2 + (i - 1) * 70, on = i === ne.pos;
      ctx.fillStyle = on ? 'rgba(255,213,79,0.25)' : 'rgba(255,255,255,0.08)';
      ctx.fillRect(x - 28, 320, 56, 70);
      text(ctx, CH[ne.chars[i]], x, 372, 44, on && blink(frame, 15) ? '#ffd54f' : '#fff');
      if (on) { text(ctx, '▲', x, 312, 14, '#ffd54f'); text(ctx, '▼', x, 410, 14, '#ffd54f'); }
    }
    text(ctx, '위아래 = 글자 바꾸기 · 좌우 = 칸 옮기기', W / 2, 470, 13, '#aaa');
    text(ctx, '총 = 다음 칸 / 끝 · 폭탄 = 앞 칸', W / 2, 494, 13, '#aaa');
    text(ctx, '1P · 2P 누구나 조작 가능', W / 2, 518, 12, '#777');
  };
})();
