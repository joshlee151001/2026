// ===== 비행기 종류 =====
// 새 비행기를 넣으려면 이 목록에 하나 추가하면 선택 화면에 자동으로 나옴.
//   speed  : 움직이는 속도
//   hp     : 체력 칸 수 (맞으면 1칸씩 줄고, 다 줄면 목숨 -1)
//   rate   : 총 쏘는 간격 (프레임, 작을수록 빠름)
//   shots(lv) : 무기 단계(1~4)마다 한 번에 나가는 총알 목록
//      s(옆 위치, 앞뒤 위치, 각도(도), 데미지, 가로, 세로)
//   charge : 차지샷 (총을 1.5초 안 쏘면 모이고, 그때 총 누르면 나감) — 종류는 weapons.js
//   bomb   : 비장의 무기 (폭탄). 적 총알 전부 삭제는 공통, 모양 · 이름만 다름 — 그림은 draw.js
//   유도 미사일은 3단계부터 모든 비행기 똑같이 나감.
(function () {
  const s = (x, y, a, dmg, w, h) => ({ x, y, a, dmg, w, h });

  // Josh 가 직접 만든 비행기들 (예전 8대는 지움 — 차지샷 · 폭탄 종류는 weapons.js / draw.js 에 남아 있어서 다시 쓸 수 있음)
  //   color = 1P 색, color2 = 2P 색 (같은 비행기여도 사람마다 색이 다름)
  G.PLANES = [
    {
      id: 't1', name: 'T-1', desc: '기본 기체 · 보통 속도 · 앞으로 2줄',
      speed: 4.6, rate: 6, hp: 3, color: '#b388ff', color2: '#69f0ae',
      charge: { name: 'T-AI 소총', kind: 'aiRifle', desc: '총알 5발이 랜덤 적을 따라감' },
      bomb: { name: 'T-AI 드론', kind: 'aiDrones', desc: '드론 떼가 2초 동안 랜덤 적을 처치' },
      shots(lv) {
        const o = [s(-5, 0, 0, 1.8, 4, 14), s(5, 0, 0, 1.8, 4, 14)];
        if (lv >= 2) o.push(s(-11, 4, 0, 1.8, 4, 12), s(11, 4, 0, 1.8, 4, 12));
        if (lv >= 3) o.push(s(-15, 8, -8, 1.6, 4, 12), s(15, 8, 8, 1.6, 4, 12));
        if (lv >= 4) o.push(s(0, -4, 0, 2.4, 5, 16));
        return o;
      },
    },
    {
      id: 't2', name: 'T-2', desc: '빠름 · 덩어리 레이저',
      speed: 5.4, rate: 7, hp: 3, color: '#b388ff', color2: '#69f0ae',
      shotKind: 'chunk',                     // 기본 총 모양 = 덩어리 레이저 (draw.js)
      charge: { name: 'T-대형 총', kind: 'bigGuns', desc: '대형 총 여러 개가 동시에 발사' },
      bomb: { name: 'T-대형 자동 총', kind: 'autoGuns', desc: '2초 동안 화면 전체에 총 난사' },
      shots(lv) {
        const o = [s(0, 0, 0, 4.2, 10, 24)];                                    // 1단계: 굵은 덩어리 1줄
        if (lv >= 2) o.push(s(-12, 6, 0, 3, 8, 20), s(12, 6, 0, 3, 8, 20));       // 2단계: 옆 2줄
        if (lv >= 3) o[0] = s(0, 0, 0, 5.5, 14, 30);                              // 3단계: 가운데 더 굵게
        if (lv >= 4) o.push(s(-20, 10, -7, 3, 8, 18), s(20, 10, 7, 3, 8, 18));    // 4단계: 비스듬히 2줄
        return o;
      },
    },
    {
      id: 't3', name: 'T-3', desc: '빠름 · 체력 4칸 · 복사 전투기',
      speed: 5.4, rate: 6, hp: 4, color: '#b388ff', color2: '#69f0ae',
      charge: { name: '복사 전투기', kind: 'copyJet', desc: '똑같은 T-3 1대가 3초 동안 AI로 같이 싸움' },
      bomb: { name: '분신술', kind: 'clones', time: 180, desc: '3초 동안 T-3 가 10대! 9대는 AI로 싸움' },
      shots(lv) {
        const o = [s(-4, 0, 0, 1.9, 4, 14), s(4, 0, 0, 1.9, 4, 14)];
        if (lv >= 2) o.push(s(-10, 4, -4, 1.7, 4, 12), s(10, 4, 4, 1.7, 4, 12));
        if (lv >= 3) o.push(s(0, -4, 0, 2.2, 5, 16));
        if (lv >= 4) o.push(s(-16, 8, -10, 1.6, 4, 12), s(16, 8, 10, 1.6, 4, 12));
        return o;
      },
    },
  ];

  // 둘이 거의 동시에 폭탄 → 합체 폭탄 (최강)
  G.COMBO_BOMB = { name: '더블 스트라이크', kind: 'combo' };
})();
