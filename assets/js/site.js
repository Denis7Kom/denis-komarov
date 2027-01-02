'use strict';

const year = document.querySelector('#year');
year.textContent = new Date().getFullYear();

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

// the light version of the page for a slow device (UC-DK-09); 'off' in the storage of the tab forbids it
const tab = {
  get() { try { return sessionStorage.getItem('portfolio-light'); } catch { return null; } },
  set() { try { sessionStorage.setItem('portfolio-light', 'on'); } catch { /* measured again on the next page */ } },
};
function goLight() {
  root.classList.add('is-light');
  document.dispatchEvent(new Event('motionchange'));
}
if (tab.get() === 'on' || (!tab.get() && (navigator.connection?.saveData || navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2))) goLight();
else if (!tab.get()) {
  const frames = [];
  let last = 0;
  let moved = 0;
  const measure = (now) => {
    if (last) frames.push(now - last);
    last = now;
    if (frames.length >= 60) {
      window.removeEventListener('scroll', begin);
      if (frames.sort((a, b) => a - b)[30] > 30) { tab.set(); goLight(); }
    } else if (now - moved < 150) requestAnimationFrame(measure);
    else last = 0;
  };
  const begin = () => {
    moved = performance.now();
    if (!last) { last = moved; requestAnimationFrame(measure); }
  };
  window.addEventListener('scroll', begin, { passive: true });
}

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

// newer browsers move the line by themselves (access.css), without a script on every frame
if (!CSS.supports('animation-timeline: scroll()')) {
  const progress = document.querySelector('.scroll-progress span');
  onScroll(() => {
    progress.style.setProperty('--progress', scrollable > 0 ? window.scrollY / scrollable : 0);
  });
}

// a ride over many screens shows places where nothing has appeared yet, so a far place opens at once
function prepareJump(target) {
  document.dispatchEvent(new Event('pagejump'));
  const distance = target ? Math.abs(target.getBoundingClientRect().top) : window.scrollY;
  if (distance >= window.innerHeight * 1.5) jump();
}
function jump() {
  document.dispatchEvent(new Event('pagejump'));
  root.classList.add('is-jumping');
  setTimeout(() => root.classList.remove('is-jumping'), 400);
}
// «Back» returns to a far place too
window.addEventListener('popstate', jump);
function goTo(target) {
  prepareJump(target);
  location.hash = target.id;
}
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]');
  const target = link && document.getElementById(link.getAttribute('href').slice(1));
  if (target) prepareJump(target);
});

const glowMouse = matchMedia('(hover: hover) and (pointer: fine)');
const glowPlain = matchMedia('(prefers-contrast: more), (prefers-reduced-transparency: reduce), (forced-colors: active)');
const glowOn = () => glowMouse.matches && !glowPlain.matches && !isStill() && !root.classList.contains('is-light') && !document.hidden;
let glowFrame = 0;
let glowPoint = null;
const stopGlow = () => { cancelAnimationFrame(glowFrame); glowFrame = 0; glowPoint = null; };
window.addEventListener('pointermove', (event) => {
  if (!glowOn() || event.pointerType !== 'mouse') return;
  glowPoint = { x: event.clientX, y: event.clientY };
  if (glowFrame) return;
  glowFrame = requestAnimationFrame(() => {
    glowFrame = 0;
    if (!glowPoint || !glowOn()) { stopGlow(); return; }
    glow.style.setProperty('--x', glowPoint.x + 'px');
    glow.style.setProperty('--y', glowPoint.y + 'px');
    glowPoint = null;
  });
}, { passive: true });
for (const list of [glowMouse, glowPlain, reducedMotion]) list.addEventListener('change', stopGlow);
for (const type of ['motionchange', 'visibilitychange']) document.addEventListener(type, stopGlow);
window.addEventListener('pagehide', stopGlow);

const blocks = [...document.querySelectorAll('.reveal')];
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    // the first report hides what is below the screen, a later one shows it
    const below = !entry.isIntersecting && entry.boundingClientRect.top > 0;
    entry.target.classList.toggle('reveal-wait', below);
    if (below) return;
    observer.unobserve(entry.target);
    // a fast scroll passes blocks without a report; what is above must not wait for the way back
    for (const block of blocks.slice(0, blocks.indexOf(entry.target))) block.classList.remove('reveal-wait');
  });
}, { threshold: [0, 0.14] });

blocks.forEach((item) => observer.observe(item));

