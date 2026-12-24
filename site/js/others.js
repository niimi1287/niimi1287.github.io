/* Other Projects：他の作品が、ゆっくり横に流れ続ける
   ・マウスを乗せている間（キーボードで操作している間）は止まる
   ・左右の矢印で、1つずつ送れる
   ・端はつなげてあるので、ぐるぐる続く
   ・「動きを減らす」設定のときは、自動では動かない（矢印では動かせる） */
(() => {
  const viewport = document.querySelector(".others__viewport");
  const track = document.querySelector(".others__track");
  if (!viewport || !track) return;

  const SPEED = 34;                       // 1秒あたりに流れるpx（大きいほど速い）
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const items = [...track.children];
  const itemEnd = el => el.offsetLeft + el.offsetWidth + parseFloat(getComputedStyle(el).marginRight);
  let setW = 0, step = 0;

  function measure() {
    setW = itemEnd(items[items.length - 1]) - items[0].offsetLeft;     // 作品1セットぶんの幅
    step = items.length > 1 ? items[1].offsetLeft - items[0].offsetLeft : setW;   // 1つぶんの幅（矢印で動く量）
  }
  // 見えている幅より長くなるように、コピーを足して、つなげる
  function fill() {
    measure();
    const need = Math.ceil(viewport.clientWidth / setW);
    const have = track.children.length / items.length - 1;
    for (let n = have; n < need; n++) {
      items.forEach(li => {
        const c = li.cloneNode(true);
        c.setAttribute("aria-hidden", "true");
        c.querySelectorAll("a").forEach(a => { a.tabIndex = -1; });
        track.appendChild(c);
      });
    }
  }
  fill();

  let x = 0, paused = false, anim = null, last = performance.now();
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const wrap = v => ((v % setW) + setW) % setW;

  function frame(now) {
    const dt = Math.min(now - last, 60); last = now;
    if (anim) {
      const t = Math.min((now - anim.t0) / anim.dur, 1);
      x = anim.from + (anim.to - anim.from) * ease(t);
      if (t >= 1) anim = null;
    } else if (!paused && !reduce) {
      x += SPEED * dt / 1000;
    }
    x = wrap(x);
    track.style.transform = `translate3d(${-x}px,0,0)`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  document.querySelectorAll(".others__btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const base = anim ? anim.to : x;
      anim = { from: x, to: base + Number(btn.dataset.dir) * step, t0: performance.now(), dur: reduce ? 1 : 650 };
    });
  });

  const stop = () => { paused = true; }, go = () => { paused = false; };
  viewport.addEventListener("pointerenter", stop);
  viewport.addEventListener("pointerleave", go);
  viewport.addEventListener("focusin", stop);
  viewport.addEventListener("focusout", go);
  window.addEventListener("resize", () => { fill(); });
})();
