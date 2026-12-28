'use strict';

const year = document.querySelector('#year');
year.textContent = new Date().getFullYear();

const progress = document.querySelector('.scroll-progress span');
const glow = document.querySelector('.cursor-glow');

const root = document.documentElement;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const isStill = () => reducedMotion.matches || root.classList.contains('motion-off');

// localStorage can be blocked by the browser; the page must work without it
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* not saved */ } },
};
if (store.get('portfolio-motion') === 'off') root.classList.add('motion-off');

// runs the handler at most once per frame
function onScroll(handler) {
  let waiting = false;
  window.addEventListener('scroll', () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => { waiting = false; handler(); });
  }, { passive: true });
}

const navLinks = document.querySelectorAll('.nav-links a');
const sections = [...navLinks]
  .map((link) => document.querySelector(link.getAttribute('href')))
  .filter(Boolean);

// sizes are read when the page changes, not on every scroll
let scrollable = 0;
let sectionTops = [];
new ResizeObserver(() => {
  scrollable = root.scrollHeight - window.innerHeight;
  sectionTops = sections.map((section) => section.offsetTop - 120);
}).observe(document.body);

onScroll(() => {
  progress.style.setProperty('--progress', scrollable > 0 ? window.scrollY / scrollable : 0);
});

window.addEventListener('pointermove', (event) => {
  glow.style.setProperty('--x', event.clientX + 'px');
  glow.style.setProperty('--y', event.clientY + 'px');
}, { passive: true });

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    // the first report hides what is below the screen, a later one shows it
    const below = !entry.isIntersecting && entry.boundingClientRect.top > 0;
    entry.target.classList.toggle('reveal-wait', below);
    if (!below) observer.unobserve(entry.target);
  });
}, { threshold: [0, 0.14] });

document.querySelectorAll('.reveal').forEach((item) => observer.observe(item));

const typingLine = document.querySelector('#typing-line');
const typingText = '→ shipping clean, responsive experiences';
let typingIndex = 0;

const typed = document.createElement('span');
typed.className = 'green';
typingLine.append(typed);
let typingTimer = 0;
let typingSeen = false;

function typeTerminal() {
  clearTimeout(typingTimer);
  if (isStill()) {
    typed.textContent = typingText;
    return;
  }
  if (!typingSeen) return;
  typed.textContent = typingText.slice(0, typingIndex);
  typingIndex = typingIndex < typingText.length ? typingIndex + 1 : 0;
  typingTimer = setTimeout(typeTerminal, typingIndex === 0 ? 1200 : 52);
}
typeTerminal();
reducedMotion.addEventListener('change', typeTerminal);

// endless animations stand still while their block is off the screen
const stage = new IntersectionObserver((entries) => {
  entries.forEach(({ target, isIntersecting }) => {
    target.classList.toggle('is-away', !isIntersecting);
    if (target.matches('.hero-visual')) {
      typingSeen = isIntersecting;
      typeTerminal();
    }
  });
}, { rootMargin: '80px' });
document.querySelectorAll('.site-header, .hero-content, .hero-visual, .marquee-wrap').forEach((block) => stage.observe(block));

const magneticItems = document.querySelectorAll('.magnetic');
magneticItems.forEach((item) => {
  item.addEventListener('mousemove', (event) => {
    const rect = item.getBoundingClientRect();
    if (isStill()) return;
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    item.style.transform = `translate(${x * 0.08}px, ${y * 0.12}px)`;
  });

  item.addEventListener('mouseleave', () => {
    item.style.transform = '';
  });
});

let currentSection = '';

onScroll(() => {
  const index = sectionTops.findLastIndex((top) => window.scrollY >= top);
  const now = sections[index]?.id ?? '';
  if (now === currentSection) return;
  currentSection = now;
  navLinks.forEach((link) => {
    link.classList.toggle('active', link.getAttribute('href') === '#' + currentSection);
  });
});

// a click on a language is remembered and opens the same section in that language
document.querySelectorAll('.lang-btn').forEach((link) => {
  link.addEventListener('click', () => {
    store.set('portfolio-lang', link.dataset.lang);
    link.hash = currentSection;
  });
});

  /* portfolio-refresh-v2: navigation, search and subtle effects */
