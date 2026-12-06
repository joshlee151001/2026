// ===== 저장 (코인 · 산 비행기 · 강화) =====
// 팀 공용 지갑 하나. 이 컴퓨터 · 이 브라우저에만 저장 (localStorage). 서버 필요 없음.
// 저장 모양: { coins, owned: { t1: true, ... }, up: { t1: { atk: 2, spd: 0, chg: 1 } },
//            sel: { 1: 't1', 2: 't2' } (1P · 2P 가 고른 비행기), ch: { 1: true } (깬 챕터) }
G.UPGRADES = [
  { id: 'atk', name: '공격력', desc: '총알 · 차지샷 데미지 +10%' },
  { id: 'spd', name: '속도', desc: '움직이는 속도 +5%' },
  { id: 'chg', name: '차지 속도', desc: '차지 모이는 시간 -10%' },
  { id: 'hp', name: '체력', desc: '체력 +1칸' },
];

G.save = (function () {
  const fresh = () => ({ coins: 0, owned: Object.fromEntries(G.PLANES.filter((p) => !G.CFG.PLANE_PRICE[p.id]).map((p) => [p.id, true])), up: {}, sel: { 1: G.PLANES[0].id, 2: G.PLANES[0].id }, ch: {} });   // 무료 비행기는 처음부터 가짐
  let data = load();

  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(G.CFG.SAVE_KEY) || 'null');
      if (d && typeof d.coins === 'number') {
        const f = fresh();
        return { coins: d.coins, owned: Object.assign(f.owned, d.owned), up: d.up || {}, sel: Object.assign(f.sel, d.sel), ch: d.ch || {} };
      }
    } catch (e) { /* 망가진 저장은 새로 시작 */ }
    return fresh();
  }
  function write() {
    try { localStorage.setItem(G.CFG.SAVE_KEY, JSON.stringify(data)); } catch (e) { /* 저장 안 돼도 게임은 계속 */ }
  }

  const S = {
    get coins() { return data.coins; },
    addCoins(n) { data.coins = Math.max(0, data.coins + Math.floor(n)); write(); },
    owns: (id) => !!data.owned[id],
    price: (id) => G.CFG.PLANE_PRICE[id] || 0,
    buyPlane(id) {
      const p = S.price(id);
      if (data.owned[id] || data.coins < p) return false;
      data.coins -= p;
      data.owned[id] = true;
      write();
      return true;
    },
    level: (id, stat) => (data.up[id] && data.up[id][stat]) || 0,
    // 다음 레벨 가격 (최대면 null)
    upCost(id, stat) {
      const l = S.level(id, stat);
      return l >= G.CFG.UPGRADE_MAX ? null : G.CFG.UPGRADE_COST[l];
    },
    buyUp(id, stat) {
      const c = S.upCost(id, stat);
      if (c === null || data.coins < c || !data.owned[id]) return false;
      data.coins -= c;
      (data.up[id] = data.up[id] || {})[stat] = S.level(id, stat) + 1;
      write();
      return true;
    },
    // 고른 비행기 (상점에서 고름). 없거나 안 가진 비행기면 첫 번째 가진 비행기
    selected(n) {
      const id = data.sel[n];
      const i = G.PLANES.findIndex((p) => p.id === id);
      return i >= 0 && data.owned[id] ? i : S.ownedIndexes()[0];
    },
    select(n, idx) {
      const p = G.PLANES[idx];
      if (!p || !data.owned[p.id]) return false;
      data.sel[n] = p.id; write();
      return true;
    },
    // 챕터: 1 은 처음부터, 다음 챕터는 앞 챕터를 깨야 열림
    chapterOpen: (c) => c <= 1 || !!data.ch[c - 1],
    clearChapter(c) { data.ch[c] = true; write(); },
    openAllChapters() { for (let c = 1; c <= 9; c++) data.ch[c] = true; write(); },   // 테스트용 (F8)
    ownedIndexes: () => G.PLANES.map((p, i) => (data.owned[p.id] ? i : -1)).filter((i) => i >= 0),
    reload() { data = load(); },
  };
  return S;
})();
