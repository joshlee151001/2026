// ===== 픽셀 아트 (도트 그림) =====
// 그림을 글자로 그려 둠: 글자 하나 = 점 하나. '.' = 빈칸. 글자마다 색은 pal(팔레트)에서 정함.
// mirror: 왼쪽 반 + 가운데 줄만 그리면 오른쪽은 자동으로 거울처럼 그려짐 (좌우 대칭).
// 화면에는 2배 (큰 건 더 크게) 키워서 그림. 부드럽게 번지지 않게 imageSmoothing 끔.
// 보스 · 배경처럼 큰 그림은 코드로 점을 찍어서 만듦 (아래 make… 함수들).
G.SPR = (function () {
  const K = '#141423';                // 테두리 (거의 검정)
  const S = {};
  let built = false;

  // ---------- 도구 ----------
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    return [c, g];
  }
  function fromRows(rows, pal, mirror = true) {
    const lines = mirror ? rows.map((r) => r + r.slice(0, -1).split('').reverse().join('')) : rows;
    const w = Math.max(...lines.map((l) => l.length)), h = lines.length;
    const [c, g] = canvas(w, h);
    lines.forEach((l, y) => {
      for (let x = 0; x < l.length; x++) {
        const col = pal[l[x]];
        if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
      }
    });
    return c;
  }
  // 맞았을 때 하얗게 번쩍이는 버전
  function white(src) {
    const [c, g] = canvas(src.width, src.height);
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }
  const px = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };   // 점이 번지지 않게 정수로
  // 점으로 된 타원 (한 줄씩 채움 → 계단 모양 테두리)
  function ell(g, cx, cy, rx, ry, col) {
    cx = Math.round(cx); cy = Math.round(cy); rx = Math.round(rx); ry = Math.max(1, Math.round(ry));
    g.fillStyle = col;
    for (let y = -ry; y <= ry; y++) {
      const hw = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
      g.fillRect(cx - hw, cy + y, hw * 2 + 1, 1);
    }
  }
  // 항상 같은 그림이 나오는 랜덤 (배경용)
  function rng(seed) {
    return () => {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- 플레이어 비행기 (위를 봄) ----------
  // a = 몸 색, b = 그림자, c = 밝은 곳, g = 조종석 유리
  const PLANE_ART = {
    sparrow: [
      '.......k', '......kc', '......kc', '......kg', '.....kcg', '.....kag', '.....kaa', '....kkaa',
      '...kcaaa', '..kcaaab', '.kcaaaab', 'kcaaabba', 'kbbbk.ka', '......ka', '....kcab', '....kkkk',
    ],
    hawk: [
      '.......k', '......kc', '......ka', '......kg', '......kg', '.....kaa', '.....kaa', 'kkkkkkaa',
      'kcccccaa', 'kaaaaaaa', 'kbbbbbaa', 'kkkkkkab', '......ka', '....kkca', '....kbbb', '....kkkk',
    ],
    bulldog: [
      '......kk', '.....kcc', '.....kca', '.....kgg', '..kk.kgg', '.kcakkaa', '.kaakkaa', 'kkaakkaa',
      'kcaaaaaa', 'kaaaaaaa', 'kbaabbaa', 'kkbbkkba', '.kbbk.ka', '.kkkk.kb', '......kb', '......kk',
    ],
    phoenix: [
      '.......k', '......kc', 'k.....ka', 'kk....kg', 'kck..kcg', 'kcak.kag', '.kcakkaa', '.kcaaaaa',
      '..kcaaaa', '..kaaaab', '...kbaab', '....kbaa', '...kcbka', '..kcbk.k', '..kkk.kb', '......kk',
    ],
  };
  Object.assign(PLANE_ART, {
    stinger: [
      '.......k', '......kc', '......ka', '......ka', '......kg', '......kg', '.....kaa', '....kcaa',
      '...kcaab', '..kcaabb', '.kkkbkaa', '......ka', '......ka', '.....kcb', '....kkbk', '....k..k',
    ],
    titan: [
      '.....kkk', '....kccc', '....kcaa', '....kagg', '...kkagg', '..kcaaaa', '.kcaaaaa', 'kcaaaaaa',
      'kaaaaaaa', 'kaaabaaa', 'kbbbbaaa', 'kkkkkbaa', '..kaakba', '..kbbkbb', '..kkkkkk', '........',
    ],
    shadow: [
      '.......k', '......kc', '.....kca', '....kcag', '...kcaag', '..kcaaaa', '.kcaaaaa', 'kcaaaaaa',
      'kaaabaaa', 'kaabbbaa', 'kabbkkba', 'kbbk..kb', 'kkk...kb', '.......k', '........', '........',
    ],
    aurora: [
      '.......k', '......kc', '......kc', '......kg', '....k.kg', '...kckag', '...kaaaa', '..kcaaaa',
      '.kcaaaab', 'kcaaaabb', 'kaaaabba', 'kbbkkkba', '...kc.ka', '..kcbkab', '..kkk.kk', '........',
    ],
  });
  // T-1 (Josh 비행기)
  PLANE_ART.t1 = [
    '.......k', '......kc', '......ka', '......ka', '.....kag', '.....kag', '....kaaa', '...kaaaa',
    '..kcaaab', '.kcaaabb', 'kaaabbaa', 'kkkk.kaa', '.....kaa', '....kbba', '....kkkk', '........',
  ];
  PLANE_ART.t2 = [
    '.......k', '......kc', '......kc', '......ka', '.....kag', '.....kag', '.....kaa', '..k..kaa',
    '.kck.kaa', '.kakkaab', 'kaaaaabb', 'kaabbbaa', 'kbbk.kaa', 'kkk..kba', '.....kkk', '........',
  ];
  const PLANE_PAL2 = {   // 2P 색
    t1: { a: '#43d17a', b: '#1b7a45', c: '#d4ffe6' },
    t2: { a: '#2fc46d', b: '#14603a', c: '#c8ffe0' },
  };
  const PLANE_PAL = {
    t1: { a: '#9c6bff', b: '#5a2fb8', c: '#e8dcff' },
    t2: { a: '#8a4dff', b: '#4a1fa0', c: '#f0e6ff' },
    stinger: { a: '#ffee58', b: '#f57f17', c: '#fffde7' },
    titan:   { a: '#90a4ae', b: '#37474f', c: '#eceff1' },
    shadow:  { a: '#7e57c2', b: '#311b92', c: '#d1c4e9' },
    aurora:  { a: '#64ffda', b: '#00897b', c: '#e0f7fa' },
    sparrow: { a: '#4fc3f7', b: '#0277bd', c: '#e1f5fe' },
    hawk:    { a: '#66bb6a', b: '#1b5e20', c: '#c8e6c9' },
    bulldog: { a: '#ffa726', b: '#bf360c', c: '#ffe0b2' },
    phoenix: { a: '#ff5722', b: '#8d1c0c', c: '#ffd180' },
  };

  // ---------- 적 (아래를 봄) ----------
  const ENEMY_ART = {
    zako: { rows: ['....kk', '....ka', 'kkk.ka', 'kcbkka', 'kaaaaa', 'kaaaaa', 'kbbbaa', '.kk.kg', '....kg', '.....k'],
      pal: { a: '#e53935', b: '#7f0000', c: '#ff8a80', g: '#ffeb3b' } },
    swoop: { rows: ['k.....k', 'kkk..kk', 'kcakkaa', '.kcaaaa', '.kaaaaa', '..kaaab', '..kbaab', '...kbab', '....kag', '.....kg', '......k'],
      pal: { a: '#ab47bc', b: '#4a148c', c: '#e1bee7', g: '#ffeb3b' } },
    shooter: { rows: ['kk..kkkk', 'kckkcccc', 'kcaaaaaa', 'kaaaaaaa', 'kaaaakkk', 'kbbaakdd', 'kbbaakdd', 'kaaaakkk', 'kaaaaaaa', 'kbbbbbbb', '.kkbbbbb', '...kkkkk'],
      pal: { a: '#fb8c00', b: '#a33a00', c: '#ffcc80', d: '#37474f' } },
    big: { rows: [
      '.............kkkk', '...........kkcccc', '..........kbbaaaa', '...........kkaaaa', '..............kaa',
      '..kkk.........kaa', '.kcck.kkkkkkkkkaa', 'kkaakkcccccccccaa', 'kcaaaaaaaaaaaaaaa', 'kaaaaaaaaaaaaaaaa',
      'kbbbaaaabbbbbaaaa', 'kkkbkkkkkkkkkbaaa', '.kbbk.......kbaaa', '..kk.........kaaa', '.............kaag',
      '.............kagg', '..............kgg', '...............kk'],
      pal: { a: '#78909c', b: '#37474f', c: '#cfd8dc', g: '#ffeb3b' } },
    heli: { rows: ['.....k', '...kkk', '.....k', '.....k', '.....k', '....ka', '...kaa', '..kcaa', '..kaaa', '..kaaa', '..kbgg', '...kgg', '....kk'],
      pal: { a: '#558b2f', b: '#33691e', c: '#9ccc65', g: '#b3e5fc' } },
    jet: { rows: ['k....k', 'kk...k', 'kck.ka', '.kckaa', '.kcaaa', '..kaaa', '..kbaa', '...kba', '....kg', '....kg', '.....k'],
      pal: { a: '#26a69a', b: '#004d40', c: '#80cbc4', g: '#ffeb3b' } },
    drone: { rows: ['..kkk', '.kccc', 'kcaaa', 'kaarr', 'kaarr', 'kbaaa', '.kbbb', '..kkk'],
      pal: { a: '#78909c', b: '#37474f', c: '#cfd8dc', r: '#ff1744' } },
    tank: { rows: ['kkk.kk', 'kdkkaa', 'kdkaaa', 'kkkaaa', 'kdkaaa', 'kdkaaa', 'kkkaaa', 'kdkaaa', 'kdkaaa', 'kkkaaa', 'kdkaaa', 'kdkkaa', 'kkk.kk'],
      pal: { a: '#7c8a3a', d: '#3b3b26' } },
    tankTop: { rows: ['..kk', '.kcc', 'kcaa', 'kaaa', 'kaab', '.kbb', '..kk'],
      pal: { a: '#9aa84a', b: '#55602a', c: '#c5d27a' } },
  };

  // ---------- 아이템 · 총알 ----------
  const GLYPH = {
    P: ['1111.', '1...1', '1...1', '1111.', '1....', '1....', '1....'],
    B: ['1111.', '1...1', '1...1', '1111.', '1...1', '1...1', '1111.'],
    H: ['1...1', '1...1', '1...1', '11111', '1...1', '1...1', '1...1'],
  };
  function makeBox(letter, main, dark) {
    const [c, g] = canvas(11, 11);
    px(g, 0, 0, 11, 11, K); px(g, 1, 1, 9, 9, main); px(g, 1, 9, 9, 1, dark); px(g, 9, 1, 1, 9, dark);
    px(g, 1, 1, 8, 1, '#ffffff88');
    GLYPH[letter].forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '1') px(g, 3 + x, 2 + y, 1, 1, '#fff'); }));
    return c;
  }
  function makeMedal(frame, shiny) {
    const [c, g] = canvas(9, 11);
    const hw = [4, 3, 1, 3][frame];
    const gold = shiny ? '#fff59d' : '#e0b030', dark = shiny ? '#ffd54f' : '#9c7a10';
    ell(g, 4, 5, hw, 5, K);
    if (hw > 1) { ell(g, 4, 5, hw - 1, 4, gold); ell(g, 4, 6, Math.max(0, hw - 2), 2, dark); }
    else px(g, 4, 1, 1, 9, gold);
    if (shiny) px(g, 4 - Math.min(hw - 1, 1), 2, 1, 2, '#fff');
    return c;
  }
  function makeCoin() {
    const [c, g] = canvas(9, 9);
    ell(g, 4, 4, 4, 4, K); ell(g, 4, 4, 3, 3, '#ffca28'); ell(g, 4, 4, 2, 2, '#ffa000');
    px(g, 4, 2, 1, 5, '#fff3c4'); px(g, 2, 2, 1, 1, '#fff');
    return c;
  }
  function makeFireball() {
    const [c, g] = canvas(9, 9);
    ell(g, 4, 4, 4, 4, '#d84315'); ell(g, 4, 4, 3, 3, '#ff9800'); ell(g, 4, 4, 2, 2, '#ffeb3b'); px(g, 3, 3, 2, 2, '#fff');
    return c;
  }

  // ---------- 보스 (코드로 점 찍기) ----------
  // 강철 요새: 가로로 긴 비행 요새 (90 x 48 점 → 화면엔 2배)
  function makeFortress(main, angry) {
    const W = 92, H = 50, cx = 46, cy = 25;
    const [c, g] = canvas(W, H);
    const dark = angry ? '#7f1d1d' : '#455a64', light = angry ? '#ffcdd2' : '#cfd8dc';
    // 날개 띠
    px(g, 0, cy - 4, W, 9, K); px(g, 1, cy - 3, W - 2, 7, dark); px(g, 1, cy - 3, W - 2, 1, light);
    px(g, 1, cy - 2, 3, 3, '#ff1744'); px(g, W - 4, cy - 2, 3, 3, '#00e676');          // 날개 끝 불빛
    // 엔진 (위쪽 = 뒤)
    for (const ex of [-26, -13, 13, 26]) { px(g, cx + ex - 3, 2, 7, 6, K); px(g, cx + ex - 2, 3, 5, 4, dark); px(g, cx + ex - 1, 2, 3, 2, '#ffb300'); }
    // 몸통
    ell(g, cx, cy, 40, 21, K);
    ell(g, cx, cy, 39, 20, main);
    ell(g, cx, cy + 7, 34, 12, dark);
    ell(g, cx, cy + 3, 34, 12, main);
    ell(g, cx, cy - 8, 26, 6, light);
    ell(g, cx, cy - 6, 26, 6, main);
    // 장갑 선
    for (let x = -30; x <= 30; x += 6) { px(g, cx + x, cy - 2, 4, 1, K); px(g, cx + x + 3, cy + 9, 4, 1, K); }
    // 창문
    for (let x = -18; x <= 18; x += 4) px(g, cx + x, cy - 11, 2, 2, angry ? '#ff8a80' : '#ffee58');
    // 포탑 3개 (아래 = 앞)
    for (const [tx, r] of [[-28, 4], [0, 6], [28, 4]]) {
      ell(g, cx + tx, cy + 6, r + 1, r + 1, K); ell(g, cx + tx, cy + 6, r, r, '#263238');
      px(g, cx + tx - 1, cy + 6 - r + 1, 2, 1, '#78909c');
      px(g, cx + tx - 1, cy + 6 + r, 3, 6, K); px(g, cx + tx, cy + 6 + r, 1, 5, '#546e7a');
    }
    if (angry) {                                                       // 화난 눈 + 금 간 자국
      ell(g, cx, cy - 6, 5, 3, K); ell(g, cx, cy - 6, 4, 2, '#ff1744'); px(g, cx - 1, cy - 7, 2, 2, '#ffea00');
      for (const [x, y] of [[-20, -8], [-19, -7], [-18, -6], [-17, -6], [18, -4], [19, -3], [21, -3], [22, -2]]) px(g, cx + x, cy + y, 1, 1, K);
    }
    return c;
  }

  // 강철 전함: 세로로 긴 배, 뱃머리가 아래 (54 x 124 점)
  function makeShip(main, angry) {
    const W = 54, H = 126, cx = 27;
    const [c, g] = canvas(W, H);
    const dark = angry ? '#6d1b0b' : '#37474f', light = angry ? '#ffccbc' : '#b0bec5', deck = angry ? '#8d3a1f' : '#5d4037';
    const hw = (y) => (y < 100 ? 23 - (y < 6 ? (6 - y) : 0) : Math.round(23 * Math.sqrt(Math.max(0, 1 - (y - 100) / 25))));
    for (let y = 0; y < 125; y++) { const w = hw(y); px(g, cx - w - 1, y, w * 2 + 3, 1, K); }
    for (let y = 1; y < 124; y++) { const w = hw(y); if (w > 0) { px(g, cx - w, y, w * 2 + 1, 1, main); px(g, cx - w, y, 1, 1, light); px(g, cx + w, y, 1, 1, dark); } }
    // 갑판 (나무색 줄무늬)
    for (let y = 8; y < 108; y++) { const w = Math.max(0, hw(y) - 6); px(g, cx - w, y, w * 2 + 1, 1, y % 4 === 0 ? dark : deck); }
    // 함교 (가운데 건물)
    px(g, cx - 9, 46, 19, 30, K); px(g, cx - 8, 47, 17, 28, light); px(g, cx - 8, 70, 17, 5, dark);
    for (let y = 50; y < 68; y += 5) for (let x = -6; x <= 5; x += 3) px(g, cx + x, y, 2, 2, angry ? '#ff5252' : '#4fc3f7');
    px(g, cx - 3, 38, 7, 9, K); px(g, cx - 2, 39, 5, 7, '#263238');                 // 굴뚝
    // 포탑 (앞뒤 큰 것 + 옆 작은 것)
    for (const ty of [18, 32, 88, 100]) {
      ell(g, cx, ty, 7, 6, K); ell(g, cx, ty, 6, 5, '#263238'); px(g, cx - 2, ty - 3, 4, 1, '#78909c');
      px(g, cx - 2, ty + 5, 1, 7, K); px(g, cx + 2, ty + 5, 1, 7, K);
    }
    for (const [sx, sy] of [[-14, 25], [14, 25], [-14, 77], [14, 77]]) { ell(g, cx + sx, sy, 3, 3, K); ell(g, cx + sx, sy, 2, 2, '#455a64'); }
    if (angry) for (let y = 12; y < 110; y += 14) { px(g, cx - 20, y, 2, 2, '#ff1744'); px(g, cx + 19, y, 2, 2, '#ff1744'); }
    return c;
  }

  // 사막 거대 전차 샌드웜 (100 x 80 점): 양옆 무한궤도 + 큰 포탑
  function makeCrawler(main, angry) {
    const W = 100, H = 82, cx = 50;
    const [c, g] = canvas(W, H);
    const dark = angry ? '#5d1a0a' : '#4e342e', light = angry ? '#ffab91' : '#d7ccc8';
    for (const tx of [2, W - 20]) {                                  // 무한궤도
      px(g, tx, 0, 18, H, K); px(g, tx + 1, 1, 16, H - 2, '#3e3e2e');
      for (let y = 2; y < H - 2; y += 5) px(g, tx + 1, y, 16, 2, '#22221a');
    }
    px(g, 18, 6, W - 36, H - 12, K); px(g, 19, 7, W - 38, H - 14, main);   // 몸통
    px(g, 19, 7, W - 38, 3, light); px(g, 19, H - 12, W - 38, 5, dark);
    for (let y = 14; y < H - 14; y += 10) { px(g, 24, y, 6, 4, dark); px(g, W - 30, y, 6, 4, dark); }
    ell(g, cx, 36, 19, 19, K); ell(g, cx, 36, 18, 18, dark); ell(g, cx, 35, 16, 16, main); ell(g, cx, 32, 9, 7, light); ell(g, cx, 33, 8, 6, main);
    for (const bx of [-6, 3]) { px(g, cx + bx, 50, 4, 30, K); px(g, cx + bx + 1, 50, 2, 29, '#37474f'); }   // 포신 2개 (아래로)
    for (const sx of [-26, 26]) { ell(g, cx + sx, 64, 5, 5, K); ell(g, cx + sx, 64, 4, 4, '#37474f'); px(g, cx + sx - 1, 68, 2, 8, K); }
    if (angry) { ell(g, cx, 34, 5, 4, '#ff1744'); px(g, cx - 1, 33, 2, 2, '#ffea00'); for (let y = 10; y < 70; y += 12) { px(g, 21, y, 2, 2, '#ff1744'); px(g, W - 23, y, 2, 2, '#ff1744'); } }
    return c;
  }

  // 하늘 요새 아크 (104 x 54 점): 커다란 비행선
  function makeArk(main, angry) {
    const W = 104, H = 56, cx = 52, cy = 26;
    const [c, g] = canvas(W, H);
    const dark = angry ? '#4527a0' : '#90a4ae', light = '#ffffff';
    for (const sx of [-40, 40]) { px(g, cx + sx - 6, 2, 12, 12, K); px(g, cx + sx - 5, 3, 10, 10, dark); }   // 꼬리 날개 (위)
    ell(g, cx, cy, 50, 22, K); ell(g, cx, cy, 49, 21, main); ell(g, cx, cy + 6, 44, 13, dark); ell(g, cx, cy + 2, 44, 14, main);
    ell(g, cx, cy - 10, 34, 5, light);
    for (let x = -40; x <= 40; x += 10) px(g, cx + x, cy - 20, 1, 40, '#00000022');                 // 이음매
    px(g, cx - 18, cy + 14, 37, 12, K); px(g, cx - 17, cy + 15, 35, 10, '#455a64');                   // 아래 곤돌라
    for (let x = -14; x <= 12; x += 6) px(g, cx + x, cy + 18, 3, 3, angry ? '#ff5252' : '#ffee58');
    for (const sx of [-46, 46]) { px(g, cx + sx - 4, cy - 2, 8, 10, K); px(g, cx + sx - 3, cy - 1, 6, 8, '#37474f'); px(g, cx + sx - 6, cy + 8, 12, 2, '#cfd8dc'); }   // 엔진 + 프로펠러
    for (const [tx, ty] of [[-24, 8], [24, 8], [0, 12]]) { ell(g, cx + tx, cy + ty, 4, 4, K); ell(g, cx + tx, cy + ty, 3, 3, '#263238'); px(g, cx + tx - 1, cy + ty + 3, 2, 6, K); }
    if (angry) { ell(g, cx, cy - 2, 6, 4, K); ell(g, cx, cy - 2, 5, 3, '#ff1744'); px(g, cx - 1, cy - 3, 2, 2, '#ffea00'); }
    return c;
  }

  // 아이언 코어 (70 x 70 점): 빛나는 금속 공
  function makeCore(main, angry) {
    const W = 70, cx = 35;
    const [c, g] = canvas(W, W);
    const dark = angry ? '#4a0000' : '#263238', light = angry ? '#ff8a80' : '#b0bec5', eye = angry ? '#ff1744' : '#00e5ff';
    ell(g, cx, cx, 33, 33, K); ell(g, cx, cx, 32, 32, dark); ell(g, cx - 2, cx - 2, 29, 29, main);
    ell(g, cx - 10, cx - 12, 10, 6, light); ell(g, cx - 9, cx - 11, 8, 4, main);
    for (let a = 0; a < 8; a++) {                                    // 판넬 무늬
      const x = cx + Math.round(Math.cos(a * Math.PI / 4) * 22), y = cx + Math.round(Math.sin(a * Math.PI / 4) * 22);
      px(g, x - 2, y - 2, 4, 4, dark); px(g, x - 1, y - 1, 2, 2, eye);
    }
    ell(g, cx, cx, 12, 12, K); ell(g, cx, cx, 11, 11, '#000'); ell(g, cx, cx, 8, 8, eye); ell(g, cx, cx, 4, 4, '#ffffff');
    return c;
  }

  // ---------- 땅 포대 ----------
  function makeTurretBase() {
    const [c, g] = canvas(19, 19);
    ell(g, 9, 9, 9, 9, K); ell(g, 9, 9, 8, 8, '#6d5c50'); ell(g, 9, 10, 7, 7, '#4e342e'); ell(g, 9, 9, 6, 6, '#8d6e63');
    for (const [x, y] of [[9, 2], [2, 9], [16, 9], [9, 16]]) px(g, x - 1, y - 1, 2, 2, '#3e2723');
    return c;
  }

  // ---------- 얼굴 (대화창, 16 x 16) ----------
  const FACE = {
    pilot: ['.....kkk', '...kkaaa', '..kaaaaa', '.kaacccc', '.kaaaaaa', 'kaakkkkk', 'kakgwgkk', 'kakgggkk',
      'kaakkkss', 'kassssss', '.kssssss', '.kstssss', '.kssssmm', '..ksssss', '...kkkss', '.....kkk'],
    yoon: ['........', '...kkkkk', '..kaaaaa', '.kaaaaaa', 'kkkkkkyy', '.kbbbbbb', '.khsssss', '.khskkss',
      '.khsssss', '.khsstss', '.kssssss', '.ksshhhh', '.ksshhhh', '..ksssmm', '...kssss', '....kkkk'],
    robot: ['......kk', '....kkdd', '...kdddd', '..kddddd', '.kdddddd', '.kdkkkkk', '.kdkrrrk', '.kdkkkkk',
      '.kdddddd', '.kddkdkd', '.kddkdkd', '.kdddddd', '..kddddd', '...kkddd', '.....kkk', '........'],
  };
  const SKIN = { s: '#ffcc99', t: '#d9935f', m: '#b0504a', w: '#ffffff', g: '#80deea', k: K };

  // ---------- 구름 · 배경 ----------
  function makeCloud(seed) {
    const r = rng(seed), [c, g] = canvas(48, 22);
    const blobs = Array.from({ length: 5 }, (_, i) => [8 + i * 8 + Math.floor(r() * 4), 11 + Math.floor(r() * 4 - 2), 6 + Math.floor(r() * 5), 4 + Math.floor(r() * 3)]);
    for (const [x, y, rx, ry] of blobs) ell(g, x, y + 1, rx, ry, '#b0bec5');
    for (const [x, y, rx, ry] of blobs) ell(g, x, y, rx, ry, '#ffffff');
    return c;
  }

  // 바다 (240 x 480 점, 위아래가 이어지게) — 섬 2개 + 바위섬 2개
  function island(g, r, ix, iy, size) {
    ell(g, ix, iy, 26 * size, 18 * size, '#29b6f6'); ell(g, ix, iy, 22 * size, 15 * size, '#4fc3f7');
    ell(g, ix, iy, 18 * size, 12 * size, '#e6c36a'); ell(g, ix, iy + 1, 16 * size, 10 * size, '#d4a94e');
    ell(g, ix - 2, iy - 1, 13 * size, 8 * size, '#43a047'); ell(g, ix - 3, iy - 2, 9 * size, 5 * size, '#66bb6a');
    for (let i = 0; i < 12 * size; i++) px(g, ix - 12 * size + Math.floor(r() * 22 * size), iy - 7 * size + Math.floor(r() * 12 * size), 2, 2, '#2e7d32');
  }
  function makeSea() {
    const r = rng(2026), [c, g] = canvas(240, 480);
    px(g, 0, 0, 240, 480, '#1565c0');
    for (let i = 0; i < 1800; i++) px(g, Math.floor(r() * 240), Math.floor(r() * 480), 1, 1, r() < 0.5 ? '#1258ab' : '#1976d2');
    for (let i = 0; i < 320; i++) {
      const x = Math.floor(r() * 232), y = Math.floor(r() * 478), l = 3 + Math.floor(r() * 5);
      px(g, x, y, l, 1, '#42a5f5');
      if (r() < 0.3) px(g, x + 1, y, 2, 1, '#e3f2fd');
    }
    island(g, r, 70, 110, 1);
    island(g, r, 175, 340, 0.7);
    for (const [sx, sy] of [[190, 40], [40, 260]]) {
      ell(g, sx, sy, 7, 5, '#4fc3f7'); ell(g, sx, sy, 5, 3, '#8d8d8d'); px(g, sx - 2, sy - 2, 3, 1, '#bdbdbd');
    }
    return c;
  }

  // 항구 도시 (240 x 240 점, 위아래가 이어지게)
  function makeCity() {
    const r = rng(77), [c, g] = canvas(240, 240);
    px(g, 0, 0, 240, 240, '#3b3340');
    // 왼쪽 바다 + 부두
    px(g, 0, 0, 44, 240, '#1a3a5c');
    for (let i = 0; i < 80; i++) px(g, Math.floor(r() * 40), Math.floor(r() * 240), 3, 1, '#2c5c88');
    px(g, 44, 0, 4, 240, '#9e9e9e'); px(g, 47, 0, 1, 240, '#616161');
    for (const y of [20, 100, 180]) { px(g, 22, y, 22, 8, '#8d6e63'); px(g, 22, y + 7, 22, 1, '#4e342e'); }
    // 도로 (120 간격 → 위아래 이어짐)
    for (const y of [55, 175]) { px(g, 48, y, 192, 12, '#2b2b30'); for (let x = 52; x < 240; x += 10) px(g, x, y + 6, 5, 1, '#ffd54f'); }
    for (const x of [130, 200]) { px(g, x, 0, 12, 240, '#2b2b30'); for (let y = 2; y < 240; y += 10) px(g, x + 6, y, 1, 5, '#ffd54f'); }
    // 건물
    const roofs = ['#6d4c41', '#546e7a', '#8d6e63', '#455a64', '#7e57c2', '#5d4037'];
    const blocks = [[50, 0, 78, 53], [50, 69, 78, 104], [50, 189, 78, 51], [144, 0, 54, 53], [144, 69, 54, 104], [144, 189, 54, 51], [214, 0, 26, 53], [214, 69, 26, 104], [214, 189, 26, 51]];
    for (const [bx, by, bw, bh] of blocks) {
      let y = by + 2;
      while (y < by + bh - 8) {
        let x = bx + 2;
        const h = Math.min(10 + Math.floor(r() * 16), by + bh - 2 - y);
        while (x < bx + bw - 6) {
          const w = Math.min(8 + Math.floor(r() * 14), bx + bw - 2 - x);
          const roof = roofs[Math.floor(r() * roofs.length)];
          px(g, x, y, w, h, K); px(g, x + 1, y + 1, w - 2, h - 2, roof); px(g, x + 1, y + h - 3, w - 2, 2, '#00000055');
          for (let i = 0; i < (w * h) / 30; i++) if (r() < 0.6) px(g, x + 2 + Math.floor(r() * (w - 4)), y + 2 + Math.floor(r() * (h - 5)), 1, 1, '#ffe082');
          x += w + 2;
        }
        y += h + 2;
      }
    }
    return c;
  }

  // 사막 (240 x 480 점): 모래 언덕 + 활주로 + 벙커
  function makeDesert() {
    const r = rng(303), [c, g] = canvas(240, 480);
    px(g, 0, 0, 240, 480, '#d9b96e');
    for (let i = 0; i < 1500; i++) px(g, Math.floor(r() * 240), Math.floor(r() * 480), 1, 1, r() < 0.5 ? '#cfae62' : '#e6c987');
    for (let i = 0; i < 40; i++) {                                   // 모래 언덕 줄
      const y = Math.floor(r() * 470), x0 = Math.floor(r() * 200), len = 20 + Math.floor(r() * 40);
      for (let x = 0; x < len; x++) px(g, x0 + x, y + Math.round(Math.sin(x * 0.2) * 2), 1, 2, '#b8954a');
    }
    px(g, 150, 0, 40, 480, '#8d8d8d'); px(g, 152, 0, 36, 480, '#757575');       // 활주로
    for (let y = 4; y < 480; y += 24) px(g, 169, y, 2, 12, '#ffffff');
    for (const [bx, by] of [[30, 60], [80, 200], [40, 330], [210, 140], [205, 400]]) {   // 벙커
      ell(g, bx, by, 14, 10, K); ell(g, bx, by, 13, 9, '#9e8a5c'); ell(g, bx, by - 2, 9, 5, '#b8a36e'); px(g, bx - 4, by + 5, 8, 3, '#3e3e2e');
    }
    for (let i = 0; i < 14; i++) { const x = Math.floor(r() * 140), y = Math.floor(r() * 470); px(g, x, y, 2, 6, '#558b2f'); px(g, x - 2, y + 2, 2, 2, '#558b2f'); px(g, x + 2, y + 1, 2, 2, '#558b2f'); }   // 선인장
    return c;
  }

  // 구름 바다 (240 x 480 점)
  function makeSkyTile() {
    const r = rng(404), [c, g] = canvas(240, 480);
    px(g, 0, 0, 240, 480, '#7ec8f2');
    for (let i = 0; i < 60; i++) {
      const x = Math.floor(r() * 240), y = 20 + Math.floor(r() * 440), rx = 14 + Math.floor(r() * 26), ry = 6 + Math.floor(r() * 10);
      ell(g, x, y + 3, rx, ry, '#b3d9ee'); ell(g, x, y, rx, ry, '#f5fbff'); ell(g, x - 3, y - 2, Math.floor(rx * 0.6), Math.floor(ry * 0.5), '#ffffff');
    }
    return c;
  }

  // 우주 (240 x 480 점): 별 + 성운 + 행성
  function makeSpace() {
    const r = rng(505), [c, g] = canvas(240, 480);
    px(g, 0, 0, 240, 480, '#060818');
    for (let i = 0; i < 8; i++) {                                    // 성운
      const x = Math.floor(r() * 240), y = 30 + Math.floor(r() * 420);
      ell(g, x, y, 30 + Math.floor(r() * 30), 14 + Math.floor(r() * 14), i % 2 ? 'rgba(120,60,200,0.18)' : 'rgba(40,120,220,0.15)');
    }
    for (let i = 0; i < 500; i++) px(g, Math.floor(r() * 240), Math.floor(r() * 480), 1, 1, ['#ffffff', '#90caf9', '#fff59d', '#9e9e9e'][Math.floor(r() * 4)]);
    ell(g, 170, 120, 26, 26, '#1a237e'); ell(g, 166, 116, 24, 24, '#3949ab'); ell(g, 160, 110, 12, 10, '#5c6bc0');   // 행성
    for (let x = -40; x <= 40; x++) px(g, 170 + x, 120 + Math.round(x * 0.25), 1, 1, '#c5cae9');
    ell(g, 50, 360, 10, 10, '#4e342e'); ell(g, 48, 358, 8, 8, '#795548');                                          // 작은 행성
    return c;
  }

  // 빛나는 효과 (가운데가 밝고 바깥은 투명) — 색마다 하나씩 만들어 둠
  const glowCache = {};
  function glow(color) {
    if (!glowCache[color]) {
      const [c, g] = canvas(32, 32);
      const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
      glowCache[color] = c;
    }
    return glowCache[color];
  }

  // ---------- 만들기 ----------
  function build() {
    built = true;
    for (const id in PLANE_ART) {
      S['plane_' + id] = fromRows(PLANE_ART[id], Object.assign({ k: K, g: '#80deea' }, PLANE_PAL[id]));
      if (PLANE_PAL2[id]) S['plane_' + id + '_2'] = fromRows(PLANE_ART[id], Object.assign({ k: K, g: '#80deea' }, PLANE_PAL2[id]));
    }
    for (const id in ENEMY_ART) {
      const e = ENEMY_ART[id];
      S[id] = fromRows(e.rows, Object.assign({ k: K }, e.pal));
      S[id + '_w'] = white(S[id]);
    }
    S.turret = makeTurretBase(); S.turret_w = white(S.turret);
    S.itemP = makeBox('P', '#e53935', '#8e0000');
    S.itemB = makeBox('B', '#43a047', '#1b5e20');
    S.itemH = makeBox('H', '#ec407a', '#880e4f');
    S.medal = [0, 1, 2, 3].map((f) => makeMedal(f, false));
    S.medalShiny = [0, 1, 2, 3].map((f) => makeMedal(f, true));
    S.coin = makeCoin();
    S.fireball = makeFireball();
    S.eBullet = fromRows(['.pp', 'pww', 'pww', 'pww', '.pp'], { p: '#ff4081', w: '#ffffff' });
    S.homing = fromRows(['.w', 'wd', 'wd', 'wd', 'wd', 'k.', 'r.', 'y.'], { w: '#eceff1', d: '#90a4ae', k: '#455a64', r: '#ff7043', y: '#ffd54f' });
    S.bigmissile = fromRows(['...k', '..kw', '..kw', '.kww', '.kwd', '.kaa', '.kaa', '.kaa', '.kaa', '.kaa', '.kwd', 'kkaa', 'kaka', 'k.ka', '...k'],
      { k: K, w: '#fff3e0', d: '#ff9800', a: '#ffb74d' });
    S.faces = {
      sky: fromRows(FACE.pilot, Object.assign({ a: '#9c6bff', c: '#ffffff' }, SKIN)),
      wind: fromRows(FACE.pilot, Object.assign({ a: '#43d17a', c: '#ffeb3b' }, SKIN)),
      yoon: fromRows(FACE.yoon, Object.assign({ a: '#37474f', b: '#212121', y: '#ffd54f', h: '#bdbdbd' }, SKIN)),
      boss: fromRows(FACE.robot, { k: K, d: '#607d8b', r: '#ff1744' }),
    };
    S.clouds = [11, 22, 33].map(makeCloud);
    S.sea = makeSea();
    S.city = makeCity();
    S.desert = makeDesert();
    S.sky = makeSkyTile();
    S.space = makeSpace();
    S.bossCache = {};
  }

  return {
    get(name) { if (!built) build(); return S[name]; },
    glow(color) { if (!built) build(); return glow(color); },
    // 보스 그림 (기본 / 화난 모습) — 처음 쓸 때 만들어 둠
    boss(def, angry) {
      if (!built) build();
      const key = def.ai + (angry ? '_angry' : '');
      if (!S.bossCache[key]) {
        const col = angry ? def.color2 : def.color;
        const make = { ship: makeShip, crawler: makeCrawler, ark: makeArk, core: makeCore }[def.shape] || makeFortress;
        const img = make(col, angry);
        S.bossCache[key] = { img, white: white(img) };
      }
      return S.bossCache[key];
    },
    _check() {      // 테스트용: 줄 길이가 다 같은지
      const bad = [];
      const all = Object.assign({}, PLANE_ART, Object.fromEntries(Object.entries(ENEMY_ART).map(([k, v]) => [k, v.rows])), FACE);
      for (const [k, rows] of Object.entries(all)) if (new Set(rows.map((r) => r.length)).size !== 1) bad.push(k);
      return bad;
    },
  };
})();
