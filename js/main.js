// ===== 게임 진행 (화면 바꾸기, 매 프레임 업데이트, 충돌) =====
// 화면(scene): title → home(격납고) → select(출격 준비: 챕터 · 참가) → play → over / ending → name(랭킹 이름) → home
// 게임 안 단계(game.phase): story → stage → warning → boss → clear → story → (다음 스테이지)
(function () {
  const C = G.CFG;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  let scene = 'title';
  let game = null;
  let sel = null;
  let nameEntry = null;
  let paused = false;
  let frame = 0;          // 화면 전체 프레임 (깜빡임 등)
  let titleHelp = false;  // 타이틀에서 조작법 창 열림
  G.frameCount = 0;
  G.hiscore = G.rank.hi();

  // ----- 점수 (1P, 2P 합쳐서 하나) + 목숨 보너스 -----
  G.addScore = (g, n, x, y) => {
    g.score += n;
    if (x !== undefined && n >= 1000) G.fx.text(g, x, y, String(n), '#ffd54f');
    while (g.extIdx < C.EXTEND.length && g.score >= C.EXTEND[g.extIdx]) {
      g.extIdx++;
      for (const p of g.players) {
        if (p.out) p.revive();          // 다 죽은 사람도 다시 살아남
        else p.lives++;
      }
      G.fx.text(g, C.W / 2, C.H / 2 + 60, '1UP! 목숨 +1', '#69f0ae', 26);
      G.sfx.play('extend');
    }
  };

  function banner(text, sub, t) { game.banner = { text, sub, t }; }

  // ----- 새 게임 -----
  function newGame(choices, ch = 0) {
    const CH = G.CHAPTERS[ch];
    game = {
      chapter: ch,
      players: choices.map((c) => new G.Player(c.n, c.plane)),
      enemies: [], pBullets: [], eBullets: [], items: [], parts: [], beams: [], clones: [],
      boss: null, bomb: { time: 0, max: 1 },
      score: 0, extIdx: 0, stage: 0, st: 0, pt: 0, evIdx: 0, events: [], phase: 'stage',
      dialog: null, scroll: 0, shake: 0, flashA: 0, banner: null, endT: 0, newHi: false,
      medals: 0, bosses: 0, coinsEarned: 0,
    };
    startStage(CH.from);
    scene = 'play';
    paused = false;
  }

  function startStage(i) {
    const S = G.STAGES[i];
    game.stage = i;
    game.boss = null;
    game.toSea = false; game.seaT = 0;
    game.events = S.events();
    const begin = () => {
      game.phase = 'stage';
      game.st = 0; game.pt = 0; game.evIdx = 0;
      banner(S.name, S.sub, 150);
    };
    if (S.intro) startStory(S.intro, begin); else begin();
  }

  // ----- 스토리 대화 -----
  function startStory(id, done) {
    game.phase = 'story';
    game.dialog = { lines: G.STORY[id], i: 0, shown: 0, done };
  }

  function updateStory() {
    const d = game.dialog, I = G.input;
    const line = d.lines[d.i][1];
    const next = I.pp(1, 'fire') || I.pp(2, 'fire');
    if (I.sys('back')) { finishStory(); return; }
    if (d.shown < line.length) {
      d.shown += 0.8;                                     // 글자가 한 자씩 나옴
      if (Math.floor(d.shown) % 3 === 0) G.sfx.play('type');
      if (next) d.shown = line.length;                    // 누르면 한 번에 다 보여 줌
    } else if (next) {
      d.i++; d.shown = 0;
      if (d.i >= d.lines.length) finishStory();
    }
  }

  function finishStory() {
    const done = game.dialog.done;
    game.dialog = null;
    done();
  }

  function nextStage() {
    if (game.stage + 1 <= G.CHAPTERS[game.chapter].to) startStage(game.stage + 1);   // 챕터 마지막 스테이지까지
    else end(true);
  }

  // ----- 게임 한 프레임 -----
  function updatePlay() {
    const g = game;
    g.st++; g.pt++; g.scroll++;
    if (g.toSea) g.seaT++;
    G.frameCount++;
    if (g.banner && g.banner.t > 0) g.banner.t--;
    const S = G.STAGES[g.stage];

    // 스테이지 진행: 스토리 → 시간표 → WARNING → 보스 → 클리어 → 스토리
    if (g.phase === 'story') {
      updateStory();
    } else if (g.phase === 'stage') {
      while (g.evIdx < g.events.length && g.events[g.evIdx].t <= g.st) g.events[g.evIdx++].fn(g);
      const lastT = g.events.length ? g.events[g.events.length - 1].t : 0;
      if (g.evIdx >= g.events.length && (g.enemies.length === 0 || g.st > lastT + 600)) {
        g.phase = 'warning'; g.pt = 0;
        if (S.toSea) { g.toSea = true; g.seaT = 0; }      // 스테이지 2: 보스 앞에서 배경이 바다로 (항구 → 바다)
        banner('WARNING', S.boss.name + ' 접근 중!', 180);
        G.sfx.play('warning');
      }
    } else if (g.phase === 'warning') {
      if (g.pt >= 180) { g.phase = 'boss'; g.pt = 0; g.boss = new G.Boss(S.boss); }
    } else if (g.phase === 'boss') {
      if (g.boss.dead) {
        g.bosses++;
        g.boss = null; g.phase = 'clear'; g.pt = 0;
        banner('STAGE CLEAR', '', 200);
        G.sfx.play('clear');
      }
    } else if (g.phase === 'clear') {
      // 클리어하면 화면 메달 자동으로 먹음
      if (g.pt === 60) {
        const p = g.players.find((q) => q.alive);
        if (p) for (const it of g.items) if (it.kind === 'M' && !it.gone) G.collectItem(g, p, it);
      }
      if (g.pt >= 240) {
        g.enemies.length = 0; g.eBullets.length = 0;
        if (S.outro) startStory(S.outro, nextStage); else nextStage();
        if (scene !== 'play') return;
      }
    }

    for (const p of g.players) p.update(g);
    G.updateBomb(g);
    G.updateClones(g);
    G.updateBullets(g);
    G.updateBeams(g);
    G.updateEnemies(g);
    if (g.boss) g.boss.update(g);
    G.updateItems(g);
    collide(g);
    G.fx.update(g);

    if (g.players.every((p) => p.out)) end(false);
  }

  // ----- 충돌 -----
  function collide(g) {
    // 내 총알 → 적, 보스
    for (const b of g.pBullets) {
      if (b.y < 0 || b.gone) continue;
      for (const e of g.enemies) {
        if (!e.dead && e.y > 0 && G.U.hit(b, e)) {
          if (b.pierce) {                        // 관통탄: 적 하나당 한 번만 맞히고 계속 날아감
            if (!b.hits.has(e)) { b.hits.add(e); G.damageEnemy(g, e, b.dmg); }
            continue;
          }
          b.gone = true;
          if (b.kind === 'bigmissile') G.blast(g, b.x, b.y, 110, b.blastDmg);
          else G.damageEnemy(g, e, b.dmg);
          break;
        }
      }
      if (!b.gone && g.boss && g.boss.touches(b)) {
        b.gone = true;
        if (b.kind === 'bigmissile') G.blast(g, b.x, b.y, 110, b.blastDmg);
        else if (b.kind === 'cannon') { g.boss.damage(g, b.bossDmg); G.fx.explode(g, b.x, b.y, 'big'); G.sfx.play('bigboom'); }
        else g.boss.damage(g, b.dmg);          // 등장 · 변신 중엔 데미지 0 (총알은 막힘)
        if (Math.random() < 0.3) G.fx.spark(g, b.x, b.y);
      }
    }

    for (const p of g.players) {
      // 아이템은 무적이어도 먹을 수 있음
      if (p.alive) {
        for (const it of g.items) {
          if (!it.gone && (p.x - it.x) ** 2 + (p.y - it.y) ** 2 < (C.PLAYER_ITEM_R + it.r) ** 2) G.collectItem(g, p, it);
        }
      }
      if (!p.canBeHit()) continue;
      let hit = false;
      for (const b of g.eBullets) if (G.U.hit(p, b)) { b.gone = true; hit = true; break; }
      // 땅 위의 적(탱크 · 포대 · 전함)은 몸에 부딪혀도 괜찮음. 공중 적과 부딪히면 나도 맞고 적도 데미지
      if (!hit) for (const e of g.enemies) if (!e.dead && !e.ground && G.U.hit(p, e)) { hit = true; G.damageEnemy(g, e, 20); break; }
      if (!hit && g.boss && g.boss.rams(p)) hit = true;
      if (hit) p.hurt(g);                       // 체력 1칸 (0 이 되면 폭발)
    }
  }

  function end(cleared) {
    scene = cleared ? 'ending' : 'over';
    game.endT = 0;
    game.banner = null; game.dialog = null;          // 남은 글씨 지우기
    game.newHi = game.score > G.hiscore;
    // 코인 = 점수 ÷ 100 + 메달 수 + 보스 수 × 100 → 팀 지갑에
    game.coinsEarned = Math.floor(game.score / C.COIN_SCORE_DIV) + game.medals * C.COIN_MEDAL + game.bosses * C.COIN_BOSS;
    G.save.addCoins(game.coinsEarned);
    if (cleared) G.save.clearChapter(game.chapter + 1);   // 다음 챕터 열림
    G.sfx.play(cleared ? 'clear' : 'over');
  }

  // ----- 랭킹 이름 넣기 -----
  function updateName() {
    const I = G.input, ne = nameEntry, N = G.rank.CHARS.length;
    const any = (act) => I.pp(1, act) || I.pp(2, act);
    if (any('up')) { ne.chars[ne.pos] = (ne.chars[ne.pos] + 1) % N; G.sfx.play('select'); }
    if (any('down')) { ne.chars[ne.pos] = (ne.chars[ne.pos] + N - 1) % N; G.sfx.play('select'); }
    if (any('left') && ne.pos > 0) ne.pos--;
    if (any('right') && ne.pos < 2) ne.pos++;
    if (any('bomb') && ne.pos > 0) { ne.pos--; G.sfx.play('pause'); }
    if (any('fire')) {
      if (ne.pos < 2) { ne.pos++; G.sfx.play('select'); }
      else {
        const name = ne.chars.map((c) => G.rank.CHARS[c]).join('');
        G.rank.add(name, game.score, game.stage + 1);
        G.hiscore = G.rank.hi();
        G.sfx.play('power');
        toHome();
      }
    }
  }

  function toTitle() {
    scene = 'title';
    titleHelp = false;
  }

  function toHome() {
    scene = 'home';
    G.home.open();
  }

  // ----- 출격 준비 화면 (챕터 고르기 + 2P 참가) -----
  // 비행기는 여기서 안 고름 → 홈의 "비행기" 화면에서 고른 비행기로 나감
  function newSelect(firstPlayer) {
    let ch = 0;
    for (let c = 0; c < G.CHAPTERS.length; c++) if (G.save.chapterOpen(c + 1)) ch = c;   // 열린 것 중 마지막 챕터
    sel = { 1: { joined: false }, 2: { joined: false }, ch, msg: '', msgT: 0 };
    sel[firstPlayer].joined = true;
    scene = 'select';
  }

  function startFromSelect() {
    const c = sel.ch;
    if (!G.save.chapterOpen(c + 1)) { sel.msg = `CHAPTER ${c} 를 깨야 열려요`; sel.msgT = 150; G.sfx.play('pause'); return; }
    const joined = [1, 2].filter((n) => sel[n].joined);
    G.sfx.play('power');
    newGame(joined.map((n) => ({ n, plane: G.save.selected(n) })), c);
  }

  function updateSelect() {
    const I = G.input, N = G.CHAPTERS.length;
    if (sel.msgT > 0) sel.msgT--;
    const any = (a) => I.pp(1, a) || I.pp(2, a);
    if (any('left') || any('up')) { sel.ch = (sel.ch + N - 1) % N; G.sfx.play('select'); }
    if (any('right') || any('down')) { sel.ch = (sel.ch + 1) % N; G.sfx.play('select'); }
    for (const n of [1, 2]) {
      const s = sel[n];
      if (I.pp(n, 'fire')) {
        if (!s.joined) { s.joined = true; G.sfx.play('select'); }     // 참가
        else { startFromSelect(); return; }                              // 참가한 사람이 한 번 더 = 출격!
      } else if (I.pp(n, 'bomb') && s.joined) { s.joined = false; G.sfx.play('pause'); }
    }
    const joined = [1, 2].filter((n) => sel[n].joined);
    if (I.sys('back') || joined.length === 0) toHome();
  }

  // ----- 배경 음악 고르기 -----
  function pickMusic() {
    if (scene === 'title' || scene === 'home' || scene === 'select' || scene === 'name' || scene === 'ending') return 'title';
    if (scene === 'over') return null;
    const ph = game.phase;
    if (ph === 'story') return 'title';
    if (ph === 'stage') return 'stage';
    if (ph === 'boss') return game.boss && game.boss.phase < 4 ? 'boss' : null;
    return null;                         // warning, clear
  }

  // ----- 매 프레임 -----
  function update() {
    frame++;
    const I = G.input;
    // 마우스 · 터치로 누른 메뉴 버튼 (키를 누른 것처럼 바꾸거나, 화면을 바로 옮김)
    const tap = G.ui.take();
    if (tap) {
      const r = tap();
      if (r && r.go === 'select') { newSelect(r.player); I.endFrame(); return; }
      if (r && r.go === 'title') { toTitle(); I.endFrame(); return; }
    }
    if (I.sys('mute')) G.sfx.toggle();

    if (scene === 'title') {
      const fire = I.pp(1, 'fire') || I.pp(2, 'fire'), bomb = I.pp(1, 'bomb') || I.pp(2, 'bomb');
      if (titleHelp) { if (fire || bomb || I.sys('back')) { titleHelp = false; G.sfx.play('pause'); } }   // 조작법 닫기
      else if (bomb) { titleHelp = true; G.sfx.play('select'); }                                       // 조작법 열기
      else if (fire) { toHome(); G.sfx.play('select'); }
    } else if (scene === 'home') {
      const r = G.home.update(I);
      if (r && r.go === 'select') newSelect(r.player);
      else if (r && r.go === 'title') toTitle();
    } else if (scene === 'select') {
      updateSelect();
    } else if (scene === 'play') {
      if (I.sys('pause')) { paused = !paused; G.sfx.play('pause'); }
      if (paused && I.sys('back')) { paused = false; end(false); }   // 그만하기 (코인은 받음)
      else if (!paused) updatePlay();
    } else if (scene === 'name') {
      updateName();
    } else {                                  // over / ending
      game.endT++;
      G.fx.update(game);
      if (game.endT > 90 && (I.pp(1, 'fire') || I.pp(2, 'fire'))) {
        if (G.rank.qualifies(game.score)) { scene = 'name'; nameEntry = { chars: [0, 0, 0], pos: 0 }; }
        else toHome();
      }
    }
    G.music.play(pickMusic());
    G.music.pause(scene === 'play' && paused);
    G.touch.active = scene === 'play' && !paused;        // 터치 조종은 게임 중에만
    if (!G.touch.active) G.touch.clear();
    I.endFrame();
  }

  function render() {
    G.ui.begin();                       // 이번 화면의 버튼 목록 새로 만들기
    if (scene === 'home') { G.home.render(ctx, frame); return; }
    if (scene === 'title' || scene === 'select') {
      G.draw.bg(ctx, null, null);
      if (scene === 'title') G.hud.title(ctx, frame, titleHelp);
      else G.hud.select(ctx, sel, frame);
      return;
    }
    G.draw.world(ctx, game, frame);
    G.hud.play(ctx, game, frame);
    if (scene === 'play' && paused) G.hud.pause(ctx);
    if (scene === 'over' || scene === 'ending') G.hud.over(ctx, game, frame, scene === 'ending');
    if (scene === 'name') G.hud.name(ctx, nameEntry, game, frame);
  }

  // 터치: 손가락 가까운 비행기를 움직임 (2P 는 각자 자기 비행기 근처를 누르면 됨)
  G.touch.pick = (x, y) => {
    const ps = game ? game.players.filter((p) => !p.out) : [];
    if (!ps.length) return 0;
    ps.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    return ps[0].n;
  };

  // 다른 창을 누르면 자동 일시정지
  G.onBlur = () => { if (scene === 'play') paused = true; };
  G.ui.attach(canvas);

  // ----- 고정 60프레임 반복 (모니터가 144Hz 여도 게임 속도는 같게) -----
  const STEP = 1000 / 60;
  let lastTime = performance.now(), acc = 0;
  function loop(now) {
    acc += Math.min(now - lastTime, 250);
    lastTime = now;
    let n = 0;
    while (acc >= STEP && n < 5) { update(); acc -= STEP; n++; }
    if (n === 5) acc = 0;
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // 테스트용 연결 (브라우저 콘솔에서 __g.game 등으로 볼 수 있음)
  window.__g = {
    get scene() { return scene; }, get game() { return game; }, get sel() { return sel; },
    get paused() { return paused; }, get titleHelp() { return titleHelp; }, get nameEntry() { return nameEntry; },
    start: (choices, ch) => newGame(choices, ch),
    step: (k = 1) => { for (let i = 0; i < k; i++) update(); },
    render,
    tap: (x, y) => { render(); const ok = G.ui._tapAt(x, y); update(); return ok; },   // 테스트용: 화면 (x, y) 클릭
  };
})();
