// ===== 키보드 입력 =====
// 키를 바꾸고 싶으면 KEYMAP 만 고치면 됨. (이름은 e.code 값: KeyA, ArrowUp, Numpad1 ...)
// 노트북처럼 숫자패드가 없으면 2P 는 . (총) / (폭탄) , (목숨 주기) 로도 됨.
G.KEYMAP = {
  1: { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'],
       fire: ['KeyJ', 'Touch1'], bomb: ['KeyK'], give: ['KeyL'] },
  2: { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'],
       fire: ['Numpad1', 'Period', 'Touch2'], bomb: ['Numpad2', 'Slash'], give: ['Numpad3', 'Comma'] },
};
G.SYSKEYS = { pause: ['KeyP'], mute: ['KeyM'], back: ['Escape'] };

(function () {
  const down = new Set();   // 지금 누르고 있는 키
  const hit = new Set();    // 이번 프레임에 "새로" 누른 키
  const noScroll = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Slash']);

  addEventListener('keydown', (e) => {
    if (noScroll.has(e.code)) e.preventDefault();
    if (!down.has(e.code)) hit.add(e.code);   // 꾹 누를 때 반복 입력은 무시
    down.add(e.code);
    if (G.sfx) G.sfx.unlock();                // 브라우저는 키를 한 번 눌러야 소리가 남
  });
  addEventListener('keyup', (e) => down.delete(e.code));
  addEventListener('blur', () => {
    down.clear(); ptrs.clear();
    if (G.onBlur) G.onBlur();                 // 다른 창 누르면 자동 일시정지
  });

  G.input = {
    held: (codes) => codes.some((c) => down.has(c)),
    pressed: (codes) => codes.some((c) => hit.has(c)),
    p: (n, act) => G.input.held(G.KEYMAP[n][act]),       // n번 플레이어가 누르고 있나
    pp: (n, act) => G.input.pressed(G.KEYMAP[n][act]),   // n번 플레이어가 방금 눌렀나
    sys: (act) => G.input.pressed(G.SYSKEYS[act]),
    endFrame: () => hit.clear(),
    // 마우스 · 터치 버튼이 "키를 누른 것처럼" 만들어 줌 (메뉴용, ui.js)
    tap: (n, act) => hit.add(G.KEYMAP[n][act][0]),
    tapSys: (act) => hit.add(G.SYSKEYS[act][0]),
    _down: down, _hit: hit,  // 테스트용
  };

  // ----- 터치 (게임 중) -----
  //  손가락을 대면 = 총 꾹 (Touch1 / Touch2 키를 누른 것처럼)
  //  손가락을 끌면 = 비행기가 끈 만큼 따라 움직임 (비행기를 손가락으로 안 가려도 됨)
  //  손가락을 떼면 = 차지가 모임 → 다시 대면 차지샷
  const ptrs = new Map();                       // 손가락 번호 → { n: 몇 P, x, y }
  const move = { 1: { x: 0, y: 0 }, 2: { x: 0, y: 0 } };
  G.touch = {
    used: false,          // 한 번이라도 터치로 했으면 화면에 터치 버튼을 보여 줌
    active: false,        // 게임 중 (일시정지 아님) 일 때만 main.js 가 true
    pick: null,           // (x, y) → 몇 P 를 움직일지 (main.js 가 정함)
    start(id, x, y) {
      if (!this.active) return false;
      const n = this.pick ? this.pick(x, y) : 1;
      if (!n) return false;
      ptrs.set(id, { n, x, y });
      const code = 'Touch' + n;
      if (!down.has(code)) hit.add(code);
      down.add(code);
      this.used = true;
      return true;
    },
    move(id, x, y) {
      const t = ptrs.get(id);
      if (!t) return;
      if (this.active) { move[t.n].x += x - t.x; move[t.n].y += y - t.y; }
      t.x = x; t.y = y;
    },
    end(id) {
      const t = ptrs.get(id);
      if (!t) return;
      ptrs.delete(id);
      if (![...ptrs.values()].some((q) => q.n === t.n)) down.delete('Touch' + t.n);
    },
    // n번 플레이어가 이번 프레임에 움직일 만큼 (한 프레임 최대 max — 빠른 비행기는 더 빨리 따라옴)
    take(n, max) {
      const m = move[n], k = Math.hypot(m.x, m.y);
      let dx = m.x, dy = m.y;
      if (k > max) { dx *= max / k; dy *= max / k; }
      m.x -= dx; m.y -= dy;
      return { dx, dy };
    },
    clear() { for (const n of [1, 2]) move[n].x = move[n].y = 0; },
    get count() { return ptrs.size; },
  };
})();
