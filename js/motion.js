// Gesture physics. While a finger is down the element is the finger; when it lifts, a spring takes over
// from the current position at the finger's speed, and can be caught again at any moment.
export const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const phone = () => matchMedia("(max-width: 44rem)").matches;

// Where a flick would come to rest, using scroll-like deceleration. Velocity is in px/s.
export const project = (v, rate = .998) => (v / 1000) * rate / (1 - rate);
// The further past the edge, the less it follows.
export const rubber = (over, size, c = .55) => (over * size * c) / (size + c * Math.abs(over));

// Apple's two spring parameters: damping ratio and response in seconds.
export function spring({ from, to, velocity = 0, damping = 1, response = .35, onframe, done }) {
  const w = 2 * Math.PI / response, x0 = from - to, t0 = performance.now();
  let raf = 0, x = from, v = velocity, over = false;
  const at = t => {
    if (damping >= 1) {
      const b = velocity + w * x0, e = Math.exp(-w * t);
      return [to + (x0 + b * t) * e, (b - w * (x0 + b * t)) * e];
    }
    const wd = w * Math.sqrt(1 - damping * damping), a = damping * w, b = (velocity + a * x0) / wd, e = Math.exp(-a * t), c = Math.cos(wd * t), s = Math.sin(wd * t);
    return [to + e * (x0 * c + b * s), e * ((b * wd - a * x0) * c - (x0 * wd + a * b) * s)];
  };
  const step = now => {
    [x, v] = at(Math.max(0, now - t0) / 1000);
    if (Math.abs(x - to) < .4 && Math.abs(v) < 12) { over = true; x = to; v = 0; onframe(to); done?.(); return; }
    onframe(x); raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return { stop() { cancelAnimationFrame(raf); over = true; return { x, v }; }, get running() { return !over; } };
}

// One-axis drag for touch and pen. `grab` runs on touch-down and returns true if it caught something mid-flight,
// `begin` runs once the direction is clear, `move` gets the 1:1 distance, `end` gets distance and velocity.
export function drag(el, axis, { can = () => true, grab = () => false, begin = () => {}, move, end }) {
  let id = null, live = false, sx = 0, sy = 0, origin = 0, trail = [], quiet = 0;
  const pos = e => axis === "x" ? e.clientX : e.clientY;
  const start = e => { live = true; origin = pos(e); trail = [[e.timeStamp, origin]]; el.setPointerCapture(e.pointerId); begin(); };
  el.addEventListener("pointerdown", e => {
    if (id !== null || e.pointerType === "mouse" || !can(e)) return;
    id = e.pointerId; live = false; sx = e.clientX; sy = e.clientY;
    if (grab()) start(e);
  });
  el.addEventListener("pointermove", e => {
    if (e.pointerId !== id) return;
    if (!live) {
      const dx = Math.abs(e.clientX - sx), dy = Math.abs(e.clientY - sy), along = axis === "x" ? dx : dy, across = axis === "x" ? dy : dx;
      if (across > 10 && across >= along) { id = null; return; }
      if (along < 10) return;
      start(e); return;
    }
    trail.push([e.timeStamp, pos(e)]);
    while (trail.length > 2 && e.timeStamp - trail[0][0] > 90) trail.shift();
    move(pos(e) - origin);
  });
  const finish = (e, cancelled) => {
    if (e.pointerId !== id) return;
    id = null; if (!live) return;
    live = false; quiet = performance.now() + 350;
    const [t, p] = trail[0], last = trail.at(-1), dt = last[0] - t;
    // Holding still before letting go means no throw.
    const v = cancelled || dt < 8 || e.timeStamp - last[0] > 80 ? 0 : (last[1] - p) / dt * 1000;
    end(last[1] - origin, v, !!cancelled);
  };
  el.addEventListener("pointerup", e => finish(e)); el.addEventListener("pointercancel", e => finish(e, true));
  // A drag that ends on a button or checkbox is not a tap.
  el.addEventListener("click", e => { if (performance.now() < quiet && e.detail !== 0) { e.preventDefault(); e.stopPropagation(); } }, true);
}
// A light tap where the hardware supports it. Never the only feedback.
export const tap = () => { try { navigator.vibrate?.(8); } catch { /* not available */ } };
