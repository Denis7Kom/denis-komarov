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

onScroll(() => {
  const scrollable = root.scrollHeight - window.innerHeight;
  progress.style.setProperty('--progress', scrollable > 0 ? window.scrollY / scrollable : 0);
});

window.addEventListener('pointermove', (event) => {
  glow.style.setProperty('--x', event.clientX + 'px');
  glow.style.setProperty('--y', event.clientY + 'px');
}, { passive: true });

const revealItems = document.querySelectorAll('.reveal');
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    const passed = entry.boundingClientRect.top < 0;
    if (entry.isIntersecting || passed) {
      entry.target.classList.remove('reveal-wait');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: [0, 0.14] });

const waitingItems = [...revealItems].filter((item) => item.getBoundingClientRect().top > window.innerHeight);
waitingItems.forEach((item) => {
  item.classList.add('reveal-wait');
  observer.observe(item);
});

const typingLine = document.querySelector('#typing-line');
const typingText = '→ shipping clean, responsive experiences';
let typingIndex = 0;

const typed = document.createElement('span');
typed.className = 'green';
typingLine.append(typed);
let typingTimer = 0;

function typeTerminal() {
  clearTimeout(typingTimer);
  if (isStill()) {
    typed.textContent = typingText;
    return;
  }
  typed.textContent = typingText.slice(0, typingIndex);
  typingIndex = typingIndex < typingText.length ? typingIndex + 1 : 0;
  typingTimer = setTimeout(typeTerminal, typingIndex === 0 ? 1200 : 52);
}
typeTerminal();
reducedMotion.addEventListener('change', typeTerminal);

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

const navLinks = document.querySelectorAll('.nav-links a');
const sections = [...navLinks]
  .map((link) => document.querySelector(link.getAttribute('href')))
  .filter(Boolean);

onScroll(() => {
  let currentId = '';
  sections.forEach((section) => {
    const top = section.offsetTop - 120;
    if (window.scrollY >= top) currentId = section.id;
  });

  navLinks.forEach((link) => {
    link.classList.toggle('active', link.getAttribute('href') === '#' + currentId);
  });
});

const originalTextNodes = [];

function collectTextNodes() {
  if (originalTextNodes.length) return;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      const tag = parent.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') return NodeFilter.FILTER_REJECT;
      if (!node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });

  while (walker.nextNode()) {
    originalTextNodes.push({ node: walker.currentNode, original: walker.currentNode.nodeValue });
  }
}

const pageTitles = {
  en: document.title,
  ru: 'Денис Комаров — веб-разработчик',
  it: 'Denis Komarov — Sviluppatore web',
  de: 'Denis Komarov — Webentwickler',
};

function applyLanguage(lang) {
  collectTextNodes();
  const dict = translations[lang] || {};

  originalTextNodes.forEach((item) => {
    const raw = item.original;
    const trimmed = raw.trim();
    const lead = raw.match(/^\s*/)[0];
    const trail = raw.match(/\s*$/)[0];

    if (lang === 'en') {
      item.node.nodeValue = item.original;
      return;
    }

    item.node.nodeValue = dict[trimmed] ? lead + dict[trimmed] + trail : item.original;
  });

  document.documentElement.lang = lang;
  document.title = pageTitles[lang] || pageTitles.en;
  store.set('portfolio-lang', lang);

  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === lang);
    btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang));
  });
}

document.querySelectorAll('.lang-btn').forEach((button) => {
  button.addEventListener('click', () => applyLanguage(button.dataset.lang));
});

const savedLang = store.get('portfolio-lang') || 'en';
if (savedLang !== 'en') {
  applyLanguage(savedLang);
}
root.classList.remove('lang-wait');

  /* portfolio-refresh-v2: navigation, search and subtle effects */
