// ===== 비행기 종류 =====
// 새 비행기를 넣으려면 이 목록에 하나 추가하면 선택 화면에 자동으로 나옴.
//   speed  : 움직이는 속도
//   rate   : 총 쏘는 간격 (프레임, 작을수록 빠름)
//   shots(lv) : 무기 단계(1~4)마다 한 번에 나가는 총알 목록
//      s(옆 위치, 앞뒤 위치, 각도(도), 데미지, 가로, 세로)
//   charge : 차지샷 (총을 1.5초 안 쏘면 모이고, 그때 총 누르면 나감) — 종류는 weapons.js
//   bomb   : 비장의 무기 (폭탄). 적 총알 전부 삭제는 공통, 모양 · 이름만 다름 — 그림은 draw.js
//   유도 미사일은 3단계부터 모든 비행기 똑같이 나감.
(function () {
  const s = (x, y, a, dmg, w, h) => ({ x, y, a, dmg, w, h });

  G.PLANES = [
    {
      id: 'sparrow', name: '스패로', desc: '빠름 · 넓게 퍼지는 총',
      speed: 5.2, rate: 6, color: '#4fc3f7',
      charge: { name: '스프레드 버스트', kind: 'spread', desc: '큰 총알 15발 부채꼴' },
      bomb: { name: '스톰 레인', kind: 'storm', desc: '하늘에서 미사일 비' },
      shots(lv) {
        const o = [s(-6, 0, 0, 2, 4, 14), s(6, 0, 0, 2, 4, 14)];
        if (lv >= 2) o.push(s(-10, 4, -10, 2, 4, 12), s(10, 4, 10, 2, 4, 12));
        if (lv >= 3) o.push(s(-14, 8, -20, 2, 4, 12), s(14, 8, 20, 2, 4, 12));
        if (lv >= 4) o.push(s(-16, 10, -32, 2, 4, 12), s(16, 10, 32, 2, 4, 12));
        return o;
      },
    },
    {
      id: 'hawk', name: '호크', desc: '보통 · 앞 + 옆 균형',
      speed: 4.5, rate: 6, color: '#81c784',
      charge: { name: '하이퍼 레이저', kind: 'laser', desc: '앞으로 굵은 레이저' },
      bomb: { name: '썬더 크로스', kind: 'thunder', desc: '번개 십자 빛줄기' },
      shots(lv) {
        const o = [];
        const n = lv >= 4 ? 4 : lv >= 2 ? 3 : 2;           // 앞으로 나가는 줄 수
        for (let i = 0; i < n; i++) o.push(s((i - (n - 1) / 2) * 9, 0, 0, 2, 5, 16));
        if (lv >= 3) o.push(s(-12, 6, -14, 2, 4, 12), s(12, 6, 14, 2, 4, 12));
        return o;
      },
    },
    {
      id: 'bulldog', name: '불독', desc: '느림 · 앞으로 모이는 센 총',
      speed: 3.8, rate: 7, color: '#ffb74d',
      charge: { name: '기가 미사일', kind: 'bigmissile', desc: '닿으면 크게 폭발' },
      bomb: { name: '메가 블래스트', kind: 'mega', desc: '거대한 충격파' },
      shots(lv) {
        const o = [], n = lv + 1;
        for (let i = 0; i < n; i++) o.push(s((i - (n - 1) / 2) * 7, 0, 0, 3, 7, 20));
        return o;
      },
    },
    {
      // 상점에서 제일 비싼 비행기
      id: 'phoenix', name: '피닉스', desc: '빠름 · 센 총 + 넓게',
      speed: 4.9, rate: 5, color: '#ff7043',
      charge: { name: '블레이즈 볼', kind: 'fireball', desc: '따라가는 불덩이 8개' },
      bomb: { name: '피닉스 다이브', kind: 'phoenix', desc: '불새가 화면을 휩쓸기' },
      shots(lv) {
        const o = [];
        const n = lv >= 3 ? 3 : 2;
        for (let i = 0; i < n; i++) o.push(s((i - (n - 1) / 2) * 8, 0, 0, 3, 6, 18));
        if (lv >= 2) o.push(s(-12, 6, -12, 2, 4, 12), s(12, 6, 12, 2, 4, 12));
        if (lv >= 4) o.push(s(-16, 10, -26, 2, 4, 12), s(16, 10, 26, 2, 4, 12));
        return o;
      },
    },
  ];

  // 둘이 거의 동시에 폭탄 → 합체 폭탄 (최강)
  G.COMBO_BOMB = { name: '더블 스트라이크', kind: 'combo' };
})();
