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

// Pointer effects share a frame budget; never queue reads for touch, hidden or still/light pages.
const pointerOn = () => mouse.matches && !isStill() && !isLight() && !document.hidden;
const clearPointer = [];
for (const group of document.querySelectorAll('.bento, .grid-3, .process-grid, .education-grid, .creative-grid')) {
  group.classList.add('spot-group');
  const cards = [...group.children];
  let last = null;
  let frame = 0;
  const reset = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = null;
    group.classList.remove('is-lit');
  };
  const light = () => {
    frame = 0;
    if (!last || !pointerOn()) { reset(); return; }
    const { clientX, clientY } = last;
    last = null;
    const boxes = cards.map((card) => card.getBoundingClientRect());
    cards.forEach((card, i) => {
      card.style.setProperty('--spot-x', `${clientX - boxes[i].left}px`);
      card.style.setProperty('--spot-y', `${clientY - boxes[i].top}px`);
    });
    group.classList.add('is-lit');
  };
  group.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || !pointerOn()) return;
    last = { clientX: event.clientX, clientY: event.clientY };
    if (!frame) frame = requestAnimationFrame(light);
  }, { passive: true });
  group.addEventListener('pointerleave', reset);
  clearPointer.push(reset);
}

for (const button of document.querySelectorAll('.magnetic, .contact-link')) {
  let last = null;
  let frame = 0;
  const reset = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = null;
    button.style.translate = '';
  };
  const lean = () => {
    frame = 0;
    if (!last || !pointerOn()) { reset(); return; }
    const box = button.getBoundingClientRect();
    if (!box.width || !box.height) { reset(); return; }
    const x = (last.clientX - box.left - box.width / 2) / box.width;
    const y = (last.clientY - box.top - box.height / 2) / box.height;
    last = null;
    button.style.translate = `${(x * 12).toFixed(1)}px ${(y * 8).toFixed(1)}px`;
  };
  button.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || !pointerOn()) return;
    last = { clientX: event.clientX, clientY: event.clientY };
    if (!frame) frame = requestAnimationFrame(lean);
  }, { passive: true });
  button.addEventListener('pointerleave', reset);
  clearPointer.push(reset);
}
const stopPointer = () => { if (!pointerOn()) clearPointer.forEach((reset) => reset()); };
for (const list of [reduced, mouse]) list.addEventListener('change', stopPointer);
for (const type of ['motionchange', 'visibilitychange']) document.addEventListener(type, stopPointer);
window.addEventListener('pagehide', () => clearPointer.forEach((reset) => reset()));

// the font of the terminal is loaded on the way to it
new IntersectionObserver(([entry], observer) => {
  if (!entry.isIntersecting) return;
  entry.target.classList.add('is-near');
  observer.disconnect();
}, { rootMargin: '600px 0px' }).observe(document.querySelector('.console'));

// The wheel moves smoothly; keyboard, touch and native scrolling do not need a permanent ticker.
let lenis = null;
let loading = false;
let frame = 0;
let idle = 0;
let away = false;
const wheelOn = () => mouse.matches && !isStill() && !isLight() && !document.hidden && !away;
const idleRequest = window.requestIdleCallback ? (act) => requestIdleCallback(act, { timeout: 600 }) : (act) => setTimeout(act, 0);
const idleCancel = window.cancelIdleCallback ? (id) => cancelIdleCallback(id) : (id) => clearTimeout(id);
const run = (time) => {
  frame = 0;
  if (!lenis || !wheelOn()) return;
  lenis.raf(time);
  if (lenis.isScrolling === 'smooth') frame = requestAnimationFrame(run);
};
const wake = () => {
  if (frame || !wheelOn() || lenis?.isScrolling !== 'smooth') return;
  lenis.time = performance.now();
  frame = requestAnimationFrame(run);
};
const ownScroll = (node) => node.matches?.('.console-log, dialog') && (node.tagName === 'DIALOG' || node.scrollHeight > node.clientHeight);
function stopWheel() {
  idleCancel(idle);
  cancelAnimationFrame(frame);
  idle = frame = 0;
  window.removeEventListener('wheel', wake);
  if (lenis?.isScrolling === 'smooth') lenis.scrollTo(window.scrollY, { immediate: true, force: true });
  lenis?.destroy();
  lenis = null;
}
async function startWheel() {
  idle = 0;
  if (!wheelOn() || loading || lenis) return;
  loading = true;
  try {
    const { default: Lenis } = await import('../vendor/lenis-1.3.32/lenis.js');
    if (!wheelOn() || lenis) return;
    lenis = new Lenis({ lerp: 0.14, prevent: ownScroll });
    // after the listener of Lenis, which marks the start of a movement
    window.addEventListener('wheel', wake, { passive: true });
  } catch { /* native scroll remains available */ }
  finally { loading = false; }
}
function smooth() {
  if (!wheelOn()) { stopWheel(); return; }
  if (!lenis && !loading && !idle) idle = idleRequest(startWheel);
}
// a jump wins over a wheel that is still turning
document.addEventListener('pagejump', () => {
  if (lenis?.isScrolling === 'smooth') lenis.scrollTo(window.scrollY, { immediate: true, force: true });
});
for (const list of [reduced, mouse]) list.addEventListener('change', smooth);
for (const type of ['motionchange', 'visibilitychange']) document.addEventListener(type, smooth);
window.addEventListener('pagehide', () => { away = true; stopWheel(); });
window.addEventListener('pageshow', () => { away = false; smooth(); });
if (document.readyState === 'complete') smooth();
else window.addEventListener('load', smooth, { once: true });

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
