// ===== 키보드 입력 =====
// 키를 바꾸고 싶으면 KEYMAP 만 고치면 됨. (이름은 e.code 값: KeyA, ArrowUp, Numpad1 ...)
// 노트북처럼 숫자패드가 없으면 2P 는 . (총) / (폭탄) , (목숨 주기) 로도 됨.
G.KEYMAP = {
  1: { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'],
       fire: ['KeyJ'], bomb: ['KeyK'], give: ['KeyL'] },
  2: { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'],
       fire: ['Numpad1', 'Period'], bomb: ['Numpad2', 'Slash'], give: ['Numpad3', 'Comma'] },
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
    down.clear();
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
})();
