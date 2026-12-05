// ===== 스테이지 =====
// 스테이지를 늘리려면 G.STAGES 에 하나 더 추가하면 됨.
// 순서: 스토리(intro) → 적 시간표(events) → WARNING → 보스 → STAGE CLEAR → 스토리(outro) → 다음 스테이지
// events() 는 [{t: 프레임, fn: 할 일}] 목록. 다 나오고 적이 없어지면 보스가 나옴.
(function () {
  const W = 480;

  // 시간표 만들기 도우미
  function timeline(build) {
    const ev = [];
    const at = (sec, fn) => ev.push({ t: Math.round(sec * 60), fn });
    // n 마리를 gap 초 간격으로
    const train = (sec, n, gap, fn) => { for (let i = 0; i < n; i++) at(sec + i * gap, (g) => fn(g, i)); };
    build(at, train);
    return ev.sort((a, b) => a.t - b.t);
  }

  const E = (g, type, o) => G.spawnEnemy(g, type, o);
  const shootSome = () => (Math.random() < 0.5 ? Math.floor(G.U.rand(30, 90)) : 0);

  // ----- STAGE 1: 바다 위 하늘 -----
  function stage1Events() {
    return timeline((at, train) => {
      // 1. 몸풀기: 세로 줄
      train(2, 5, 0.35, (g) => E(g, 'zako', { x: 130, vy: 3 }));
      train(4.5, 5, 0.35, (g) => E(g, 'zako', { x: 350, vy: 3 }));
      // 2. 휘는 적 (왼쪽 → 오른쪽)
      train(7, 5, 0.3, (g) => E(g, 'swoop', { x: 70, vy: 3.5, dir: 1, turnY: 200 }));
      // 3. 첫 슈터 (P 떨굼)
      at(10, (g) => E(g, 'shooter', { x: 240, drop: 'P' }));
      // 4. V 자
      at(13, (g) => [0, 1, 2, 3, 4].forEach((i) =>
        E(g, 'zako', { x: 160 + i * 40, y: -30 - Math.abs(i - 2) * 30, vy: 2.6, shootAt: shootSome() })));
      // 5. 양쪽에서 휘는 적
      train(16, 4, 0.3, (g) => E(g, 'swoop', { x: 60, vy: 3.5, dir: 1, turnY: 260 }));
      train(16, 4, 0.3, (g) => E(g, 'swoop', { x: W - 60, vy: 3.5, dir: -1, turnY: 260 }));
      // 6. 슈터 두 마리
      at(20, (g) => { E(g, 'shooter', { x: 120, stopY: 140 }); E(g, 'shooter', { x: 360, stopY: 140, drop: 'M' }); });
      // 7. 옆에서 가로질러 오는 줄
      train(24, 6, 0.25, (g) => E(g, 'zako', { x: -20, y: 90, vx: 3, vy: 0.7, shootAt: shootSome() }));
      train(26, 6, 0.25, (g) => E(g, 'zako', { x: W + 20, y: 140, vx: -3, vy: 0.7, shootAt: shootSome() }));
      // 8. 첫 큰 적 (B 떨굼)
      at(29, (g) => E(g, 'big', { x: 240, drop: 'B', stay: 480 }));
      // 9. 섞어서
      train(39, 6, 0.4, (g, i) => E(g, 'zako', { x: 80 + (i % 3) * 160, vy: 3.2, shootAt: shootSome() }));
      train(41, 4, 0.3, (g) => E(g, 'swoop', { x: W - 70, vy: 3.5, dir: -1, turnY: 180 }));
      at(43, (g) => { E(g, 'shooter', { x: 90, stopY: 180, drop: 'P' }); E(g, 'shooter', { x: 390, stopY: 180 }); });
      // 10. 빠른 줄
      train(47, 8, 0.2, (g, i) => E(g, 'zako', { x: 60 + i * 50, vy: 4 }));
      // 11. 두 번째 큰 적 (P 떨굼)
      at(51, (g) => E(g, 'big', { x: 160, drop: 'P', stay: 420 }));
      train(53, 5, 0.3, (g) => E(g, 'swoop', { x: W - 60, vy: 3.5, dir: -1, turnY: 300 }));
      // 12. 마지막 러시
      train(61, 10, 0.25, (g, i) => E(g, 'zako', { x: i % 2 ? 100 : 380, vy: 3.5, shootAt: shootSome() }));
      at(64, (g) => [100, 240, 380].forEach((x, i) => E(g, 'shooter', { x, stopY: 120 + i * 20, drop: i === 1 ? 'B' : null })));
      train(68, 6, 0.3, (g, i) => E(g, 'swoop', { x: i % 2 ? 60 : W - 60, vy: 3.5, dir: i % 2 ? 1 : -1, turnY: 240 }));
    });
  }

  // ----- STAGE 2: 항구 도시 (땅 위의 적 등장) -----
  function stage2Events() {
    return timeline((at, train) => {
      // 1. 바다에서 이어지는 공중전
      train(2, 6, 0.3, (g, i) => E(g, 'swoop', { x: i % 2 ? 70 : W - 70, vy: 3.6, dir: i % 2 ? 1 : -1, turnY: 220 }));
      // 2. 도시 진입: 탱크 등장
      train(6, 4, 0.8, (g, i) => E(g, 'tank', { x: 100 + i * 90, vx: i % 2 ? 0.3 : -0.3 }));
      at(8, (g) => E(g, 'shooter', { x: 240, stopY: 150, drop: 'P' }));
      // 3. 포대 두 개 + 위에서 작은 적
      at(12, (g) => { E(g, 'turret', { x: 110 }); E(g, 'turret', { x: 370, drop: 'M' }); });
      train(13, 6, 0.3, (g, i) => E(g, 'zako', { x: 160 + (i % 3) * 80, vy: 3.2, shootAt: shootSome() }));
      // 4. 옆에서 가로지르기
      train(18, 6, 0.25, (g) => E(g, 'zako', { x: -20, y: 120, vx: 3.2, vy: 0.6, shootAt: shootSome() }));
      train(18.5, 6, 0.25, (g) => E(g, 'zako', { x: W + 20, y: 60, vx: -3.2, vy: 0.6, shootAt: shootSome() }));
      // 5. 탱크 부대
      train(22, 6, 0.5, (g, i) => E(g, 'tank', { x: 60 + i * 72, vx: 0 }));
      at(24, (g) => E(g, 'big', { x: 240, drop: 'B', stay: 420 }));
      // 6. 포대 줄 + 휘는 적
      train(33, 3, 1.2, (g, i) => E(g, 'turret', { x: [240, 90, 390][i], drop: i === 0 ? 'P' : null }));
      train(35, 5, 0.3, (g) => E(g, 'swoop', { x: 60, vy: 3.6, dir: 1, turnY: 180 }));
      train(37, 5, 0.3, (g) => E(g, 'swoop', { x: W - 60, vy: 3.6, dir: -1, turnY: 180 }));
      // 7. 슈터 세 마리 + 탱크
      at(41, (g) => [100, 240, 380].forEach((x, i) => E(g, 'shooter', { x, stopY: 110 + (i % 2) * 40, drop: i === 2 ? 'M' : null })));
      train(42, 4, 0.6, (g, i) => E(g, 'tank', { x: i % 2 ? 60 : W - 60, vx: i % 2 ? 0.5 : -0.5 }));
      // 8. 빠른 줄 두 개
      train(47, 8, 0.18, (g, i) => E(g, 'zako', { x: 50 + i * 54, vy: 4.2 }));
      train(49, 8, 0.18, (g, i) => E(g, 'zako', { x: W - 50 - i * 54, vy: 4.2 }));
      // 9. 큰 적 두 마리
      at(52, (g) => { E(g, 'big', { x: 130, stay: 400, drop: 'P' }); E(g, 'big', { x: 350, stay: 400 }); });
      // 10. 항구 앞 마지막 방어선
      train(62, 4, 0.5, (g, i) => E(g, 'turret', { x: 80 + i * 107 }));
      train(63, 8, 0.3, (g, i) => E(g, 'swoop', { x: i % 2 ? 60 : W - 60, vy: 3.8, dir: i % 2 ? 1 : -1, turnY: 260 }));
      at(67, (g) => [150, 330].forEach((x, i) => E(g, 'shooter', { x, stopY: 140, drop: i ? 'B' : null })));
      train(70, 6, 0.4, (g, i) => E(g, 'tank', { x: 80 + i * 64 }));
    });
  }

  G.STAGES = [
    {
      name: 'STAGE 1',
      sub: '바다 위 하늘',
      sky: ['#0b1d3a', '#1d4e89'],
      intro: 'intro1', outro: 'outro1',
      events: stage1Events,
      boss: { name: '강철 요새', ai: 'fortress', hp: 3000, score: 50000, color: '#90a4ae', color2: '#e57373', y: 150, rx: 80, ry: 40 },
    },
    {
      name: 'STAGE 2',
      sub: '항구 도시',
      sky: ['#24163a', '#b4533f'],
      city: true,                              // 바닥에 도시 (draw.js)
      intro: 'intro2', outro: 'outro2',
      events: stage2Events,
      boss: { name: '강철 전함', ai: 'ship', shape: 'ship', ground: true, hp: 4200, score: 80000, color: '#78909c', color2: '#ff7043', y: 190, rx: 46, ry: 110 },
    },
    // STAGE 3 (사막 기지) 는 여기에 추가
  ];
})();