(() => {
  const finePointer = matchMedia('(hover:hover) and (pointer:fine)');
  const header = document.querySelector('.site-header');
  const details = document.querySelector('.quick-menu');
  const mobileLinks = [...document.querySelectorAll('.quick-menu-panel a')];
  const links = [...document.querySelectorAll('.nav-links a')];
  const commandButton = document.querySelector('.command-open');
  const copy = {
    en: {search:'Find a section…',empty:'No matching sections',hint:'Enter to open · Esc to close',menu:'Open navigation menu',quick:'Quick navigation (Ctrl+K)',top:'Back to top',skip:'Skip to content',pause:'Pause animations',play:'Play animations',nav:'Main navigation',dialog:'Quick navigation',lang:'Language'},
    ru: {search:'Найти раздел…',empty:'Разделы не найдены',hint:'Enter — открыть · Esc — закрыть',menu:'Открыть меню',quick:'Быстрая навигация (Ctrl+K)',top:'Наверх',skip:'К содержимому',pause:'Остановить анимацию',play:'Включить анимацию',nav:'Главное меню',dialog:'Быстрая навигация',lang:'Язык'},
    it: {search:'Cerca una sezione…',empty:'Nessuna sezione trovata',hint:'Invio per aprire · Esc per chiudere',menu:'Apri il menu',quick:'Navigazione rapida (Ctrl+K)',top:'Torna su',skip:'Vai al contenuto',pause:'Ferma le animazioni',play:'Riprendi le animazioni',nav:'Navigazione principale',dialog:'Navigazione rapida',lang:'Lingua'},
    de: {search:'Abschnitt suchen…',empty:'Keine passenden Abschnitte',hint:'Enter zum Öffnen · Esc zum Schließen',menu:'Menü öffnen',quick:'Schnellnavigation (Ctrl+K)',top:'Nach oben',skip:'Zum Inhalt',pause:'Animationen anhalten',play:'Animationen abspielen',nav:'Hauptnavigation',dialog:'Schnellnavigation',lang:'Sprache'}
  };
  const local = () => copy[document.documentElement.lang] || copy.en;
  const dialog = document.querySelector('.command-dialog');
  const input = dialog.querySelector('.command-query');
  const results = dialog.querySelector('.command-results');
  const hint = dialog.querySelector('.command-hint');
  dialog.querySelector('.command-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  const topButton = document.createElement('button');
  topButton.className = 'back-top';
  topButton.type = 'button';
  topButton.textContent = '↑';
  document.body.append(topButton);

  function render() {
    const query = input.value.trim().toLocaleLowerCase();
    const found = links.filter(link => link.textContent.toLocaleLowerCase().includes(query));
    results.replaceChildren();
    if (!found.length) {
      const empty = document.createElement('p');
      empty.className = 'command-empty';
      empty.textContent = local().empty;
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

  function updateUI() {
    const c = local();
    input.placeholder = c.search;
    input.setAttribute('aria-label',c.search);
    hint.textContent = c.hint;
    details.querySelector('summary').setAttribute('aria-label',c.menu);
    commandButton.setAttribute('aria-label',c.quick);
    commandButton.title = c.quick;
    topButton.setAttribute('aria-label',c.top);
    topButton.title = c.top;
    const motionLabel = root.classList.contains('motion-off') ? c.play : c.pause;
    motionButton.setAttribute('aria-label',motionLabel);
    motionButton.title = motionLabel;
    document.querySelector('.nav-links').setAttribute('aria-label',c.nav);
    document.querySelector('.quick-menu-panel').setAttribute('aria-label',c.nav);
    document.querySelector('.lang-switch').setAttribute('aria-label',c.lang);
    dialog.setAttribute('aria-label',c.dialog);
    const skip = document.querySelector('.skip-main');
    if(skip)skip.textContent = c.skip;
    if(dialog.open)render();
  }
  const motionButton = document.querySelector('.motion-toggle');
  motionButton.addEventListener('click',()=>{
    const off = root.classList.toggle('motion-off');
    store.set('portfolio-motion',off ? 'off' : 'on');
    typeTerminal();
    updateUI();
  });
  function openPalette() {
    if (dialog.open || typeof dialog.showModal !== 'function') return;
    details.open = false;
    input.value = '';
    updateUI(); render(); dialog.showModal(); input.focus();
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
    } else if(e.key==='Escape'&&details.open){details.open=false;}
  });
  mobileLinks.forEach(link=>link.addEventListener('click',()=>{details.open=false;}));
  document.addEventListener('click',e => {
    if(details.open&&!details.contains(e.target))details.open=false;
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
  document.querySelectorAll('.lang-btn').forEach(button=>{
    button.addEventListener('click',()=>requestAnimationFrame(updateUI));
  });
  updateUI();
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
