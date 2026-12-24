/* ============================================================
   プレゼントが開くアニメーション（スクロール連動）
   ① リボンがほどける  ② ほどけたリボンが、結び目のほうへ少しずつ短くなって消える
   ③ 壁が1枚ずつ、ぱたっと倒れる  ④ ♥が出てくる
   座標はすべて SVG の座標（600×600のアートボード上の位置）
   ============================================================ */

/* リボンの消え方
   "pull" : 長いほうから順に、結び目のほうへ引き戻されて、さささっと消えていく（おすすめ）
   "fade" : 引っぱる動きをやめて、リボンのついた箱 → リボンのない箱 へ、じわっと切り替える
   「pull」が不自然だったら、ここを "fade" に変えるだけでOK */
const RIBBON_EXIT = "pull";

const scene = document.querySelector(".scene");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (scene && window.gsap && window.ScrollTrigger && !reduceMotion) {
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- 壁の倒れ方 ----------
     各壁は「底の辺(A→B)」を軸に、外側へ θ 度 回転する。
     up    : 立っているときの「上方向」ベクトル
     out   : 倒れたときに向かう方向（画面上のベクトル）
     この2つから、壁の線画をそのまま変形する行列を毎フレーム計算する */
  const WALLS = {
    fl: { sel: ".wall-fl", A: [205.7, 373.0], B: [303.5, 400.1], up: [ 0.3, -132.4], out: [-97.5,  26.5] }, // 手前・左
    fr: { sel: ".wall-fr", A: [303.7, 399.3], B: [401.7, 372.7], up: [-0.1, -132.0], out: [ 98.3,  26.1] }, // 手前・右
    bl: { sel: ".wall-bl", A: [206.7, 373.0], B: [303.4, 347.4], up: [-0.1, -125.9], out: [-98.3, -26.1] }, // 奥・左
    br: { sel: ".wall-br", A: [303.6, 345.6], B: [401.8, 372.5], up: [-0.3, -126.5], out: [ 97.5, -26.5] }  // 奥・右
  };
  for (const w of Object.values(WALLS)) { w.el = scene.querySelector(w.sel); w.theta = 0; }

  function applyWall(w) {
    const t = w.theta * Math.PI / 180;
    const [ax, ay] = w.A, [bx, by] = w.B;
    const dx = bx - ax, dy = by - ay;                         // 軸（動かない）
    const ux = w.up[0], uy = w.up[1];                         // 立っているときの上
    const vx = Math.cos(t) * ux + Math.sin(t) * w.out[0];     // 今の上（回転途中）
    const vy = Math.cos(t) * uy + Math.sin(t) * w.out[1];
    const det = dx * uy - ux * dy;
    // M = [d v] · [d u]^-1
    const m11 = (dx * uy - vx * dy) / det, m12 = (-dx * ux + vx * dx) / det;
    const m21 = (dy * uy - vy * dy) / det, m22 = (-dy * ux + vy * dx) / det;
    const e = ax - (m11 * ax + m12 * ay), f = ay - (m21 * ax + m22 * ay);
    w.el.setAttribute("transform", `matrix(${m11} ${m21} ${m12} ${m22} ${e} ${f})`);
  }

  /* ---------- リボンの形（ribbon-a〜c.svg を点の列にしたもの） ----------
     2つの形の間を、点ごとに補間して「ほどける」動きを作る */
  function pathFromPts(a) {
    const n = a.length / 2;
    let d = `M${a[0]} ${a[1]}`;
    for (let i = 1; i < n - 1; i++) {
      const cx = a[2 * i], cy = a[2 * i + 1];
      d += `Q${cx} ${cy} ${(cx + a[2 * i + 2]) / 2} ${(cy + a[2 * i + 3]) / 2}`;
    }
    return d + `L${a[2 * n - 2]} ${a[2 * n - 1]}`;
  }
  const PIECES = {
    loop0: { el: scene.querySelector(".loop-0"), keys: RIBBON.loop0 },
    loop1: { el: scene.querySelector(".loop-1"), keys: RIBBON.loop1 },
    tailL: { el: scene.querySelector(".tail-l"), keys: RIBBON.tailL },
    tailR: { el: scene.querySelector(".tail-r"), keys: RIBBON.tailR }
  };
  // key[k] から key[k+1] へ、進み具合 u(0〜1) だけ動かした形を描く
  function renderPiece(p, k, u) {
    const a = p.keys[k], b = p.keys[k + 1], out = new Array(a.length);
    for (let i = 0; i < a.length; i++) out[i] = a[i] + (b[i] - a[i]) * u;
    p.el.setAttribute("d", pathFromPts(out));
  }
  Object.values(PIECES).forEach(p => renderPiece(p, 0, 0));

  /* 輪が「ゼロになるまで」小さくなる
     Bの形の輪を、結び目に向かって s 倍（1→0）に縮める。少しひねりながら、
     長いしっぽ（右下）に引っぱられるように寄っていく。線の太さも一緒に細くなるので、
     最後はぷつっと切れずに、すっと見えなくなる */
  const KNOT = [306, 241.5];
  Object.values(PIECES).forEach(p => { p.w = parseFloat(p.el.getAttribute("stroke-width")) || 11; });
  ["loop0", "loop1"].forEach(name => {
    const p = PIECES[name], b = p.keys[1];
    let sx = 0; for (let i = 0; i < b.length; i += 2) sx += b[i];
    p.side = (sx / (b.length / 2) < KNOT[0]) ? -1 : 1;           // 左の輪 = -1 / 右の輪 = +1
  });
  function renderLoopShrink(p, s) {
    const b = p.keys[1], out = new Array(b.length);
    const t = (1 - s) * 0.5 * p.side, c = Math.cos(t), sn = Math.sin(t);   // ひねり
    const dx = 16 * (1 - s), dy = 7 * (1 - s);                             // 右下へ寄る
    for (let i = 0; i < b.length; i += 2) {
      const x = (b[i] - KNOT[0]) * s, y = (b[i + 1] - KNOT[1]) * s;
      out[i] = KNOT[0] + x * c - y * sn + dx;
      out[i + 1] = KNOT[1] + x * sn + y * c + dy;
    }
    p.el.setAttribute("d", pathFromPts(out));
    p.el.style.strokeWidth = (p.w * Math.pow(Math.max(s, 0), 0.7)) + "px";
  }

  /* しっぽが「結び目のほうへ、少しずつ短くなる」
     Cの形のしっぽを、結び目から数えて f の長さ（1→0）だけ残して描く。
     線の点の列を切って描くので、ブラウザによる差が出ない。
     結び目側の端は、元の形（四角い先端）のまま動かさない → 真ん中の重なりが最後まで残る。
     最後の部分は線も細くなって、ぷつっと切れずに見えなくなる */
  function renderTailRetract(p, f) {
    const a = p.keys[2], n = a.length / 2;
    const pos = Math.max(0, Math.min(1, f)) * (n - 1), i = Math.floor(pos), t = pos - i;
    const out = a.slice(0, 2 * (i + 1));
    if (i < n - 1 && t > 0) out.push(a[2 * i] + (a[2 * i + 2] - a[2 * i]) * t, a[2 * i + 1] + (a[2 * i + 3] - a[2 * i + 1]) * t);
    p.el.style.strokeWidth = f < 1 ? (p.w * Math.pow(Math.min(1, f / 0.15), 0.8)) + "px" : "";
    p.el.setAttribute("d", out.length >= 6 ? pathFromPts(out)
      : `M${out[0]} ${out[1]}L${out[2] ?? out[0]} ${out[3] ?? out[1]}`);
  }

  /* ---------- 初期状態 ---------- */
  const HEART_SCALE = 2.6;                                  // ♥の最終的な大きさ（倍率）
  gsap.set(".heart", { svgOrigin: "300 201.2", scale: 0.15, y: 145, opacity: 0 });

  /* ---------- タイムライン（全体の長さ = 1） ---------- */
  const tl = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: "#layout",
      start: "top top",
      end: "bottom bottom",
      scrub: 0.8,                        // 少し遅れて追いかけるので、なめらか
      onUpdate: self => scene.classList.toggle("is-done", self.progress > 0.985)
    }
  });
  tl.set({}, {}, 1);                     // 長さを 1 に固定

  // 形を k → k+1 へ動かす
  function morph(name, k, start, dur, ease = "power2.inOut") {
    const p = PIECES[name], o = { u: 0 };
    tl.to(o, { u: 1, duration: dur, ease, onUpdate: () => renderPiece(p, k, o.u) }, start);
  }
  // 輪を、ゼロになるまで縮める
  function shrink(name, start, dur) {
    const p = PIECES[name], o = { s: 1 };
    tl.to(o, { s: 0, duration: dur, ease: "power2.inOut", onUpdate: () => renderLoopShrink(p, o.s) }, start);
  }
  // しっぽを、結び目のほうへ短くしていく
  function retract(name, start, dur) {
    const p = PIECES[name], o = { f: 1 };
    tl.to(o, { f: 0, duration: dur, ease: "sine.inOut", onUpdate: () => renderTailRetract(p, o.f) }, start);
  }

  /* ===== ① リボンがほどける（0.04〜0.30） ===== */
  // A→B：右の長いしっぽを引く。輪の形が変わっていく
  morph("tailR", 0, 0.04, 0.11);
  morph("tailL", 0, 0.05, 0.11);
  morph("loop0", 0, 0.04, 0.11);
  morph("loop1", 0, 0.04, 0.11);

  // B→C：しっぽがのびて、左右の輪が「引っぱられて」ゼロになるまで小さくなる
  morph("tailR", 1, 0.16, 0.11);
  morph("tailL", 1, 0.17, 0.11);
  shrink("loop1", 0.15, 0.13);       // 引っぱられるほう（右）から
  shrink("loop0", 0.17, 0.13);

  /* ===== ② ほどけたリボンが消える（0.29〜0.50） ===== */
  if (RIBBON_EXIT === "pull") {
    // 箱を走る帯も、しっぽも、結び目のほう（箱の上）へ少しずつ短くなって消えていく。
    // 長いほう（右）が先に、短いほう（左）が少し遅れて
    // ① 縦の帯が上へ引き戻される（上の交差部分は残す）
    // ② 最後に、上の交差部分が左右から真ん中へ縮んで、しっぽと一緒に1点に集まって消える
    tl.to(".clip-a", { attr: { height: 55 },        duration: 0.11, ease: "sine.inOut" }, 0.29)
      .to(".clip-b", { attr: { height: 55 },        duration: 0.10, ease: "sine.inOut" }, 0.31)
      .to(".clip-a", { attr: { x: 306, width: 0 },  duration: 0.09, ease: "sine.inOut" }, 0.40)
      .to(".clip-b", { attr: { x: 306, width: 0 },  duration: 0.09, ease: "sine.inOut" }, 0.41);
    retract("tailR", 0.29, 0.20);
    retract("tailL", 0.31, 0.19);
  } else {
    // 「リボンのついた箱」→「リボンのない箱」へ、じわっと
    tl.to(".ribbon", { opacity: 0, duration: 0.18, ease: "power1.inOut" }, 0.29);
  }

  /* ===== ③ 壁が1枚ずつ、ぱたっと倒れる（0.50〜0.84） ===== */
  // 上のふち → 奥の壁 に入れ替わる（同じ位置なので見た目は変わらない）
  tl.to(".lid-edge", { opacity: 0, duration: 0.02 }, 0.50)
    .to([".wall-bl", ".wall-br"], { opacity: 1, duration: 0.02 }, 0.50);

  // fall: 加速しながら倒れる → bounce: 床に当たって少し跳ね返り、落ち着く
  function drop(key, start, fall = 0.14, bounce = 5) {
    const w = WALLS[key], u = () => applyWall(w);
    tl.to(w, { theta: 90, duration: fall, ease: "power2.in", onUpdate: u }, start)
      .to(w, { theta: 90 - bounce, duration: 0.03, ease: "power1.out", onUpdate: u }, start + fall)
      .to(w, { theta: 90, duration: 0.03, ease: "power1.in", onUpdate: u }, start + fall + 0.03);
  }
  // 箱が開くと、床に落ちる影も一緒に広がって、少しうすくなる
  gsap.set(".shadow", { svgOrigin: "304 373" });
  tl.to(".shadow", { scaleX: 1.6, scaleY: 1.5, opacity: 0.6, duration: 0.30, ease: "power1.inOut" }, 0.54);

  drop("fl", 0.52);              // ばらばらのタイミングで
  drop("br", 0.56, 0.13, 4);
  drop("fr", 0.61, 0.14, 6);
  drop("bl", 0.65, 0.13, 4);

  /* ===== ④ ♥が出てくる（0.85〜1.0） ===== */
  tl.to(".heart", { opacity: 1, duration: 0.05 }, 0.85)
    .to(".heart", { y: 0,                duration: 0.15, ease: "power2.out" }, 0.85)
    .to(".heart", { scale: HEART_SCALE,  duration: 0.15, ease: "back.out(1.8)" }, 0.85);
}

/* ============================================================
   ナビの下線（今いる場所を表示）
   ============================================================ */
const links = document.querySelectorAll(".nav a");
const aboutEl = document.getElementById("about");
const projectsEl = document.getElementById("projects");

function updateNav() {
  const mid = window.innerHeight * 0.5;
  let current = null;
  if (aboutEl.getBoundingClientRect().top < mid) current = "about";
  else if (projectsEl.getBoundingClientRect().top < mid) current = "projects";
  links.forEach(a => a.classList.toggle("is-active", a.dataset.target === current));
}

/* ============================================================
   右下の TOP ボタン
   ・ファーストビューでは出さない。スクロールが始まったら出現
   ・フッターが見えてきたら、フッターに重ならないよう押し上げる
   ============================================================ */
const toTop = document.querySelector(".to-top");
const footer = document.querySelector("footer");
const TOP_GAP = 21;

function updateToTop() {
  toTop.classList.toggle("is-visible", window.scrollY > 40);
  const overlap = Math.max(0, window.innerHeight - footer.getBoundingClientRect().top);
  toTop.style.bottom = (TOP_GAP + overlap) + "px";
}

function onScroll() { updateNav(); updateToTop(); }
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll);
onScroll();
