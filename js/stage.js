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
      at(43, (g) => { E(g, 'shooter', { x: 90, stopY: 180, drop: 'P' }); E(g, 'shooter', { x: 390, stopY: 180, drop: 'H' }); });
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
      at(41, (g) => [100, 240, 380].forEach((x, i) => E(g, 'shooter', { x, stopY: 110 + (i % 2) * 40, drop: i === 2 ? 'H' : null })));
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

  // ----- STAGE 3: 사막 기지 (땅 적 많음, 헬기) -----
  function stage3Events() {
    return timeline((at, train) => {
      train(2, 6, 0.35, (g, i) => E(g, 'jet', { x: i % 2 ? -20 : W + 20, y: -20, vx: i % 2 ? 3 : -3, vy: 5 }));
      train(5, 5, 0.7, (g, i) => E(g, 'tank', { x: 80 + i * 80, vx: i % 2 ? 0.4 : -0.4 }));
      at(8, (g) => E(g, 'heli', { x: 240, stopY: 140, drop: 'P' }));
      at(12, (g) => { E(g, 'turret', { x: 100 }); E(g, 'turret', { x: 380 }); });
      train(13, 6, 0.3, (g, i) => E(g, 'swoop', { x: i % 2 ? 60 : W - 60, vy: 3.6, dir: i % 2 ? 1 : -1, turnY: 220 }));
      at(18, (g) => { E(g, 'heli', { x: 120, stopY: 120 }); E(g, 'heli', { x: 360, stopY: 160, drop: 'H' }); });
      train(20, 8, 0.4, (g, i) => E(g, 'tank', { x: i % 2 ? 60 : W - 60, vx: i % 2 ? 0.6 : -0.6 }));
      at(25, (g) => E(g, 'big', { x: 240, drop: 'B', stay: 420 }));
      train(34, 6, 0.25, (g) => E(g, 'zako', { x: -20, y: 100, vx: 3.2, vy: 0.6, shootAt: shootSome() }));
      train(35, 6, 0.25, (g) => E(g, 'zako', { x: W + 20, y: 60, vx: -3.2, vy: 0.6, shootAt: shootSome() }));
      train(38, 4, 1, (g, i) => E(g, 'turret', { x: [120, 360, 240, 60][i], drop: i === 2 ? 'P' : null }));
      at(42, (g) => [90, 240, 390].forEach((x, i) => E(g, 'heli', { x, stopY: 110 + (i % 2) * 50, drop: i === 1 ? 'M' : null })));
      train(48, 8, 0.25, (g, i) => E(g, 'jet', { x: 40 + i * 57, y: -20, vx: 0, vy: 6 }));
      at(52, (g) => { E(g, 'big', { x: 140, stay: 380, drop: 'H' }); E(g, 'big', { x: 340, stay: 380 }); });
      train(62, 6, 0.5, (g, i) => E(g, 'tank', { x: 70 + i * 68 }));
      train(63, 6, 0.3, (g, i) => E(g, 'swoop', { x: i % 2 ? 60 : W - 60, vy: 3.8, dir: i % 2 ? 1 : -1, turnY: 260 }));
      at(67, (g) => [150, 330].forEach((x, i) => E(g, 'heli', { x, stopY: 140, drop: i ? 'B' : 'P' })));
    });
  }

  // ----- STAGE 4: 구름 위 하늘 요새 (빠른 제트기) -----
  function stage4Events() {
    return timeline((at, train) => {
      train(2, 8, 0.25, (g, i) => E(g, 'jet', { x: 60 + i * 50, y: -20, vx: 0, vy: 6.5 }));
      train(5, 6, 0.3, (g, i) => E(g, 'drone', { x: 120 + (i % 2) * 240, vy: 2.4, amp: 60, ph: i }));
      at(8, (g) => E(g, 'shooter', { x: 240, stopY: 140, drop: 'P' }));
      train(11, 8, 0.3, (g, i) => E(g, 'jet', { x: i % 2 ? -20 : W + 20, y: -20, vx: i % 2 ? 3.5 : -3.5, vy: 5.5 }));
      at(15, (g) => { E(g, 'heli', { x: 120, stopY: 130 }); E(g, 'heli', { x: 360, stopY: 130, drop: 'H' }); });
      train(18, 6, 0.3, (g, i) => E(g, 'swoop', { x: i % 2 ? 60 : W - 60, vy: 3.8, dir: i % 2 ? 1 : -1, turnY: 200 }));
      at(22, (g) => E(g, 'big', { x: 240, drop: 'B', stay: 420 }));
      train(31, 10, 0.25, (g, i) => E(g, 'drone', { x: 80 + (i % 4) * 107, vy: 2.6, amp: 40, ph: i, shootAt: shootSome() }));
      train(35, 8, 0.2, (g, i) => E(g, 'jet', { x: W - 40 - i * 55, y: -20, vx: -1, vy: 6.5 }));
      at(39, (g) => [100, 240, 380].forEach((x, i) => E(g, 'shooter', { x, stopY: 120 + (i % 2) * 40, drop: i === 1 ? 'P' : null })));
      train(44, 6, 0.3, (g) => E(g, 'zako', { x: -20, y: 80, vx: 3.4, vy: 0.8, shootAt: shootSome() }));
      train(45, 6, 0.3, (g) => E(g, 'zako', { x: W + 20, y: 130, vx: -3.4, vy: 0.8, shootAt: shootSome() }));
      at(49, (g) => { E(g, 'big', { x: 130, stay: 360, drop: 'H' }); E(g, 'big', { x: 350, stay: 360 }); });
      train(58, 10, 0.2, (g, i) => E(g, 'jet', { x: i % 2 ? -20 : W + 20, y: -20, vx: i % 2 ? 3 : -3, vy: 6 }));
      at(62, (g) => [90, 390].forEach((x, i) => E(g, 'heli', { x, stopY: 150, drop: i ? 'B' : 'M' })));
      train(65, 8, 0.3, (g, i) => E(g, 'swoop', { x: i % 2 ? 60 : W - 60, vy: 4, dir: i % 2 ? 1 : -1, turnY: 240 }));
    });
  }

  // ----- STAGE 5: 우주 (최종) -----
  function stage5Events() {
    return timeline((at, train) => {
      train(2, 12, 0.25, (g, i) => E(g, 'drone', { x: 60 + (i % 6) * 72, vy: 2.6, amp: 30, ph: i }));
      at(6, (g) => { E(g, 'shooter', { x: 140, stopY: 140, drop: 'P' }); E(g, 'shooter', { x: 340, stopY: 140 }); });
      train(9, 8, 0.25, (g, i) => E(g, 'jet', { x: i % 2 ? -20 : W + 20, y: -20, vx: i % 2 ? 3.5 : -3.5, vy: 6 }));
      at(13, (g) => E(g, 'big', { x: 240, drop: 'H', stay: 400 }));
      train(22, 8, 0.3, (g, i) => E(g, 'swoop', { x: i % 2 ? 60 : W - 60, vy: 4, dir: i % 2 ? 1 : -1, turnY: 200 }));
      train(25, 10, 0.25, (g, i) => E(g, 'drone', { x: 240, vy: 2.8, amp: 160, ph: i * 0.6, shootAt: shootSome() }));
      at(29, (g) => [100, 240, 380].forEach((x, i) => E(g, 'heli', { x, stopY: 120 + (i % 2) * 40, drop: i === 1 ? 'B' : null })));
      train(35, 10, 0.18, (g, i) => E(g, 'jet', { x: 40 + i * 44, y: -20, vx: 0, vy: 6.5 }));
      at(39, (g) => { E(g, 'big', { x: 130, stay: 380, drop: 'P' }); E(g, 'big', { x: 350, stay: 380, drop: 'H' }); });
      train(48, 6, 0.3, (g) => E(g, 'zako', { x: -20, y: 90, vx: 3.4, vy: 0.8, shootAt: shootSome() }));
      train(49, 6, 0.3, (g) => E(g, 'zako', { x: W + 20, y: 140, vx: -3.4, vy: 0.8, shootAt: shootSome() }));
      train(53, 12, 0.2, (g, i) => E(g, 'drone', { x: 60 + (i % 6) * 72, vy: 3, amp: 40, ph: i }));
      at(58, (g) => [120, 360].forEach((x, i) => E(g, 'shooter', { x, stopY: 150, drop: i ? 'H' : 'M' })));
      train(62, 8, 0.3, (g, i) => E(g, 'swoop', { x: i % 2 ? 60 : W - 60, vy: 4.2, dir: i % 2 ? 1 : -1, turnY: 260 }));
      at(66, (g) => E(g, 'big', { x: 240, stay: 360, drop: 'B' }));
    });
  }

  // ===================== CHAPTER 2 =====================
  // ----- STAGE 6: 얼음 바다 (잠수함 기지, 포대가 빙산 위에) -----
  function stage6Events() {
    return timeline((at, train) => {
      train(2, 6, 0.3, (g, i) => E(g, 'swoop', { x: i % 2 ? 70 : W - 70, vy: 3.6, dir: i % 2 ? 1 : -1, turnY: 200 }));
      at(5, (g) => E(g, 'shooter', { x: 240, stopY: 140, drop: 'P' }));
      train(8, 4, 0.8, (g, i) => E(g, 'turret', { x: [100, 380, 170, 310][i] }));
      train(9, 8, 0.25, (g, i) => E(g, 'drone', { x: 120 + (i % 2) * 240, vy: 2.4, amp: 50, ph: i }));
      at(14, (g) => { E(g, 'heli', { x: 120, stopY: 130 }); E(g, 'heli', { x: 360, stopY: 130, drop: 'H' }); });
      train(17, 6, 0.25, (g) => E(g, 'zako', { x: -20, y: 100, vx: 3.2, vy: 0.7, shootAt: shootSome() }));
      train(18, 6, 0.25, (g) => E(g, 'zako', { x: W + 20, y: 60, vx: -3.2, vy: 0.7, shootAt: shootSome() }));
      at(22, (g) => E(g, 'big', { x: 240, drop: 'B', stay: 420 }));
      train(31, 5, 0.8, (g, i) => E(g, 'turret', { x: 80 + i * 80, drop: i === 2 ? 'P' : null }));
      train(33, 8, 0.3, (g, i) => E(g, 'swoop', { x: i % 2 ? 60 : W - 60, vy: 3.8, dir: i % 2 ? 1 : -1, turnY: 240 }));
      at(38, (g) => [100, 240, 380].forEach((x, i) => E(g, 'shooter', { x, stopY: 120 + (i % 2) * 40, drop: i === 1 ? 'M' : null })));
      train(43, 8, 0.2, (g, i) => E(g, 'jet', { x: 40 + i * 57, y: -20, vx: 0, vy: 6 }));
      at(47, (g) => { E(g, 'big', { x: 130, stay: 380, drop: 'H' }); E(g, 'big', { x: 350, stay: 380 }); });
      train(57, 10, 0.25, (g, i) => E(g, 'drone', { x: 240, vy: 2.8, amp: 150, ph: i * 0.6, shootAt: shootSome() }));
      train(60, 4, 0.6, (g, i) => E(g, 'turret', { x: i % 2 ? 90 : W - 90 }));
      at(64, (g) => [150, 330].forEach((x, i) => E(g, 'heli', { x, stopY: 140, drop: i ? 'B' : 'P' })));
    });
  }

  // ----- STAGE 7: 화산 섬 (탱크 · 포대 많음) -----
  function stage7Events() {
    return timeline((at, train) => {
      train(2, 6, 0.6, (g, i) => E(g, 'tank', { x: 80 + i * 64, vx: i % 2 ? 0.4 : -0.4 }));
      train(3, 6, 0.3, (g, i) => E(g, 'jet', { x: i % 2 ? -20 : W + 20, y: -20, vx: i % 2 ? 3 : -3, vy: 5 }));
      at(7, (g) => E(g, 'heli', { x: 240, stopY: 140, drop: 'P' }));
      at(11, (g) => { E(g, 'turret', { x: 90 }); E(g, 'turret', { x: 240, drop: 'M' }); E(g, 'turret', { x: 390 }); });
      train(12, 6, 0.3, (g, i) => E(g, 'swoop', { x: i % 2 ? 60 : W - 60, vy: 3.6, dir: i % 2 ? 1 : -1, turnY: 220 }));
      train(17, 8, 0.4, (g, i) => E(g, 'tank', { x: i % 2 ? 60 : W - 60, vx: i % 2 ? 0.6 : -0.6 }));
      at(20, (g) => { E(g, 'shooter', { x: 140, stopY: 150 }); E(g, 'shooter', { x: 340, stopY: 150, drop: 'H' }); });
      at(24, (g) => E(g, 'big', { x: 240, drop: 'B', stay: 420 }));
      train(33, 8, 0.2, (g, i) => E(g, 'zako', { x: 50 + i * 54, vy: 4.2 }));
      train(35, 8, 0.2, (g, i) => E(g, 'zako', { x: W - 50 - i * 54, vy: 4.2 }));
      train(37, 4, 1, (g, i) => E(g, 'turret', { x: [120, 360, 240, 60][i], drop: i === 2 ? 'P' : null }));
      at(42, (g) => [90, 240, 390].forEach((x, i) => E(g, 'heli', { x, stopY: 110 + (i % 2) * 50, drop: i === 1 ? 'M' : null })));
      train(48, 6, 0.5, (g, i) => E(g, 'tank', { x: 70 + i * 68 }));
      at(51, (g) => { E(g, 'big', { x: 140, stay: 380, drop: 'H' }); E(g, 'big', { x: 340, stay: 380 }); });
      train(61, 8, 0.3, (g, i) => E(g, 'swoop', { x: i % 2 ? 60 : W - 60, vy: 4, dir: i % 2 ? 1 : -1, turnY: 260 }));
      at(65, (g) => [150, 330].forEach((x, i) => E(g, 'shooter', { x, stopY: 140, drop: i ? 'B' : 'P' })));
    });
  }

  // ----- STAGE 8: 한밤의 네온 도시 (빠른 제트기 + 드론) -----
  function stage8Events() {
    return timeline((at, train) => {
      train(2, 10, 0.2, (g, i) => E(g, 'jet', { x: i % 2 ? -20 : W + 20, y: -20, vx: i % 2 ? 3.4 : -3.4, vy: 5.6 }));
      at(5, (g) => E(g, 'shooter', { x: 240, stopY: 140, drop: 'P' }));
      train(8, 12, 0.22, (g, i) => E(g, 'drone', { x: 60 + (i % 6) * 72, vy: 2.6, amp: 30, ph: i }));
      train(12, 4, 0.7, (g, i) => E(g, 'tank', { x: 100 + i * 90, vx: i % 2 ? 0.4 : -0.4 }));
      at(15, (g) => { E(g, 'heli', { x: 120, stopY: 130 }); E(g, 'heli', { x: 360, stopY: 130, drop: 'H' }); });
      train(19, 8, 0.25, (g, i) => E(g, 'jet', { x: 60 + i * 50, y: -20, vx: 0, vy: 6.5 }));
      at(23, (g) => E(g, 'big', { x: 240, drop: 'B', stay: 420 }));
      train(32, 6, 0.25, (g) => E(g, 'zako', { x: -20, y: 80, vx: 3.4, vy: 0.8, shootAt: shootSome() }));
      train(33, 6, 0.25, (g) => E(g, 'zako', { x: W + 20, y: 130, vx: -3.4, vy: 0.8, shootAt: shootSome() }));
      train(36, 3, 1.2, (g, i) => E(g, 'turret', { x: [240, 90, 390][i], drop: i === 0 ? 'P' : null }));
      train(38, 10, 0.25, (g, i) => E(g, 'drone', { x: 80 + (i % 4) * 107, vy: 2.8, amp: 40, ph: i, shootAt: shootSome() }));
      at(43, (g) => [100, 240, 380].forEach((x, i) => E(g, 'shooter', { x, stopY: 120 + (i % 2) * 40, drop: i === 1 ? 'M' : null })));
      at(49, (g) => { E(g, 'big', { x: 130, stay: 360, drop: 'H' }); E(g, 'big', { x: 350, stay: 360 }); });
      train(58, 10, 0.2, (g, i) => E(g, 'jet', { x: i % 2 ? -20 : W + 20, y: -20, vx: i % 2 ? 3 : -3, vy: 6 }));
      at(62, (g) => [90, 390].forEach((x, i) => E(g, 'heli', { x, stopY: 150, drop: i ? 'B' : 'P' })));
      train(65, 8, 0.3, (g, i) => E(g, 'swoop', { x: i % 2 ? 60 : W - 60, vy: 4, dir: i % 2 ? 1 : -1, turnY: 240 }));
    });
  }

  // ----- STAGE 9: 번개 폭풍 (공중전, 헬기 · 큰 적 많음) -----
  function stage9Events() {
    return timeline((at, train) => {
      train(2, 8, 0.3, (g, i) => E(g, 'swoop', { x: i % 2 ? 60 : W - 60, vy: 3.8, dir: i % 2 ? 1 : -1, turnY: 200 }));
      at(5, (g) => { E(g, 'shooter', { x: 140, stopY: 140, drop: 'P' }); E(g, 'shooter', { x: 340, stopY: 140 }); });
      train(9, 10, 0.2, (g, i) => E(g, 'jet', { x: 40 + i * 44, y: -20, vx: 0, vy: 6.5 }));
      at(13, (g) => [100, 240, 380].forEach((x, i) => E(g, 'heli', { x, stopY: 120 + (i % 2) * 40, drop: i === 1 ? 'H' : null })));
      train(19, 12, 0.22, (g, i) => E(g, 'drone', { x: 240, vy: 2.8, amp: 170, ph: i * 0.5 }));
      at(23, (g) => E(g, 'big', { x: 240, drop: 'B', stay: 420 }));
      train(32, 6, 0.3, (g) => E(g, 'zako', { x: -20, y: 90, vx: 3.4, vy: 0.8, shootAt: shootSome() }));
      train(33, 6, 0.3, (g) => E(g, 'zako', { x: W + 20, y: 140, vx: -3.4, vy: 0.8, shootAt: shootSome() }));
      train(36, 8, 0.25, (g, i) => E(g, 'jet', { x: i % 2 ? -20 : W + 20, y: -20, vx: i % 2 ? 3.5 : -3.5, vy: 6 }));
      at(40, (g) => { E(g, 'big', { x: 130, stay: 380, drop: 'P' }); E(g, 'big', { x: 350, stay: 380, drop: 'H' }); });
      train(50, 8, 0.3, (g, i) => E(g, 'swoop', { x: i % 2 ? 60 : W - 60, vy: 4.2, dir: i % 2 ? 1 : -1, turnY: 260 }));
      at(54, (g) => [120, 360].forEach((x, i) => E(g, 'heli', { x, stopY: 150, drop: i ? 'M' : null })));
      train(58, 12, 0.2, (g, i) => E(g, 'drone', { x: 60 + (i % 6) * 72, vy: 3, amp: 40, ph: i }));
      at(63, (g) => E(g, 'big', { x: 240, stay: 360, drop: 'B' }));
    });
  }

  // ----- STAGE 10: 달 기지 (최종, 땅 + 하늘 다 나옴) -----
  function stage10Events() {
    return timeline((at, train) => {
      train(2, 12, 0.22, (g, i) => E(g, 'drone', { x: 60 + (i % 6) * 72, vy: 2.6, amp: 30, ph: i }));
      at(6, (g) => { E(g, 'shooter', { x: 140, stopY: 140, drop: 'P' }); E(g, 'shooter', { x: 340, stopY: 140 }); });
      train(9, 4, 0.8, (g, i) => E(g, 'turret', { x: [100, 380, 170, 310][i] }));
      train(10, 6, 0.6, (g, i) => E(g, 'tank', { x: 80 + i * 64, vx: i % 2 ? 0.4 : -0.4 }));
      train(15, 8, 0.25, (g, i) => E(g, 'jet', { x: i % 2 ? -20 : W + 20, y: -20, vx: i % 2 ? 3.5 : -3.5, vy: 6 }));
      at(19, (g) => E(g, 'big', { x: 240, drop: 'H', stay: 400 }));
      train(28, 8, 0.3, (g, i) => E(g, 'swoop', { x: i % 2 ? 60 : W - 60, vy: 4, dir: i % 2 ? 1 : -1, turnY: 200 }));
      at(31, (g) => [100, 240, 380].forEach((x, i) => E(g, 'heli', { x, stopY: 120 + (i % 2) * 40, drop: i === 1 ? 'B' : null })));
      train(36, 5, 0.8, (g, i) => E(g, 'turret', { x: 80 + i * 80, drop: i === 2 ? 'P' : null }));
      train(38, 10, 0.18, (g, i) => E(g, 'jet', { x: 40 + i * 44, y: -20, vx: 0, vy: 6.5 }));
      at(43, (g) => { E(g, 'big', { x: 130, stay: 380, drop: 'P' }); E(g, 'big', { x: 350, stay: 380, drop: 'H' }); });
      train(53, 10, 0.25, (g, i) => E(g, 'drone', { x: 240, vy: 2.8, amp: 160, ph: i * 0.6, shootAt: shootSome() }));
      train(55, 6, 0.5, (g, i) => E(g, 'tank', { x: 70 + i * 68 }));
      at(59, (g) => [120, 360].forEach((x, i) => E(g, 'shooter', { x, stopY: 150, drop: i ? 'H' : 'M' })));
      train(63, 8, 0.3, (g, i) => E(g, 'swoop', { x: i % 2 ? 60 : W - 60, vy: 4.2, dir: i % 2 ? 1 : -1, turnY: 260 }));
      at(67, (g) => E(g, 'big', { x: 240, stay: 360, drop: 'B' }));
    });
  }

  G.STAGES = [
    {
      name: 'STAGE 1',
      sub: '바다 위 하늘',
      sky: ['#0b1d3a', '#1d4e89'],
      bg: 'sea',
      intro: 'intro1', outro: 'outro1',
      events: stage1Events,
      boss: { name: '강철 요새', ai: 'fortress', hp: 3000, score: 50000, color: '#90a4ae', color2: '#e57373', y: 150, rx: 80, ry: 40 },
    },
    {
      name: 'STAGE 2',
      sub: '항구 도시',
      sky: ['#24163a', '#b4533f'],
      bg: 'city', toSea: true,                 // 바닥에 도시, 보스 앞에서 바다로 (draw.js)
      intro: 'intro2', outro: 'outro2',
      events: stage2Events,
      boss: { name: '강철 전함', ai: 'ship', shape: 'ship', ground: true, hp: 4200, score: 80000, color: '#78909c', color2: '#ff7043', y: 190, rx: 46, ry: 110 },
    },
    {
      name: 'STAGE 3',
      sub: '사막 기지',
      bg: 'desert',
      intro: 'intro3', outro: 'outro3',
      events: stage3Events,
      boss: { name: '거대 전차 샌드웜', ai: 'crawler', shape: 'crawler', ground: true, hp: 5000, score: 100000, color: '#a1887f', color2: '#e64a19', y: 170, rx: 90, ry: 70 },
    },
    {
      name: 'STAGE 4',
      sub: '구름 위 하늘 요새',
      bg: 'sky',
      intro: 'intro4', outro: 'outro4',
      events: stage4Events,
      boss: { name: '하늘 요새 아크', ai: 'ark', shape: 'ark', hp: 6000, score: 130000, color: '#eceff1', color2: '#7e57c2', y: 150, rx: 100, ry: 46 },
    },
    {
      name: 'FINAL STAGE',
      sub: '우주 — 아이언 코어',
      bg: 'space',
      intro: 'intro5', outro: 'outro5',
      events: stage5Events,
      boss: { name: '아이언 코어', ai: 'core', shape: 'core', hp: 8000, score: 200000, color: '#546e7a', color2: '#d50000', y: 170, rx: 64, ry: 64 },
    },
    // ----- CHAPTER 2 (스테이지 6 ~ 10) -----
    {
      name: 'STAGE 6',
      sub: '얼음 바다',
      bg: 'ice',
      intro: 'intro6', outro: 'outro6',
      events: stage6Events,
      boss: { name: '빙하 잠수모함 프로스트', ai: 'sub', shape: 'sub', ground: true, hp: 5200, score: 150000, color: '#4f6d8a', color2: '#26c6da', y: 180, rx: 44, ry: 100 },
    },
    {
      name: 'STAGE 7',
      sub: '화산 섬',
      bg: 'volcano',
      intro: 'intro7', outro: 'outro7',
      events: stage7Events,
      boss: { name: '마그마 드릴', ai: 'drill', shape: 'drill', ground: true, hp: 6000, score: 170000, color: '#5d4037', color2: '#ff6d00', y: 170, rx: 70, ry: 76 },
    },
    {
      name: 'STAGE 8',
      sub: '한밤의 네온 도시',
      bg: 'night',
      intro: 'intro8', outro: 'outro8',
      events: stage8Events,
      boss: { name: '스텔스 폭격기 나이트윙', ai: 'stealth', shape: 'stealth', hp: 7000, score: 200000, color: '#263238', color2: '#ff2bd6', y: 150, rx: 100, ry: 40 },
    },
    {
      name: 'STAGE 9',
      sub: '번개 폭풍',
      bg: 'storm',
      intro: 'intro9', outro: 'outro9',
      events: stage9Events,
      boss: { name: '폭풍 비행선 볼트', ai: 'storm', shape: 'storm', hp: 8000, score: 240000, color: '#37474f', color2: '#4a4426', y: 150, rx: 90, ry: 50 },
    },
    {
      name: 'FINAL STAGE',
      sub: '달 기지 — 블랙 코어',
      bg: 'moon',
      intro: 'intro10', outro: 'outro10',
      events: stage10Events,
      boss: { name: '블랙 코어', ai: 'blackcore', shape: 'blackcore', hp: 10000, score: 300000, color: '#1c1030', color2: '#7c4dff', y: 170, rx: 64, ry: 64 },
    },
    // STAGE 11 (CHAPTER 3) 은 여기에 추가
  ];

  // 챕터 = 스테이지 5개씩 묶음. from / to = G.STAGES 번호 (0부터). 앞 챕터를 깨야 다음 챕터가 열림
  G.CHAPTERS = [
    { name: 'CHAPTER 1', sub: '아이언 클라우드', from: 0, to: 4, ending: '아이언 클라우드를 물리쳤다! 하늘에 평화가…' },
    { name: 'CHAPTER 2', sub: '블랙 스톰', from: 5, to: 9, ending: '블랙 스톰을 물리쳤다! 이번엔 진짜 평화!' },
  ];
})();
