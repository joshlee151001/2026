// ===== 메뉴 버튼 (마우스 클릭 · 터치) + 네온 미래(2026) 디자인 도구 =====
// 색: NEON.a (시안) · NEON.b (핑크) — 여기만 바꾸면 메뉴 색이 다 바뀜
// 화면을 그릴 때 버튼을 등록해 두고, 클릭/터치하면 그 버튼의 일을 다음 프레임에 실행함.
// 게임 조작은 키보드 그대로, 메뉴만 클릭 · 터치 가능.
G.ui = (function () {
  const FONT = '"Segoe UI", "Malgun Gothic", "맑은 고딕", sans-serif';
  let btns = [], pending = null;
  const NEON = { a: '#00f0ff', b: '#ff2bd6', c: '#b388ff' };
  const mouse = { x: -1, y: -1 };

  function rr(ctx, x, y, w, h, r) {                      // 둥근 네모 경로
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  const inside = (x, y, w, h) => mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;

  // 유리 느낌 카드
  function card(ctx, x, y, w, h, opt = {}) {
    const r = opt.r ?? 16;
    ctx.save();
    if (opt.glow) { ctx.shadowColor = opt.glow; ctx.shadowBlur = 18; }
    rr(ctx, x, y, w, h, r);
    const gr = ctx.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, opt.top || 'rgba(34,14,66,0.72)');
    gr.addColorStop(1, opt.bottom || 'rgba(10,4,28,0.86)');
    ctx.fillStyle = gr;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = opt.active ? 2 : 1;
    if (opt.active) {
      const bg = ctx.createLinearGradient(x, y, x + w, y + h);
      bg.addColorStop(0, NEON.a); bg.addColorStop(1, NEON.b);
      ctx.strokeStyle = bg;
    } else ctx.strokeStyle = 'rgba(0,240,255,0.22)';
    ctx.stroke();
    // 위쪽 반짝 줄
    rr(ctx, x + 1, y + 1, w - 2, Math.min(18, h / 2), r);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fill();
    // 네온 모서리 표시 (미래 느낌)
    ctx.fillStyle = opt.active ? NEON.b : 'rgba(0,240,255,0.55)';
    ctx.fillRect(x + r, y - 1, 14, 2); ctx.fillRect(x + w - r - 14, y + h - 1, 14, 2);
    ctx.restore();
  }

  function text(ctx, str, x, y, px, color = '#fff', align = 'center', weight = '700') {
    ctx.font = `${weight} ${px}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  // 버튼: 그리기 + 클릭 등록.  opt: sub(작은 글씨), active(선택됨), color(강조색), disabled, px(글씨 크기)
  function button(ctx, x, y, w, h, label, fn, opt = {}) {
    const hov = !opt.disabled && inside(x, y, w, h);
    const active = opt.active || hov;
    const t = (G.frameCount || 0);
    if (opt.primary) {                                     // 주 버튼: 색 그라데이션
      ctx.save();
      ctx.shadowColor = opt.color || NEON.b; ctx.shadowBlur = active ? 28 : 14;
      rr(ctx, x, y, w, h, opt.r ?? h / 2);
      const gr = ctx.createLinearGradient(x, y, x + w, y + h);
      gr.addColorStop(0, opt.color || NEON.a); gr.addColorStop(1, opt.color2 || NEON.b);
      ctx.fillStyle = gr; ctx.globalAlpha = opt.disabled ? 0.4 : 1; ctx.fill();
      ctx.restore();
    } else {
      card(ctx, x, y, w, h, { active, r: opt.r ?? 14, glow: active ? 'rgba(255,43,214,0.55)' : null });
    }
    const px = opt.px || 18;
    const ty = opt.sub ? y + h / 2 + px * 0.05 : y + h / 2 + px * 0.36;
    text(ctx, label, x + w / 2 + (opt.dx || 0), ty, px, opt.disabled ? '#777' : (opt.textColor || '#fff'));
    if (opt.sub) text(ctx, opt.sub, x + w / 2, y + h / 2 + px * 0.05 + 18, 11, 'rgba(255,255,255,0.55)', 'center', '500');
    if (active && opt.arrow !== false && !opt.primary) {   // 선택 표시 (작은 화살표, 살짝 움직임)
      text(ctx, '›', x + w - 18 + Math.sin(t * 0.15) * 2, y + h / 2 + 7, 22, NEON.a);
    }
    if (!opt.disabled && fn) btns.push({ x, y, w, h, fn });
  }

  // 그림 없이 누르는 자리만 등록 (게임 중 터치 버튼). silent = 딸깍 소리 없음
  function zone(x, y, w, h, fn, silent) { btns.push({ x, y, w, h, fn, silent }); }

  // 화면 아무 데나 누르면 (예: 타이틀)
  function anywhere(fn) { btns.unshift({ x: 0, y: 0, w: G.CFG.W, h: G.CFG.H, fn }); }

  function attach(canvas) {
    const toGame = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (G.CFG.W / r.width), y: (e.clientY - r.top) * (G.CFG.H / r.height) };
    };
    canvas.addEventListener('pointermove', (e) => { const p = toGame(e); mouse.x = p.x; mouse.y = p.y; });
    canvas.addEventListener('pointerdown', (e) => {
      if (G.sfx) G.sfx.unlock();
      const p = toGame(e); mouse.x = p.x; mouse.y = p.y;
      let hitBtn = false;
      for (let i = btns.length - 1; i >= 0; i--) {          // 위에 그려진 버튼부터
        const b = btns[i];
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { pending = b.fn; if (!b.silent) G.sfx.play('click'); hitBtn = true; break; }
      }
      // 버튼이 아니면 → 게임 중 터치 조종 (끌기 = 이동, 대고 있기 = 총)
      if (!hitBtn && G.touch.start(e.pointerId, p.x, p.y)) {
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', (e) => { const p = toGame(e); G.touch.move(e.pointerId, p.x, p.y); });
    const up = (e) => G.touch.end(e.pointerId);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('lostpointercapture', up);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());   // 길게 눌러도 메뉴 안 뜨게
    canvas.addEventListener('pointerleave', () => { mouse.x = -1; mouse.y = -1; });
  }

  return {
    FONT, NEON, rr, card, text, button, zone, anywhere, attach, inside,
    begin() { btns = []; },
    take() { const f = pending; pending = null; return f; },
    _tapAt(x, y) {                                          // 테스트용: (x, y) 를 누른 것처럼
      for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { pending = b.fn; return true; } }
      return false;
    },
    get buttons() { return btns; },
  };
})();
