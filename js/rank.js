// ===== 랭킹 TOP 10 =====
// 이 컴퓨터 · 이 브라우저에만 저장 (localStorage). 서버 필요 없음.
// 한 줄 = { name: 'ABC', score, stage: 도달한 스테이지, date: 'YYYY-MM-DD' }
G.rank = {
  CHARS: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.!',

  list() {
    try {
      const a = JSON.parse(localStorage.getItem(G.CFG.RANK_KEY) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  },

  hi() {
    const a = G.rank.list();
    return a.length ? a[0].score : 0;
  },

  // 이 점수가 TOP 10 에 들어가나
  qualifies(score) {
    if (score <= 0) return false;
    const a = G.rank.list();
    return a.length < G.CFG.RANK_SIZE || score > a[a.length - 1].score;
  },

  // 넣고 몇 등인지 돌려줌 (1부터)
  add(name, score, stage) {
    const a = G.rank.list();
    const d = new Date();
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const row = { name, score, stage, date };
    a.push(row);
    a.sort((x, y) => y.score - x.score);
    const top = a.slice(0, G.CFG.RANK_SIZE);
    try { localStorage.setItem(G.CFG.RANK_KEY, JSON.stringify(top)); } catch (e) { /* 저장 안 돼도 게임은 계속 */ }
    return top.indexOf(row) + 1;
  },
};