(() => {
  const finePointer = matchMedia('(hover:hover) and (pointer:fine)');
  const header = document.querySelector('.site-header');
  const details = document.querySelector('.quick-menu');
  const menus = [details, document.querySelector('.lang-menu')];
  const mobileLinks = [...document.querySelectorAll('.quick-menu-panel a')];
  const links = [...document.querySelectorAll('.nav-links a')];
  const commandButton = document.querySelector('.command-open');
  const copy = {
    en: {empty:'No matching sections',top:'Back to top'},
    ru: {empty:'Разделы не найдены',top:'Наверх'},
    it: {empty:'Nessuna sezione trovata',top:'Torna su'},
    de: {empty:'Keine passenden Abschnitte',top:'Nach oben'}
  };
  const local = copy[document.documentElement.lang] || copy.en;
  const dialog = document.querySelector('.command-dialog');
  const input = dialog.querySelector('.command-query');
  const results = dialog.querySelector('.command-results');
  dialog.querySelector('.command-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  const topButton = document.createElement('button');
  topButton.className = 'back-top';
  topButton.type = 'button';
  topButton.textContent = '↑';
  topButton.setAttribute('aria-label',local.top);
  topButton.title = local.top;
  document.body.append(topButton);

  function render() {
    const query = input.value.trim().toLocaleLowerCase();
    const found = links.filter(link => link.textContent.toLocaleLowerCase().includes(query));
    results.replaceChildren();
    if (!found.length) {
      const empty = document.createElement('p');
      empty.className = 'command-empty';
      empty.textContent = local.empty;
      results.append(empty);
    }
    found.forEach(link => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'command-result';
      const title = document.createElement('span');
      title.textContent = link.textContent.trim();
      const arrow = document.createElement('span');
      arrow.textContent = '↗'; arrow.setAttribute('aria-hidden','true');
      row.append(title,arrow);
      row.addEventListener('click', () => {
        const anchor = link.getAttribute('href');
        dialog.close();
        if (anchor) {
          history.pushState(null,'',anchor);
          document.querySelector(anchor)?.scrollIntoView({
            behavior: isStill() ? 'auto':'smooth'
          });
        }
      });
      results.append(row);
    });
  }

  function updateMotionLabel() {
    const label = root.classList.contains('motion-off') ? motionButton.dataset.play : motionButton.dataset.pause;
    motionButton.querySelector('.motion-label').textContent = label;
  }
  const motionButton = document.querySelector('.motion-toggle');
  motionButton.addEventListener('click',()=>{
    const off = root.classList.toggle('motion-off');
    store.set('portfolio-motion',off ? 'off' : 'on');
    typeTerminal();
    updateMotionLabel();
    document.dispatchEvent(new Event('motionchange'));
    motionButton.scrollIntoView({block:'nearest'});
  });
  function openPalette() {
    if (dialog.open || typeof dialog.showModal !== 'function') return;
    menus.forEach(menu => { menu.open = false; });
    input.value = '';
    render(); dialog.showModal(); input.focus();
  }
  commandButton.addEventListener('click',openPalette);
  input.addEventListener('input',render);
  input.addEventListener('keydown',e => {
    if (e.key==='ArrowDown') {
      const first=results.querySelector('button');
      if(first){e.preventDefault();first.focus();}
    } else if(e.key==='Enter') {
      const first=results.querySelector('button');
      if(first){e.preventDefault();first.click();}
    }
  });
  results.addEventListener('keydown',e => {
    if (e.key!=='ArrowDown'&&e.key!=='ArrowUp') return;
    const buttons=[...results.querySelectorAll('button')];
    const n=buttons.indexOf(document.activeElement);
    const next=e.key==='ArrowDown' ? buttons[(n+1)%buttons.length] :
      buttons[(n-1+buttons.length)%buttons.length];
    if(next){e.preventDefault();next.focus();}
  });
  window.addEventListener('keydown',e => {
    if ((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k') {
      e.preventDefault();
      if(dialog.open)dialog.close();else openPalette();
    } else if(e.key==='Escape') {
      const open=menus.find(menu=>menu.open);
      if(open){open.open=false;open.querySelector('summary').focus();}
    }
  });
  mobileLinks.forEach(link=>link.addEventListener('click',()=>{details.open=false;}));
  document.addEventListener('click',e => {
    menus.forEach(menu=>{if(menu.open&&!menu.contains(e.target))menu.open=false;});
  });
  const sync = () => {
    const active=links.find(link=>link.classList.contains('active'))?.getAttribute('href');
    mobileLinks.forEach(link=>link.classList.toggle('active',link.getAttribute('href')===active));
  };
  let ticking=false;
  window.addEventListener('scroll',()=>{
    if(ticking)return;
    ticking=true;
    requestAnimationFrame(()=>{
      header.classList.toggle('is-scrolled',window.scrollY>35);
      topButton.classList.toggle('is-visible',window.scrollY>620);
      sync();
      ticking=false;
    });
  },{passive:true});
  header.classList.toggle('is-scrolled',window.scrollY>35);
  topButton.classList.toggle('is-visible',window.scrollY>620);
  topButton.addEventListener('click',()=>scrollTo({
    top:0,behavior:isStill()?'auto':'smooth'
  }));
  updateMotionLabel();
  if(finePointer.matches&&!isStill()){
    document.querySelectorAll('.card').forEach(card=>{
      card.addEventListener('pointermove',e=>{
        const rect=card.getBoundingClientRect();
        card.style.setProperty('--spot-x',(e.clientX-rect.left)+'px');
        card.style.setProperty('--spot-y',(e.clientY-rect.top)+'px');
      },{passive:true});
    });
  }
})();

// the saved copy for reading without a network (UC-DK-06); sw.js lies next to the English page
if ('serviceWorker' in navigator) {
  const address = new URL('../../sw.js', document.querySelector('script[src*="/site.js"]').src).href;
  const policy = window.trustedTypes?.createPolicy('service-worker', { createScriptURL: () => address });
  const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register(policy ? policy.createScriptURL('') : address, { updateViaCache: 'none' });
      if (installed) (await navigator.serviceWorker.ready).active.postMessage('save-all');
    } catch { /* blocked by the browser: the site stays an ordinary page */ }
  });
}
