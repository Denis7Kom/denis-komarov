// UC-DK-05, steps 1–3: screens in the project grid, texts of compact tiles, project stories
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const wide = matchMedia('(min-width: 1000px)');
const isStill = () => reduced.matches || root.classList.contains('motion-off');
const words = {
  en: { screen: 'Next screen, now', larger: 'Enlarge', back: 'Previous screen', next: 'Next screen', close: 'Close' },
  ru: { screen: 'Следующий экран, сейчас', larger: 'Увеличить', back: 'Предыдущий экран', next: 'Следующий экран', close: 'Закрыть' },
  it: { screen: 'Schermata successiva, ora', larger: 'Ingrandisci', back: 'Schermata precedente', next: 'Schermata successiva', close: 'Chiudi' },
  de: { screen: 'Nächste Ansicht, jetzt', larger: 'Vergrößern', back: 'Vorherige Ansicht', next: 'Nächste Ansicht', close: 'Schließen' },
};
const say = words[root.lang] ?? words.en;
const makeButton = (className, text, label) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = text;
  if (label) button.setAttribute('aria-label', label);
  return button;
};

for (const tile of document.querySelectorAll('.tile-big')) {
  const row = tile.querySelector('.shots');
  const count = row.children.length;
  if (count < 2) continue;
  const dots = makeButton('shot-dots', '');
  for (let i = 0; i < count; i++) dots.append(document.createElement('i'));
  tile.append(dots);
  const mark = () => {
    const now = Math.round(row.scrollLeft / row.clientWidth);
    [...dots.children].forEach((dot, i) => dot.classList.toggle('is-on', i === now));
    dots.setAttribute('aria-label', `${tile.dataset.name}. ${say.screen} ${now + 1} / ${count}`);
  };
  row.addEventListener('scroll', mark, { passive: true });
  mark();

  let shown = 0;
  // after a press the mouse no longer changes the screen, until it leaves the tile
  let chosen = false;
  const show = (index) => {
    if (index === shown) return;
    shown = index;
    row.scrollTo({ left: index * row.clientWidth, behavior: isStill() ? 'auto' : 'smooth' });
  };
  tile.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || chosen || dots.contains(event.target)) return;
    const box = tile.getBoundingClientRect();
    show(Math.min(count - 1, Math.max(0, Math.floor((event.clientX - box.left) / box.width * count))));
  }, { passive: true });
  tile.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse' && !chosen) show(0);
    chosen = false;
  });
  dots.addEventListener('click', () => {
    chosen = true;
    shown = Math.round(row.scrollLeft / row.clientWidth);
    show((shown + 1) % count);
  });
}

// an open tile lies over the tiles below: it keeps its place in the grid, so nothing around it moves
function settle(details) {
  const tile = details.closest('.tile');
  tile.style.minHeight = tile.style.marginBottom = '';
  if (details.open) {
    details.open = false;
    const closed = parseFloat(getComputedStyle(tile).height);
    details.open = true;
    tile.style.minHeight = `${closed}px`;
    tile.style.marginBottom = `${closed - parseFloat(getComputedStyle(tile).height)}px`;
  }
  watcher.takeRecords();
}
const watcher = new MutationObserver((changes) => new Set(changes.map((change) => change.target)).forEach(settle));
const openTiles = () => document.querySelectorAll('.tile-more[open]');
let pageWidth = innerWidth;
window.addEventListener('resize', () => {
  if (innerWidth === pageWidth) return;
  pageWidth = innerWidth;
  openTiles().forEach(settle);
});
// it must not cover what the visitor turns to next
const leave = (event) => openTiles().forEach((details) => { if (!details.closest('.tile').contains(event.target)) details.open = false; });
document.addEventListener('focusin', leave);
document.addEventListener('click', leave, true);
document.addEventListener('keydown', (event) => {
  const details = event.key === 'Escape' && event.target.closest?.('.tile-more[open]');
  if (!details) return;
  details.open = false;
  details.querySelector('summary').focus();
});

for (const details of document.querySelectorAll('.tile-more')) {
  const tile = details.closest('.tile');
  watcher.observe(details, { attributeFilter: ['open'] });
  details.querySelector('summary').addEventListener('click', (event) => {
    if (!document.startViewTransition || isStill()) return;
    event.preventDefault();
    tile.style.viewTransitionName = 'open-tile';
    document.startViewTransition(() => { details.open = !details.open; })
      .finished.finally(() => { tile.style.viewTransitionName = ''; });
  });
}

// a change of the language is a plain page load when the visitor stopped the animations
window.addEventListener('pagereveal', (event) => { if (isStill()) event.viewTransition?.skipTransition(); });

const showcase = document.querySelector('.showcase');

// the larger screens of a story; the pictures are the same files, nothing more is downloaded
const viewer = document.createElement('dialog');
viewer.className = 'viewer';
const viewerRow = document.createElement('div');
viewerRow.className = 'viewer-row';
viewerRow.tabIndex = 0;
const place = document.createElement('span');
place.setAttribute('role', 'status');
const backButton = makeButton('', '←', say.back);
const nextButton = makeButton('', '→', say.next);
const closeButton = makeButton('', '✕', say.close);
const viewerBar = document.createElement('div');
viewerBar.className = 'viewer-bar';
viewerBar.append(backButton, place, nextButton, closeButton);
viewer.append(viewerRow, viewerBar);
document.body.append(viewer);
let current = 0;

