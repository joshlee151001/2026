// ===== 자주 쓰는 작은 계산들 =====
G.U = {
  clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
  rand: (a, b) => a + Math.random() * (b - a),
  pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
  deg: (d) => (d * Math.PI) / 180,

  // 두 원이 겹치는지 (a.r, b.r = 반지름)
  hit(a, b) {
    const dx = a.x - b.x, dy = a.y - b.y, r = a.r + b.r;
    return dx * dx + dy * dy < r * r;
  },

  // 점(원)이 타원 안에 있는지 (보스처럼 가로로 긴 몸)
  hitEllipse(o, cx, cy, rx, ry) {
    const dx = (o.x - cx) / (rx + o.r), dy = (o.y - cy) / (ry + o.r);
    return dx * dx + dy * dy < 1;
  },

  // 화면 밖으로 m 픽셀 이상 나갔는지
  offscreen(o, m = 40) {
    return o.x < -m || o.x > G.CFG.W + m || o.y < -m || o.y > G.CFG.H + m;
  },

  onscreen(o) {
    return o.x > 0 && o.x < G.CFG.W && o.y > 0 && o.y < G.CFG.H;
  },
};