const typingLine = document.querySelector('#typing-line');
const typingText = `→ ${document.querySelector('#process h2').textContent.trim()}`;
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
  if (!typingSeen || document.hidden) return;
  typed.textContent = typingText.slice(0, typingIndex);
  // on a touch screen the line is typed once
  if (typingIndex >= typingText.length && (matchMedia('(pointer: coarse)').matches || root.classList.contains('is-light'))) return;
  typingIndex = typingIndex < typingText.length ? typingIndex + 1 : 0;
  typingTimer = setTimeout(typeTerminal, typingIndex === 0 ? 1200 : 52);
}
typeTerminal();
reducedMotion.addEventListener('change', typeTerminal);
document.addEventListener('visibilitychange', typeTerminal);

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

let currentSection = '';

onScroll(() => {
  const index = sectionTops.findLastIndex((top) => window.scrollY >= top);
  const now = sections[index]?.id ?? '';
  if (now === currentSection) return;
  currentSection = now;
  document.querySelectorAll('.nav-links a, .quick-menu-panel a').forEach((link) => {
    const active = link.getAttribute('href') === '#' + currentSection;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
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
  const header = document.querySelector('.site-header');
  const details = document.querySelector('.quick-menu');
  const menus = [details, document.querySelector('.lang-menu')];
  const mobileLinks = [...document.querySelectorAll('.quick-menu-panel a')];
  const links = [...document.querySelectorAll('.nav-links a')];
  const commandButton = document.querySelector('.command-open');
  const copy = {
    en: {empty:'Nothing found. Try the name of a project or a technology.',found:'Results:',top:'Back to top',section:'Section',project:'Project',story:'Case study',tech:'Technology',
      areas:{frontend:'frontend interface',backend:'backend server database',security:'security',graphics:'graphics 3D',testing:'testing tests'}},
    ru: {empty:'Ничего не найдено. Попробуй название проекта или технологии.',found:'Найдено:',top:'Наверх',section:'Раздел',project:'Проект',story:'Кейс',tech:'Технология',
      areas:{frontend:'фронтенд интерфейс',backend:'бэкенд сервер база данных',security:'безопасность',graphics:'графика 3D',testing:'тестирование тесты'}},
    it: {empty:'Nessun risultato. Prova il nome di un progetto o di una tecnologia.',found:'Risultati:',top:'Torna su',section:'Sezione',project:'Progetto',story:'Caso di studio',tech:'Tecnologia',
      areas:{frontend:'frontend interfaccia',backend:'backend server database',security:'sicurezza',graphics:'grafica 3D',testing:'test verifiche'}},
    de: {empty:'Nichts gefunden. Versuche den Namen eines Projekts oder einer Technologie.',found:'Treffer:',top:'Nach oben',section:'Abschnitt',project:'Projekt',story:'Fallstudie',tech:'Technologie',
      areas:{frontend:'Frontend Oberfläche',backend:'Backend Server Datenbank',security:'Sicherheit',graphics:'Grafik 3D',testing:'Tests Prüfung'}}
  };
  const local = copy[document.documentElement.lang] || copy.en;
  const dialog = document.querySelector('.command-dialog');
  const input = dialog.querySelector('.command-query');
  const results = dialog.querySelector('.command-results');
  const count = dialog.querySelector('.command-count');
  dialog.querySelector('.command-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  const topButton = document.createElement('button');
  topButton.className = 'back-top';
  topButton.type = 'button';
  topButton.textContent = '↑';
  topButton.setAttribute('aria-label',local.top);
  topButton.title = local.top;
  // the header stays at the top of the page, so far from it the search has a button here
  const farSearch = commandButton.cloneNode(true);
  farSearch.className = 'back-top far-search';
  document.body.append(farSearch, topButton);

  const text = node => node.textContent.trim().replace(/\s+/g,' ');
  const techs = [...document.querySelectorAll('.stack-group li')].map(item => ({
    name:text(item), used:item.dataset.in.split(' ').filter(Boolean)
  }));
  const tiles = [...document.querySelectorAll('.tile')];
  const places = [
    ...[...document.querySelectorAll('main section[id]')].map(section => {
      const link = links.find(item => item.hash === '#'+section.id);
      const kicker = text(section.querySelector('.section-kicker'));
      return {title:link ? text(link) : kicker, kind:local.section, target:section,
        words:`${kicker} ${text(section.querySelector('h2'))} ${section.id}`};
    }),
    ...tiles.map(tile => {
      const id = tile.dataset.project;
      const story = document.getElementById('case-'+id);
      const areas = (tile.dataset.areas || '').split(' ').filter(Boolean);
      return {title:text(tile.querySelector('h3,strong')), kind:story ? local.story : local.project, target:story || tile,
        words:[...(story || tile).querySelectorAll('.mini-tag')].map(text)
          .concat(techs.filter(tech => tech.used.includes(id)).map(tech => tech.name), areas, areas.map(area => local.areas[area])).join(' ')};
    }),
    ...techs.map(tech => ({title:tech.name, kind:local.tech, target:document.querySelector('#stack'), tech:tech.name,
      words:tech.used.map(id => tiles.find(tile => tile.dataset.project === id).dataset.name).join(' ')}))
  ];
  const lower = value => value.toLocaleLowerCase();
  // names that start with the query come first, then other names, then descriptions
  function rank(place, query) {
    const title = lower(place.title);
    if (title.startsWith(query)) return 0;
    if (title.includes(query)) return 1;
    return lower(`${place.kind} ${place.words}`).includes(query) ? 2 : 3;
  }
  function open(place) {
    dialog.close();
    goTo(place.target);
    const more = place.target.querySelector(':scope > .tile-more');
    if (more) more.open = true;
    if (place.tech) document.dispatchEvent(new CustomEvent('techpick',{detail:place.tech}));
  }

  function render() {
    const query = lower(input.value.trim());
    const found = query
      ? [0,1,2].flatMap(level => places.filter(place => rank(place,query) === level))
      : places.filter(place => place.kind === local.section);
    count.textContent = found.length ? `${local.found} ${found.length}` : local.empty;
    results.replaceChildren();
    if (!found.length) {
      const empty = document.createElement('p');
      empty.className = 'command-empty';
      empty.textContent = local.empty;
      results.append(empty);
    }
    found.forEach(place => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'command-result';
      const title = document.createElement('span');
      title.textContent = place.title;
      const kind = document.createElement('span');
      kind.textContent = place.kind;
      row.append(title,kind);
      row.addEventListener('click', () => open(place));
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
  farSearch.addEventListener('click',openPalette);
  input.addEventListener('input',render);
  input.addEventListener('keydown',e => {
    // the browser would only empty the field at the first press
    if (e.key==='Escape') { e.preventDefault(); dialog.close(); return; }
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
    if(e.key==='ArrowUp'&&n===0){e.preventDefault();input.focus();return;}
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
  let ticking=false;
  window.addEventListener('scroll',()=>{
    if(ticking)return;
    ticking=true;
    requestAnimationFrame(()=>{
      header.classList.toggle('is-scrolled',window.scrollY>35);
      topButton.classList.toggle('is-visible',window.scrollY>620);
      farSearch.classList.toggle('is-visible',window.scrollY>620);
      ticking=false;
    });
  },{passive:true});
  header.classList.toggle('is-scrolled',window.scrollY>35);
  topButton.classList.toggle('is-visible',window.scrollY>620);
  farSearch.classList.toggle('is-visible',window.scrollY>620);
  topButton.addEventListener('click',()=>{
    prepareJump();
    scrollTo({top:0,behavior:root.classList.contains('is-jumping')||isStill()?'instant':'smooth'});
  });
  updateMotionLabel();
})();

// installation (UC-DK-06): Chrome gives an event, Safari on iOS only has its own menu
{
  const buttons = document.querySelectorAll('.install-open');
  const help = document.querySelector('.install-help');
  const show = (on) => buttons.forEach((button) => { button.hidden = !on; });
  const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let offer = null;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    offer = event;
    show(true);
  });
  window.addEventListener('appinstalled', () => show(false));
  if (apple && !installed) show(true);
  buttons.forEach((button) => button.addEventListener('click', () => {
    button.closest('details')?.removeAttribute('open');
    if (!offer) { help.showModal(); return; }
    offer.prompt();
    offer = null;
    show(false);
  }));
  help.querySelector('button').addEventListener('click', () => help.close());
  help.addEventListener('click', (event) => { if (event.target === help) help.close(); });

  const note = document.querySelector('.offline-note');
  const online = () => { note.hidden = navigator.onLine; };
  window.addEventListener('online', online);
  window.addEventListener('offline', online);
  online();
}

// the saved copy for reading without a network (UC-DK-06); sw.js lies next to the English page
if ('serviceWorker' in navigator) {
  const address = new URL('../../sw.js', document.querySelector('script[src*="/site.js"]').src).href;
  const policy = window.trustedTypes?.createPolicy('service-worker', { createScriptURL: () => address });
  const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register(policy ? policy.createScriptURL('') : address, { updateViaCache: 'none' });
      if (installed) {
        navigator.storage?.persist?.();
        (await navigator.serviceWorker.ready).active.postMessage('save-all');
      }
    } catch { /* blocked by the browser: the site stays an ordinary page */ }
  });
}
