// UC-DK-08: headings by words, light on the cards, leaning buttons, smooth wheel
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mouse = matchMedia('(hover: hover) and (pointer: fine)');
const isStill = () => reduced.matches || root.classList.contains('motion-off');
const isLight = () => root.classList.contains('is-light');

// the spaces stay ordinary text, so the heading reads and copies as before
for (const heading of isLight() ? [] : document.querySelectorAll('.section-head h2, .cta h2')) {
  const parts = heading.textContent.trim().split(/\s+/).flatMap((word) => {
    const span = document.createElement('span');
    span.className = 'word';
    span.textContent = word;
    return [' ', span];
  });
  heading.replaceChildren(...parts.slice(1));
}

// one reading of sizes and one change of styles per frame
for (const group of document.querySelectorAll('.bento, .grid-3, .process-grid, .education-grid, .creative-grid')) {
  group.classList.add('spot-group');
  const cards = [...group.children];
  let last = null;
  const light = () => {
    const { clientX, clientY } = last;
    last = null;
    const boxes = cards.map((card) => card.getBoundingClientRect());
    cards.forEach((card, i) => {
      card.style.setProperty('--spot-x', `${clientX - boxes[i].left}px`);
      card.style.setProperty('--spot-y', `${clientY - boxes[i].top}px`);
    });
  };
  group.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || isStill()) return;
    if (!last) requestAnimationFrame(light);
    last = event;
    group.classList.add('is-lit');
  }, { passive: true });
  group.addEventListener('pointerleave', () => group.classList.remove('is-lit'));
}

for (const button of document.querySelectorAll('.magnetic, .contact-link')) {
  button.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || isStill()) return;
    const box = button.getBoundingClientRect();
    const x = (event.clientX - box.left - box.width / 2) / box.width;
    const y = (event.clientY - box.top - box.height / 2) / box.height;
    button.style.translate = `${(x * 12).toFixed(1)}px ${(y * 8).toFixed(1)}px`;
  }, { passive: true });
  button.addEventListener('pointerleave', () => { button.style.translate = ''; });
}

// the font of the terminal is loaded on the way to it
new IntersectionObserver(([entry], observer) => {
  if (!entry.isIntersecting) return;
  entry.target.classList.add('is-near');
  observer.disconnect();
}, { rootMargin: '600px 0px' }).observe(document.querySelector('.console'));

// the wheel moves the page smoothly; everything else scrolls as the browser does
let lenis = null;
let loading = false;
let frame = 0;
const run = (time) => {
  lenis.raf(time);
  frame = lenis.isScrolling === 'smooth' ? requestAnimationFrame(run) : 0;
};
const wake = () => {
  if (frame || lenis?.isScrolling !== 'smooth') return;
  lenis.time = performance.now();
  frame = requestAnimationFrame(run);
};
const ownScroll = (node) => node.matches?.('.console-log, dialog') && (node.tagName === 'DIALOG' || node.scrollHeight > node.clientHeight);
async function smooth() {
  if (!mouse.matches || isStill() || isLight()) {
    cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener('wheel', wake);
    lenis?.destroy();
    lenis = null;
    return;
  }
  if (lenis || loading) return;
  loading = true;
  const { default: Lenis } = await import('../vendor/lenis-1.3.32/lenis.js');
  loading = false;
  if (!mouse.matches || isStill() || isLight()) return;
  lenis = new Lenis({ lerp: 0.14, prevent: ownScroll });
  // after the listener of Lenis, which marks the start of a movement
  window.addEventListener('wheel', wake, { passive: true });
}
// a jump wins over a wheel that is still turning
document.addEventListener('pagejump', () => {
  if (lenis?.isScrolling === 'smooth') lenis.scrollTo(window.scrollY, { immediate: true, force: true });
});
for (const list of [reduced, mouse]) list.addEventListener('change', smooth);
document.addEventListener('motionchange', smooth);
if (document.readyState === 'complete') smooth();
else window.addEventListener('load', smooth);

// UC-DK-11: more effects, downloaded only by a strong computer; 'on' and 'off' in the storage of the tab skip the measurement
const wide = matchMedia('(min-width: 1000px)');
const plain = matchMedia('(prefers-contrast: more), (prefers-reduced-transparency: reduce), (forced-colors: active)');
const choice = () => { try { return sessionStorage.getItem('portfolio-strong'); } catch { return null; } };
const canShow = () => mouse.matches && wide.matches && !plain.matches && !isStill() && !isLight();
function hasCard() {
  try {
    const gl = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true });
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch { return false; }
}
const qualify = () => new Promise((resolve) => {
  const times = [];
  let last = 0;
  let request = 0;
  const finish = (good) => { cancelAnimationFrame(request); clearTimeout(timeout); resolve(good); };
  // Slow or hidden tabs must never keep measuring indefinitely.
  const timeout = setTimeout(() => finish(false), 3500);
  const next = (now) => {
    if (!canShow() || document.hidden) { finish(false); return; }
    if (last && now > last) times.push(now - last);
    last = now;
    if (times.some((gap) => gap > 125) || times.filter((gap) => gap > 25).length > 4) { finish(false); return; }
    if (times.length >= 49) {
      finish(times.slice().sort((a, b) => a - b)[24] <= 21);
      return;
    }
    request = requestAnimationFrame(next);
  };
  request = requestAnimationFrame(next);
});
let asked = false;
async function strong() {
  if (asked || choice() === 'off' || !canShow() || document.hidden) return;
  asked = true;
  if (choice() !== 'on') {
    if (navigator.connection?.saveData || navigator.hardwareConcurrency < 8 || (navigator.deviceMemory ?? 8) < 8 || !hasCard()) return;
    // Qualification checks both median and tails before downloading additional effects.
    await new Promise((resolve) => { setTimeout(resolve, 1200); });
    if (!canShow() || document.hidden || !await qualify()) return;
  }
  if (!canShow() || document.hidden) { asked = false; return; }
  try {
    const { start } = await import('../strong/strong.js');
    if (!canShow() || document.hidden) { asked = false; return; }
    start(canShow, [reduced, mouse, wide, plain]);
  } catch { /* the ordinary effects remain */ }
}
document.addEventListener('motionchange', strong);
document.addEventListener('visibilitychange', strong);
if (document.readyState === 'complete') strong();
else window.addEventListener('load', strong);
