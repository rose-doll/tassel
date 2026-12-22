const STIFFNESS = 120;
const DRAG = 7;
const PUSH = 3.2;
const LIMIT_DEGREES = 26;
const LONGEST_STEP = 0.032;

export function createTasselSwing(playhead, position) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let angle = 0;
  let spin = 0;
  let last = position();
  let frame = 0;
  let then = 0;

  function step(now) {
    const seconds = Math.min(LONGEST_STEP, Math.max(0.001, (now - then) / 1000));
    then = now;
    const moved = position() - last;
    last += moved;
    spin += (-STIFFNESS * angle - DRAG * spin) * seconds + moved * PUSH;
    angle += spin * seconds;
    if (Math.abs(angle) > LIMIT_DEGREES) {
      angle = Math.sign(angle) * LIMIT_DEGREES;
      spin = 0;
    }
    const resting = Math.abs(angle) < 0.1 && Math.abs(spin) < 1 && !moved;
    if (resting) { angle = 0; spin = 0; }
    playhead.style.setProperty('--swing', `${angle.toFixed(2)}deg`);
    frame = resting ? 0 : requestAnimationFrame(step);
  }

  return {
    nudge() {
      if (calm.matches) { last = position(); return; }
      if (frame) return;
      then = performance.now();
      frame = requestAnimationFrame(step);
    },
    destroy: () => cancelAnimationFrame(frame),
  };
}