function turn(index, behavior = isStill() ? 'auto' : 'smooth') {
  const all = viewerRow.children;
  current = (index + all.length) % all.length;
  viewerRow.scrollTo({ left: all[current].offsetLeft, behavior });
  place.textContent = `${current + 1} / ${all.length}`;
}
viewerRow.addEventListener('scrollend', () => {
  const all = [...viewerRow.children];
  const middle = viewerRow.scrollLeft + viewerRow.clientWidth / 2;
  const seen = all.findIndex((picture) => middle < picture.offsetLeft + picture.offsetWidth);
  if (seen >= 0) current = seen;
  place.textContent = `${current + 1} / ${all.length}`;
});
backButton.addEventListener('click', () => turn(current - 1));
nextButton.addEventListener('click', () => turn(current + 1));
closeButton.addEventListener('click', () => viewer.close());
viewer.addEventListener('click', (event) => { if (event.target === viewer) viewer.close(); });
viewer.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  turn(current + (event.key === 'ArrowRight' ? 1 : -1));
});

for (const story of showcase.querySelectorAll('.case')) {
  const pictures = [...story.querySelectorAll('.shots img')];
  if (pictures.length < 2) continue;
  const name = story.querySelector('h3').textContent.trim();
  const larger = makeButton('shot-larger', say.larger, `${say.larger}: ${name}`);
  story.querySelector('.case-media').append(larger);
  larger.addEventListener('click', () => {
    const row = story.querySelector('.shots');
    const read = [...story.querySelectorAll('.beat')].findLastIndex((beat) => beat.classList.contains('is-read'));
    const from = showcase.classList.contains('is-cinema') ? Math.max(0, read) : Math.round(row.scrollLeft / row.clientWidth);
    viewer.setAttribute('aria-label', name);
    viewerRow.replaceChildren(...pictures.map((picture, i) => {
      const copy = new Image(picture.width, picture.height);
      copy.src = picture.src;
      copy.alt = `${name}, ${i + 1} / ${pictures.length}`;
      return copy;
    }));
    viewer.showModal();
    turn(Math.min(from, pictures.length - 1), 'instant');
  });
}
const rows = showcase.querySelectorAll('.shots');
let scene = null;
let loading = false;
let near = false;
let away = false;
let enabled = false;
let suspendedAt = '';
let triggers = [];
const cinemaOn = () => wide.matches && !isStill() && !root.classList.contains('is-light');
const wantsScene = () => cinemaOn() && near && !document.hidden && !away;
const layoutKey = () => {
  const box = showcase.getBoundingClientRect();
  return [innerWidth, innerHeight, Math.round(box.top + scrollY), Math.round(box.height)].join('/');
};

// Keep the cinema layout in place when the showcase leaves the screen. Pause only as a group:
// toggling and refreshing individual stories while scrolling through them would add layout work.
function syncScene() {
  const wanted = wantsScene();
  if (wanted === enabled) return;
  enabled = wanted;
  if (wanted) {
    const refresh = suspendedAt !== layoutKey();
    triggers.forEach((trigger) => { trigger.enable(false, refresh); trigger.update(); });
  } else {
    suspendedAt = layoutKey();
    triggers.forEach((trigger) => trigger.disable(false));
  }
}
function ordinaryStories() {
  scene?.revert();
  scene = null;
  enabled = false;
  suspendedAt = '';
  triggers = [];
  if (showcase.classList.contains('is-cinema')) showcase.classList.remove('is-cinema');
  rows.forEach((row) => { if (row.tabIndex !== 0) row.tabIndex = 0; });
}
async function direct() {
  if (!cinemaOn()) { ordinaryStories(); return; }
  if (scene) { syncScene(); return; }
  if (loading || !wantsScene()) return;
  loading = true;
  try {
    const { gsap, ScrollTrigger } = await import('../vendor/gsap-3.15.1/gsap-scrolltrigger.js');
    if (scene || !wantsScene()) return;
    gsap.registerPlugin(ScrollTrigger);
    showcase.classList.add('is-cinema');
    rows.forEach((row) => { row.scrollLeft = 0; row.tabIndex = -1; });
    scene = gsap.context(() => {
      for (const story of showcase.querySelectorAll('.case')) {
        const screens = [...story.querySelectorAll('.shots img')];
        const beats = [...story.querySelectorAll('.beat')];
        beats.forEach((beat) => triggers.push(ScrollTrigger.create({
          trigger: beat, start: 'top 62%', end: 'bottom 38%', toggleClass: 'is-read',
        })));
        screens.slice(1).forEach((screen, i) => {
          const timeline = gsap.timeline({ scrollTrigger: { trigger: beats[i + 1], start: 'top 62%', end: 'top 36%', scrub: 0.5 } })
            .fromTo(screen, { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.1 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, ease: 'none' })
            .to(screens[i], { scale: 0.94, ease: 'none' }, 0);
          triggers.push(timeline.scrollTrigger);
        });
        const animation = gsap.from(story.querySelectorAll('.case-media .mini-tag'), {
          y: 14, autoAlpha: 0, duration: 0.45, stagger: 0.07, ease: 'power2.out',
          scrollTrigger: { trigger: story, start: 'top 60%' },
        });
        triggers.push(animation.scrollTrigger);
      }
    }, showcase);
    enabled = true;
    syncScene();
  } catch { ordinaryStories(); }
  finally { loading = false; }
}

new IntersectionObserver(([entry]) => { near = entry.isIntersecting; direct(); }, { rootMargin: '900px 0px' }).observe(showcase);
wide.addEventListener('change', direct);
reduced.addEventListener('change', direct);
for (const type of ['motionchange', 'visibilitychange']) document.addEventListener(type, direct);
window.addEventListener('pagehide', () => { away = true; direct(); });
window.addEventListener('pageshow', () => { away = false; direct(); });
