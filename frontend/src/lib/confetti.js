import confetti from 'canvas-confetti';

const COLORS = ['#E8457A', '#F2711C', '#F1B653', '#FFF9EF', '#2E9E6B'];

export function burst(opts = {}) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  confetti({ particleCount: 90, spread: 75, origin: { y: 0.65 }, colors: COLORS, disableForReducedMotion: true, ...opts });
}

export function celebrate(durationMs = 2500) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const end = Date.now() + durationMs;
  (function frame() {
    confetti({ particleCount: 4, angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors: COLORS });
    confetti({ particleCount: 4, angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors: COLORS });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}
