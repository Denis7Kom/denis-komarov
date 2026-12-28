// UC-DK-05, steps 1–3: screens in the project grid, texts of compact tiles, project stories
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const wide = matchMedia('(min-width: 1000px)');
const isStill = () => reduced.matches || root.classList.contains('motion-off');

for (const tile of document.querySelectorAll('.tile-big')) {
  const row = tile.querySelector('.shots');
  const count = row.children.length;
  if (count < 2) continue;
  const dots = document.createElement('span');
  dots.className = 'shot-dots';
  dots.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < count; i++) dots.append(document.createElement('i'));
  tile.append(dots);
  const mark = () => {
    const now = Math.round(row.scrollLeft / row.clientWidth);
    [...dots.children].forEach((dot, i) => dot.classList.toggle('is-on', i === now));
  };
  row.addEventListener('scroll', mark, { passive: true });
  mark();

  let shown = 0;
  const show = (index) => {
    if (index === shown) return;
    shown = index;
    row.scrollTo({ left: index * row.clientWidth, behavior: isStill() ? 'auto' : 'smooth' });
  };
  tile.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    const box = tile.getBoundingClientRect();
    show(Math.min(count - 1, Math.max(0, Math.floor((event.clientX - box.left) / box.width * count))));
  }, { passive: true });
  tile.addEventListener('pointerleave', (event) => { if (event.pointerType === 'mouse') show(0); });
}

for (const details of document.querySelectorAll('.tile-more')) {
  const tile = details.closest('.tile');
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
const rows = showcase.querySelectorAll('.shots');
let scene = null;
let near = false;

async function direct() {
  const wanted = near && wide.matches && !isStill();
  if (!wanted) {
    scene?.revert();
    scene = null;
    showcase.classList.remove('is-cinema');
    rows.forEach((row) => { row.tabIndex = 0; });
    return;
  }
  if (scene) return;
  const { gsap, ScrollTrigger } = await import('../vendor/gsap-3.15.1/gsap-scrolltrigger.js');
  if (scene || !wide.matches || isStill()) return;
  gsap.registerPlugin(ScrollTrigger);
  showcase.classList.add('is-cinema');
  rows.forEach((row) => { row.scrollLeft = 0; row.tabIndex = -1; });
  scene = gsap.context(() => {
    for (const story of showcase.querySelectorAll('.case')) {
      const screens = [...story.querySelectorAll('.shots img')];
      const beats = [...story.querySelectorAll('.beat')];
      beats.forEach((beat) => ScrollTrigger.create({
        trigger: beat, start: 'top 62%', end: 'bottom 38%', toggleClass: 'is-read',
      }));
      screens.slice(1).forEach((screen, i) => {
        gsap.timeline({ scrollTrigger: { trigger: beats[i + 1], start: 'top 62%', end: 'top 36%', scrub: 0.5 } })
          .fromTo(screen, { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.1 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, ease: 'none' })
          .to(screens[i], { scale: 0.94, ease: 'none' }, 0);
      });
      gsap.from(story.querySelectorAll('.case-media .mini-tag'), {
        y: 14, autoAlpha: 0, duration: 0.45, stagger: 0.07, ease: 'power2.out',
        scrollTrigger: { trigger: story, start: 'top 60%' },
      });
    }
  }, showcase);
}

new IntersectionObserver(([entry], observer) => {
  if (!entry.isIntersecting) return;
  near = true;
  observer.disconnect();
  direct();
}, { rootMargin: '900px 0px' }).observe(showcase);
wide.addEventListener('change', direct);
reduced.addEventListener('change', direct);
document.addEventListener('motionchange', direct);
