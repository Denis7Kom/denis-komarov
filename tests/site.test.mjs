// Browser check of docs/PORTFOLIO_CONTENT.md. CHROME_PATH points to the browser; without it the installed Chrome is used
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';
import { serve } from './server.mjs';

const LANGUAGES = ['', 'ru/', 'it/', 'de/'];
const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
let site;
let browser;

before(async () => {
  site = await serve();
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
});
after(async () => {
  await browser?.close();
  site?.close();
});

async function open(address, width, height = 900, { weak = false, strong = 'off', init, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block', ...options });
  // a busy test machine must not get the light version by itself
  if (!weak) await context.addInitScript(() => { try { sessionStorage.setItem('portfolio-light', 'off'); } catch { /* a page without storage */ } });
  if (strong) await context.addInitScript((value) => { try { sessionStorage.getItem('portfolio-strong') ?? sessionStorage.setItem('portfolio-strong', value); } catch { /* a page without storage */ } }, strong);
  if (init) await context.addInitScript(...init);
  const page = await context.newPage();
  page.problems = [];
  page.on('pageerror', (error) => page.problems.push(String(error)));
  page.on('console', (message) => { if (message.type() === 'error') page.problems.push(message.text()); });
  await page.goto(site.url + address);
  await page.waitForTimeout(300);
  return page;
}
const finish = async (page) => {
  assert.deepEqual(page.problems, []);
  await page.context().close();
};
// all at once and one under another, so that no open tile covers the next one
const openAllTiles = (page) => page.evaluate(async () => {
  const all = [...document.querySelectorAll('.tile-more')];
  all.forEach((more) => { more.open = true; });
  await null;
  all.forEach((more) => { more.closest('.tile').style.marginBottom = ''; });
});
// waits until every large picture is saved; the small ones that the page itself has shown do not count
const saveSite = (page) => page.evaluate(async () => {
  (await navigator.serviceWorker.ready).active.postMessage('save-all');
  const saved = async () => (await Promise.all((await caches.keys()).map(async (key) => (await (await caches.open(key)).keys())
    .filter(({ url }) => url.includes('/projects/') && !url.includes('-720')).length))).reduce((a, b) => a + b, 0);
  for (let i = 0; i < 100; i += 1) {
    if (await saved() === 17) return;
    await new Promise((resolve) => { setTimeout(resolve, 100); });
  }
  throw new Error('the site is not saved');
});
const walk = (page) => page.evaluate(async () => {
  document.documentElement.style.scrollBehavior = 'auto';
  for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
    scrollTo(0, y);
    await new Promise((resolve) => { setTimeout(resolve, 50); });
  }
  scrollTo(0, document.documentElement.scrollHeight);
  await new Promise((resolve) => { setTimeout(resolve, 900); });
});

test('TC-DK-03: layout in four languages', { concurrency: 3 }, async (t) => {
  const parts = [];
  for (const [width, height] of [[340, 700], [390, 844], [430, 932], [768, 1024], [1024, 768], [844, 390], [1440, 900]]) {
    parts.push(t.test(`${width}×${height}`, async () => {
      for (const language of LANGUAGES) {
        const page = await open(language, width, height, { hasTouch: width < 1000 });
        await walk(page);
        const profiles = page.locator('.site-footer .footer-profiles a');
        assert.deepEqual(await profiles.evaluateAll(links => links.map(a => [a.href, a.tabIndex])), [
          ['https://orcid.org/0009-0004-2263-7915', 0],
          ['https://github.com/Denis7Kom', 0]
        ]);
        assert.equal(await profiles.first().locator('img').evaluate(img => img.naturalWidth), 16);
        const found = await page.evaluate(() => {
          const W = document.documentElement.clientWidth;
          const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }); };
          const name = (e) => `${e.tagName}.${e.className.baseVal ?? e.className}: ${e.textContent.trim().slice(0, 30)}`;
          const clipped = (e) => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).overflowX !== 'visible') return true; return false; };
          const all = [...document.body.querySelectorAll('*')].filter(shown);
          return {
            sideways: document.documentElement.scrollWidth - W,
            outside: all.filter((e) => { const r = e.getBoundingClientRect(); return e.textContent.trim() && (r.right > W + 1 || r.left < -1) && !clipped(e); }).map(name),
            cut: all.filter((e) => !e.children.length && e.textContent.trim() && e.clientWidth && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible').map(name),
            small: all.filter((e) => e.matches('a,button,summary,input') && !e.closest('p,li')).filter((e) => { const r = e.getBoundingClientRect(); return r.height < 24 || r.width < 24; }).map(name),
            pictures: [...document.images].filter((i) => i.complete && !i.naturalWidth).length,
            hidden: document.querySelectorAll('.reveal-wait').length,
          };
        });
        assert.deepEqual(found, { sideways: Math.min(0, found.sideways), outside: [], cut: [], small: [], pictures: 0, hidden: 0 }, language || 'en');
        await finish(page);
      }
    }));
  }
  await Promise.all(parts);
});

test('TC-DK-21: a far place opens at once', { concurrency: 2 }, async (t) => {
  const parts = [];
  for (const [width, height] of [[1363, 936], [390, 844]]) {
    parts.push(t.test(`${width}×${height}`, async () => {
      const page = await open('ru/', width, height);
      const state = (id) => page.evaluate((target) => {
        const seen = [...document.querySelectorAll('.reveal, .case')].filter((e) => { const r = e.getBoundingClientRect(); return r.bottom > 120 && r.top < innerHeight - 60; });
        return {
          top: target ? Math.round(document.getElementById(target).getBoundingClientRect().top) : scrollY,
          text: seen.some((e) => Number(getComputedStyle(e).opacity) > 0.9),
          end: Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 1,
        };
      }, id);
      const arrive = async (id) => {
        await page.waitForTimeout(120);
        const now = await state(id);
        assert.ok(id ? now.end || (now.top >= 0 && now.top <= 130) : now.top === 0, `${id}: ${JSON.stringify(now)}`);
        assert.ok(now.text, `${id}: no text on arrival`);
        await page.waitForTimeout(500);
      };
      const choose = async (id) => {
        if (width < 1240) await page.click('.quick-menu summary');
        await page.click(`${width < 1240 ? '.quick-menu-panel' : '.nav-links'} a[href="#${id}"]`);
        await arrive(id);
      };
      const up = async () => { await page.click('.back-top:not(.far-search)'); await arrive(''); };
      await choose('stack');
      await up();
      await choose('contact');
      await page.click('.far-search');
      await page.fill('.command-query', 'BEST');
      await page.keyboard.press('Enter');
      await arrive('case-best-sound');
      await page.goBack();
      await page.waitForTimeout(300);
      assert.match(page.url(), /#contact$/);
      await up();
      await finish(page);
    }));
  }
  await Promise.all(parts);
});

test('TC-DK-22: search in four languages', async () => {
  const cases = { '': ['about', 'security', 'Technology'], 'ru/': ['обо мне', 'безопасность', 'Технология'], 'it/': ['chi sono', 'sicurezza', 'Tecnologia'], 'de/': ['über mich', 'sicherheit', 'Technologie'] };
  await Promise.all(Object.entries(cases).map(async ([language, [section, security, technology]]) => {
    const page = await open(language, 1200);
    await page.click('.command-open');
    const results = async (query) => { await page.fill('.command-query', query); return page.locator('.command-result').allInnerTexts(); };
    assert.equal((await results('')).length, 9);
    assert.match((await results(section))[0].toLowerCase(), new RegExp(`^${section}`));
    const supabase = await results('supabase');
    assert.ok(supabase[0].includes(technology), supabase[0]);
    for (const name of ['BEST SOUND', 'FantaD', 'SQUAD']) assert.ok(supabase.some((row) => row.includes(name)), name);
    assert.ok((await results(security)).some((row) => row.includes('denis-aviation')));
    assert.equal((await results('zzz')).length, 0);
    assert.ok((await page.innerText('.command-empty')).length > 10);
    await page.keyboard.press('Escape');
    assert.ok(await page.evaluate(() => document.activeElement.matches('.command-open')));
    await page.keyboard.press('Control+k');
    await page.fill('.command-query', 'vibeshop');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    assert.ok(await page.evaluate(() => document.querySelector('#project-vibeshop .tile-more').open));
    await finish(page);
  }));
});

test('TC-DK-14, TC-DK-26: terminal in four languages', async () => {
  await Promise.all(LANGUAGES.map(async (language) => {
    const page = await open(language, 1200);
    await page.evaluate(() => { window.opened = []; document.addEventListener('click', (e) => { const a = e.target.closest('a[target]'); if (a) { e.preventDefault(); window.opened.push(a.href); } }); });
    const run = async (command) => {
      await page.fill('.console-input', 'clear');
      await page.press('.console-input', 'Enter');
      await page.fill('.console-input', command);
      await page.press('.console-input', 'Enter');
      return (await page.locator('.console-log p').allInnerTexts()).slice(1).join('\n');
    };
    assert.match(await run('help'), /projects.*\n.*open.*\n.*goto.*\n.*skills.*\n.*about.*\n.*contacts.*\n.*clear/);
    assert.match(await run('projects'), /1 {2}BEST SOUND[\s\S]*11 {2}/);
    await run('open 1');
    assert.deepEqual(await page.evaluate(() => window.opened), ['https://tcfb-foundation.github.io/best-sound/']);
    assert.ok((await run('open 99')).includes('projects'));
    assert.match(await run('skills'), /Python[\s\S]*Supabase/);
    assert.ok((await run('about')).length > 80);
    assert.match(await run('contacts'), /@gmail\.com[\s\S]*github\.com\/Denis7Kom[\s\S]*t\.me/);
    assert.match(await run('abc'), /help/);
    assert.match(await run('<b>x</b>'), /help/);
    assert.equal(await page.locator('.console-log b').count(), 0);
    assert.match(await run('goto abc'), /work, about, services/);
    assert.equal(await run('clear'), '');
    await page.press('.console-input', 'ArrowUp');
    assert.equal(await page.inputValue('.console-input'), 'clear');
    await page.fill('.console-input', 'go');
    await page.press('.console-input', 'Tab');
    await page.keyboard.type('cont');
    await page.press('.console-input', 'Tab');
    assert.equal(await page.inputValue('.console-input'), 'goto contact');
    await page.press('.console-input', 'Enter');
    assert.match(page.url(), /#contact$/);
    await page.press('.console-input', 'Tab');
    assert.ok(await page.evaluate(() => !document.activeElement.matches('.console-input')));
    await finish(page);
  }));
});

test('TC-DK-13, TC-DK-23: technology map', async () => {
  const page = await open('ru/', 1440);
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('.tech-list').scrollIntoView({ block: 'end' }); });
  await page.waitForSelector('.tech-map:not(.is-counting) svg g');
  await page.waitForTimeout(1500);
  const line = () => page.innerText('.tech-map-line');
  const node = (name) => page.locator('.tech-map g', { hasText: new RegExp(`^${name}$`) });
  await node('Supabase \\(PostgreSQL\\)').hover();
  for (const name of ['BEST SOUND', 'FantaD', 'SQUAD COMMAND']) assert.ok((await line()).includes(name), name);
  await node('GSAP').click();
  await page.mouse.move(5, 5);
  assert.match(await line(), /^GSAP: BEST SOUND/);
  assert.equal(await node('GSAP').getAttribute('aria-pressed'), 'true');
  await page.keyboard.press('Escape');
  await node('GSAP').focus();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.tech-map [aria-pressed=true]').count(), 0);
  assert.equal(await page.locator('.tech-map [tabindex="0"]').count(), 1);
  // every label can be reached with the arrows from the first one
  const lost = await page.evaluate(() => {
    const labels = [...document.querySelectorAll('.tech-map g')];
    const reached = new Set([labels[0]]);
    for (const label of reached) {
      for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) {
        label.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        label.focus();
        label.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
        reached.add(document.activeElement);
      }
    }
    return labels.filter((label) => !reached.has(label)).map((label) => label.textContent);
  });
  assert.deepEqual(lost, []);
  await page.keyboard.press('Escape');
  await node('TaxiLux').focus();
  assert.match(await line(), /^TaxiLux: /);
  await node('TaxiLux').click();
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('href')), '#case-taxilux');
  await finish(page);

  const phone = await open('ru/', 390);
  await phone.evaluate(() => document.querySelector('.tech-used').scrollIntoView());
  assert.ok(await phone.isVisible('.tech-list li'));
  assert.ok(!(await phone.isVisible('.tech-map')));
  await phone.click('.tech-used summary');
  assert.match(await phone.innerText('.tech-used ul'), /FantaD: .*Supabase/);
  await finish(phone);
});

test('TC-DK-11, TC-DK-24: screens of a project', async () => {
  await Promise.all([1440, 390].map(async (width) => {
    const page = await open('ru/', width, 900, { hasTouch: width < 1000 });
    const dots = page.locator('.tile-a .shot-dots');
    assert.match(await dots.getAttribute('aria-label'), /1 \/ 3/);
    await dots.focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => /2 \/ 3/.test(document.querySelector('.tile-a .shot-dots').ariaLabel));
    if (width < 1000) await dots.tap(); else await dots.click();
    await page.waitForFunction(() => /3 \/ 3/.test(document.querySelector('.tile-a .shot-dots').ariaLabel));
    const larger = page.locator('#case-taxilux .shot-larger');
    await larger.scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    await larger.click();
    assert.ok(await page.evaluate(() => document.querySelector('.viewer').open));
    const place = () => page.innerText('.viewer [role=status]');
    const before = await place();
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(700);
    assert.notEqual(await place(), before);
    const [picture, row] = await page.evaluate(() => { const b = [...document.querySelectorAll('.viewer img')].map((i) => i.getBoundingClientRect().width); return [b[0], document.querySelector('.case-media').clientWidth]; });
    assert.ok(picture > row * 1.4, `${picture} against ${row}`);
    await page.keyboard.press('Escape');
    assert.ok(await page.evaluate(() => document.activeElement.matches('#case-taxilux .shot-larger')));
    await finish(page);
  }));
});

test('TC-DK-07, TC-DK-20: animations stop', async () => {
  const running = () => document.getAnimations().filter((a) => a.playState === 'running' && a.effect.getTiming().iterations === Infinity).length;
  const page = await open('ru/', 1440);
  assert.ok(await page.evaluate(running) > 0);
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('#about').scrollIntoView(); });
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(running), 0);
  await page.click('.motion-toggle');
  await page.reload();
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(running), 0);
  await finish(page);
  const plain = await open('ru/', 1440, 900, { javaScriptEnabled: false });
  assert.ok(await plain.isVisible('#contact h2'));
  assert.ok(await plain.isVisible('.tech-list li'));
  await finish(plain);
});

test('TC-DK-07: accessibility rules', { concurrency: 2 }, async (t) => {
  const parts = [];
  for (const width of [1440, 390]) {
    parts.push(t.test(String(width), async () => {
      for (const language of LANGUAGES) {
        const page = await open(language, width, 900, { bypassCSP: true, reducedMotion: 'reduce' });
        await walk(page);
        await page.addScriptTag({ path: axe });
        const found = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations.map((v) => `${v.id}: ${v.nodes[0].target}`));
        assert.deepEqual(found, [], language || 'en');
        await finish(page);
      }
    }));
  }
  await Promise.all(parts);
});

test('TC-DK-17: the pages open without a network', async () => {
  const page = await open('ru/', 390, 844, { serviceWorkers: 'allow' });
  await saveSite(page);
  await page.context().setOffline(true);
  for (const language of LANGUAGES) {
    await page.goto(site.url + language);
    // the screens beside the visible one load when the visitor swipes
    await page.evaluate(() => Promise.allSettled([...document.images].map((i) => { i.loading = 'eager'; return i.decode(); })));
    assert.equal(await page.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).length), 0, language || 'en');
  }
  await page.context().close();
});

test('TC-DK-11: an open project has no scroll bar', { concurrency: 2 }, async (t) => {
  const parts = [];
  for (const width of [1440, 1024, 820, 390]) {
    parts.push(t.test(String(width), async () => {
      for (const language of LANGUAGES) {
        const page = await open(language, width, 900, { reducedMotion: 'reduce' });
        const found = await page.evaluate(async () => {
          const grid = document.querySelector('.bento');
          const places = (except) => [...grid.children, grid, document.querySelector('footer')].filter((other) => other !== except)
            .flatMap((other) => { const box = other.getBoundingClientRect(); return [box.left, box.top + scrollY, box.height]; });
          // the browser counts in 1/64 of a pixel
          const moved = (one, two) => one.some((value, i) => Math.abs(value - two[i]) > 0.1);
          const whole = places();
          const wrong = [];
          for (const more of document.querySelectorAll('.tile-more')) {
            const tile = more.closest('.tile');
            const before = places(tile);
            more.open = true;
            await null;
            const panel = more.querySelector('.tile-panel');
            const last = panel.lastElementChild.getBoundingClientRect();
            const button = more.querySelector('summary').getBoundingClientRect();
            if (tile.scrollHeight > tile.clientHeight + 1 || panel.scrollHeight > panel.clientHeight + 1) wrong.push(`${tile.id}: scrolls`);
            if (last.bottom > button.top && last.right > button.left) wrong.push(`${tile.id}: the button covers the text`);
            if (moved(places(tile), before)) wrong.push(`${tile.id}: moves the others`);
            more.open = false;
            await null;
            if (moved(places(), whole)) wrong.push(`${tile.id}: another size after closing`);
          }
          return wrong;
        });
        assert.deepEqual(found, [], language || 'en');
        const more = page.locator('.tile-more').nth(1);
        const isOpen = () => more.evaluate((element) => element.open);
        await more.locator('summary').press('Enter');
        assert.ok(await isOpen());
        await page.keyboard.press('Escape');
        assert.ok(!await isOpen());
        assert.ok(await more.evaluate((element) => document.activeElement === element.querySelector('summary')));
        await page.keyboard.press('Enter');
        for (let i = 0; i < 4 && await more.evaluate((element) => element.contains(document.activeElement)); i += 1) await page.keyboard.press('Tab');
        assert.ok(!await isOpen(), 'open after Tab went on');
        await finish(page);
      }
    }));
  }
  await Promise.all(parts);
});

test('TC-DK-29, TC-DK-34: headings and rows of cards', async () => {
  await Promise.all(LANGUAGES.map(async (language) => {
    const page = await open(language, 1440);
    await walk(page);
    await page.waitForFunction(() => [...document.querySelectorAll('.word')].every((word) => getComputedStyle(word).translate === 'none'), null, { timeout: 8000 });
    const found = await page.evaluate(() => ({
      words: document.querySelectorAll('.word').length > 20,
      spaces: [...document.querySelectorAll('.section-head h2')].every((h) => h.textContent === [...h.children].map((w) => w.textContent).join(' ')),
      uneven: [...document.querySelectorAll('.grid-3, .process-grid, .education-grid, .creative-grid')].flatMap((group) => ['h3', 'h3 + p'].filter((part) => new Set([...group.querySelectorAll('.card, .education-card')].map((card) => Math.round(card.querySelector(part).getBoundingClientRect().top))).size > 1).map((part) => `${group.className} ${part}`)),
      line: new DOMMatrix(getComputedStyle(document.querySelector('.process-number'), '::after').transform).a,
    }));
    assert.deepEqual(found, { words: true, spaces: true, uneven: [], line: 1 }, language || 'en');
    await finish(page);
  }));
});

test('TC-DK-30, TC-DK-31: mouse and wheel', async () => {
  const page = await open('ru/', 1440);
  await page.waitForFunction(() => window.lenis);
  await page.mouse.move(700, 450);
  await page.mouse.wheel(0, 600);
  const steps = await page.evaluate(async () => {
    const seen = new Set();
    for (let i = 0; i < 60; i += 1) { await new Promise(requestAnimationFrame); seen.add(Math.round(scrollY)); }
    return { frames: seen.size, end: scrollY };
  });
  assert.ok(steps.frames > 4, JSON.stringify(steps));
  assert.ok(Math.abs(steps.end - 600) < 5, JSON.stringify(steps));
  await page.mouse.wheel(0, 900);
  await page.waitForTimeout(50);
  await page.evaluate(() => document.querySelector('.nav-links a[href="#stack"]').click());
  await page.waitForTimeout(900);
  const top = await page.evaluate(() => Math.round(document.querySelector('#stack').getBoundingClientRect().top));
  assert.ok(top >= 0 && top <= 130, `stack at ${top}`);

  await page.evaluate(() => document.querySelector('#services').scrollIntoView({ behavior: 'instant' }));
  await page.waitForTimeout(900);
  const card = await page.locator('#services .card').first().boundingBox();
  await page.mouse.move(card.x + card.width - 12, card.y + 60);
  await page.waitForTimeout(600);
  const light = await page.evaluate(() => [...document.querySelectorAll('#services .card')].map((c) => [getComputedStyle(c, '::after').opacity, parseFloat(c.style.getPropertyValue('--spot-x'))]));
  assert.equal(light[1][0], '1');
  assert.ok(light[0][1] > 0 && light[1][1] < 0, JSON.stringify(light));

  const small = await page.evaluate(() => [...document.querySelectorAll('.spot-group > .card:not(.tile-big), .spot-group > .education-card')].filter((c) => {
    const ring = getComputedStyle(c, '::after');
    return Math.abs(parseFloat(ring.width) - c.clientWidth) > 4 || Math.abs(parseFloat(ring.height) - c.clientHeight) > 4 || ring.filter !== 'none';
  }).map((c) => c.querySelector('h3').textContent));
  assert.deepEqual(small, [], 'the light must follow the edge of the whole card');

  await page.evaluate(() => { document.querySelector('.console').scrollIntoView({ block: 'center', behavior: 'instant' }); document.querySelectorAll('.console-keys button').forEach((b, i) => { if (i === 1 || i === 4) b.click(); }); document.querySelector('.console-log').scrollTop = 0; });
  await page.waitForTimeout(300);
  await page.locator('.console-log').hover();
  const before = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 60);
  await page.waitForTimeout(500);
  assert.ok(await page.evaluate(() => document.querySelector('.console-log').scrollTop) > 0);
  assert.equal(await page.evaluate(() => scrollY), before);
  await finish(page);
});

test('TC-DK-33, TC-DK-35: the font and still pages', async () => {
  const page = await open('ru/', 1440);
  const fonts = () => page.evaluate(() => performance.getEntriesByType('resource').filter((r) => r.name.endsWith('.woff2')).length);
  await page.waitForTimeout(700);
  assert.equal(await fonts(), 0);
  await page.evaluate(() => document.querySelector('.console').scrollIntoView({ behavior: 'instant' }));
  await page.waitForTimeout(700);
  assert.equal(await fonts(), 2);
  await finish(page);
  const still = await open('ru/', 1440, 900, { reducedMotion: 'reduce' });
  await walk(still);
  assert.deepEqual(await still.evaluate(() => [Boolean(window.lenis), new DOMMatrix(getComputedStyle(document.querySelector('.process-number'), '::after').transform).a]), [false, 1]);
  await finish(still);
});

const touch = { hasTouch: true, isMobile: true };
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';

for (const [width, height] of [[320, 568], [390, 844], [820, 1180], [1180, 820]]) {
  test(`TC-DK-36 on a touch screen everything is large enough: ${width} px`, async () => {
    await Promise.all(['', 'ru/', 'it/', 'de/'].map(async (address) => {
      const page = await open(address, width, height, touch);
      await walk(page);
      const found = await page.evaluate(() => {
        const wrong = [];
        const name = (element) => `${element.tagName} ${element.className} «${element.textContent.trim().slice(0, 24)}»`;
        for (const element of document.body.querySelectorAll('*')) {
          const box = element.getBoundingClientRect();
          if (box.width < 2 || box.height < 2 || element.closest('svg') || !element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
          const words = [...element.childNodes].filter((node) => node.nodeType === 3 && node.textContent.trim());
          const size = parseFloat(getComputedStyle(element).fontSize);
          if (words.length && size < (element.closest('[aria-hidden="true"]') ? 12 : 14)) wrong.push(`${size} px: ${name(element)}`);
          if (element.matches('a, button, summary, input') && !element.closest('p, li') && (box.height < 47.5 || box.width < 47.5)) wrong.push(`${Math.round(box.width)}×${Math.round(box.height)}: ${name(element)}`);
          if (element.matches('p') && element.textContent.length > 90) {
            const range = document.createRange();
            range.selectNodeContents(element);
            const lines = new Set([...range.getClientRects()].map((line) => Math.round(line.bottom / 8))).size;
            if (element.textContent.trim().length / lines > 84) wrong.push(`${Math.round(element.textContent.trim().length / lines)} characters: ${name(element)}`);
          }
        }
        return wrong;
      });
      assert.deepEqual(found, [], address);
      await finish(page);
    }));
  });
}

test('TC-DK-37 twice larger text and wider spacing do not break the page', async () => {
  await Promise.all([[390, 844, 'ru/'], [390, 844, 'de/'], [820, 1180, 'ru/'], [820, 1180, 'de/']].map(async ([width, height, address]) => {
    const page = await open(address, width, height, touch);
    const sideways = () => page.evaluate(() => {
      const out = [...document.querySelectorAll('h1, h2, h3, p, a, button, summary, li, .tag, .mini-tag')].filter((element) => {
        const box = element.getBoundingClientRect();
        return box.width > 1 && element.checkVisibility({ opacityProperty: true }) && !element.closest('[aria-hidden="true"], .marquee-wrap, .command-dialog, .shots') && (box.right > innerWidth + 1 || box.left < -1 || element.scrollWidth > element.clientWidth + 2 && getComputedStyle(element).overflowX === 'hidden');
      }).map((element) => {
        const [box, card] = [element, element.parentElement].map((part) => part.getBoundingClientRect());
        return `${element.tagName} ${element.className} «${element.textContent.trim().slice(0, 30)}» ${Math.round(box.left)}–${Math.round(box.right)} in ${Math.round(card.left)}–${Math.round(card.right)}, screen ${innerWidth}`;
      });
      return [document.documentElement.scrollWidth - document.documentElement.clientWidth, out];
    });
    await page.evaluate(() => {
      const spacing = new CSSStyleSheet();
      spacing.replaceSync('* { line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important } p { margin-bottom:2em!important }');
      document.adoptedStyleSheets = [spacing];
    });
    await walk(page);
    assert.deepEqual(await sideways(), [0, []], `spacing ${width} ${address}`);
    await page.evaluate(() => {
      document.adoptedStyleSheets = [];
      document.documentElement.style.setProperty('font-size', '200%');
    });
    await page.waitForTimeout(300);
    assert.deepEqual(await sideways(), [0, []], `200 % ${width} ${address}`);
    await finish(page);
  }));
});

test('TC-DK-38 the animations of a touch screen come to rest', async () => {
  const page = await open('ru/', 390, 844, touch);
  await page.waitForTimeout(5500);
  const running = await page.evaluate(() => document.getAnimations()
    .filter((animation) => animation.playState === 'running' && animation.timeline instanceof DocumentTimeline)
    .map((animation) => animation.animationName));
  assert.deepEqual(running, []);
  await finish(page);
});

test('TC-DK-38 a slow device gets the light version', async () => {
  const page = await open('ru/', 1440, 900, { weak: true });
  // frames that come 50 ms apart
  await page.evaluate(() => {
    const frame = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (act) => frame(() => setTimeout(() => act(performance.now()), 50));
  });
  const light = () => page.evaluate(() => document.documentElement.classList.contains('is-light'));
  for (let step = 0; step < 100 && !await light(); step += 1) {
    await page.evaluate(() => { scrollBy({ top: 40, behavior: 'instant' }); });
    await page.waitForTimeout(80);
  }
  assert.ok(await light(), 'slow frames were not noticed');
  await page.reload();
  await page.waitForTimeout(400);
  assert.ok(await light(), 'the choice was not kept');
  await walk(page);
  const state = await page.evaluate(() => ({
    blur: [...document.querySelectorAll('body *')].filter((element) => getComputedStyle(element).backdropFilter !== 'none').length,
    drawn: [...document.querySelectorAll('canvas')].filter((canvas) => canvas.checkVisibility()).length,
    lenis: document.documentElement.classList.contains('lenis'),
    hidden: [...document.querySelectorAll('.reveal')].filter((part) => getComputedStyle(part).opacity !== '1').length,
    endless: document.getAnimations().filter((animation) => animation.effect.getTiming().iterations === Infinity).length,
  }));
  assert.deepEqual(state, { blur: 0, drawn: 0, lenis: false, hidden: 0, endless: 0 });
  await finish(page);
});

test('TC-DK-39 the site offers its installation', async () => {
  const chrome = await open('', 390, 844, touch);
  const button = chrome.locator('.site-footer .install-open, footer .install-open').last();
  assert.equal(await button.isVisible(), false);
  await chrome.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true });
    event.prompt = () => { window.asked = true; };
    window.dispatchEvent(event);
    window.stopped = event.defaultPrevented;
  });
  await button.click();
  assert.deepEqual(await chrome.evaluate(() => [window.stopped, window.asked]), [true, true]);
  assert.equal(await button.isVisible(), false);
  await finish(chrome);

  const phone = await open('ru/', 390, 844, { ...touch, userAgent: IPHONE });
  await phone.locator('.quick-menu > summary').click();
  await phone.locator('.quick-menu-panel .install-open').click();
  assert.match(await phone.locator('.install-help').innerText(), /Поделиться[\s\S]*Домой/);
  await phone.locator('.install-help button').click();
  assert.equal(await phone.locator('.install-help').isVisible(), false);
  await finish(phone);

  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: IPHONE, serviceWorkers: 'block' });
  await context.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  const installed = await context.newPage();
  await installed.goto(site.url);
  await installed.waitForTimeout(300);
  assert.equal(await installed.locator('.install-open:not([hidden])').count(), 0);
  await context.close();
});

test('TC-DK-40 the installation window, the shortcuts and the note about the network', async () => {
  const words = { '': 'Work', 'ru/': 'Проекты', 'it/': 'Progetti', 'de/': 'Projekte' };
  for (const [address, work] of Object.entries(words)) {
    const base = site.url + address;
    const manifest = await (await fetch(`${base}manifest.webmanifest`)).json();
    assert.deepEqual([...new Set(manifest.screenshots.map((picture) => picture.form_factor))], ['narrow', 'wide']);
    assert.equal(manifest.shortcuts.length, 3);
    assert.equal(manifest.shortcuts[0].name, work);
    for (const { src } of [...manifest.screenshots, ...manifest.icons]) assert.equal((await fetch(new URL(src, base))).status, 200, src);
  }
  const page = await open('ru/', 390, 844, touch);
  const note = page.locator('.offline-note');
  assert.equal(await note.isVisible(), false);
  await page.context().setOffline(true);
  await note.waitFor({ state: 'visible' });
  await page.context().setOffline(false);
  await note.waitFor({ state: 'hidden' });
  await finish(page);
});

// the glyph colour against the pixels that are really behind the text; logotypes are left out as in WCAG
const readContrast = (page, strict) => page.evaluate(() => {
  const found = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const element = walker.currentNode.parentElement;
    if (!walker.currentNode.data.trim() || element.closest('dialog, script, .header-brand, .logo-mark, .back-top, [aria-hidden="true"]') || !element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const style = getComputedStyle(element);
    if (style.webkitTextFillColor === 'rgba(0, 0, 0, 0)') continue;
    let opacity = 1;
    for (let part = element; part; part = part.parentElement) opacity *= getComputedStyle(part).opacity;
    const range = document.createRange();
    range.selectNodeContents(walker.currentNode);
    for (const line of range.getClientRects()) {
      // the line of reading progress is drawn over the first 3 px
      const over = document.elementFromPoint(line.left + line.width / 2, line.top + line.height / 2);
      if (line.width < 4 || line.top < 4 || line.bottom > innerHeight || !over || !(over.contains(element) || element.contains(over))) continue;
      const size = parseFloat(style.fontSize);
      found.push({ box: [line.left, line.top, line.width, line.height], color: element.namespaceURI.includes('svg') ? style.fill : style.color, opacity, large: size >= 24 || (size >= 18.66 && style.fontWeight >= 700), text: walker.currentNode.data.trim().slice(0, 30) });
    }
  }
  return found;
}).then(async (lines) => {
  await page.evaluate(() => {
    const hidden = new CSSStyleSheet();
    hidden.replaceSync('* { color:transparent!important;-webkit-text-fill-color:transparent!important;transition:none!important } svg text { fill:transparent!important }');
    document.adoptedStyleSheets = [hidden];
    document.querySelectorAll('.back-top').forEach((button) => { button.style.visibility = 'hidden'; });
  });
  const picture = (await page.screenshot({ scale: 'css' })).toString('base64');
  await page.evaluate(() => { document.adoptedStyleSheets = []; });
  return page.evaluate(async ({ picture: data, lines: all, strict: more }) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    const light = (rgb) => rgb.map((part) => (part / 255 <= 0.04045 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4)).reduce((sum, part, i) => sum + part * [0.2126, 0.7152, 0.0722][i], 0);
    return all.map(({ box, color, opacity, large, text }) => {
      const [red, green, blue, alpha = 1] = color.match(/[\d.]+/g).map(Number);
      const pixels = context.getImageData(box[0], box[1], Math.max(1, box[2]), Math.max(1, box[3])).data;
      const ratios = [];
      for (let i = 0; i < pixels.length; i += 28) {
        const back = [pixels[i], pixels[i + 1], pixels[i + 2]];
        const pair = [light(back), light([red, green, blue].map((part, j) => part * alpha * opacity + back[j] * (1 - alpha * opacity)))].sort((a, b) => b - a);
        ratios.push((pair[0] + 0.05) / (pair[1] + 0.05));
      }
      // a few pixels of a border or a picture under a line do not make it unreadable
      const ratio = ratios.sort((a, b) => a - b)[Math.floor(ratios.length * 0.05)];
      return ratio < (more ? [7, 4.5] : [4.5, 3])[Number(large)] ? `${ratio.toFixed(2)}: ${text}` : '';
    }).filter(Boolean);
  }, { picture, lines, strict });
});

for (const contrast of ['no-preference', 'more']) {
  test(`TC-DK-41 contrast of every text with its background, contrast: ${contrast}`, async () => {
    await Promise.all([[1440, 900, {}], [390, 844, touch]].map(async ([width, height, options]) => {
      const page = await open('ru/', width, height, { contrast, reducedMotion: 'reduce', ...options });
      await openAllTiles(page);
      await walk(page);
      const bad = new Set();
      const end = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < end; y += height - 80) {
        await page.evaluate((top) => scrollTo(0, top), y);
        await page.waitForTimeout(120);
        for (const line of await readContrast(page, contrast === 'more')) bad.add(line);
      }
      assert.deepEqual([...bad], [], `${width} px`);
      await page.context().close();
    }));
  });
}

test('TC-DK-42 every stop of Tab has a name, a frame and is not covered', async () => {
  await Promise.all([[1440, 900, {}], [390, 844, touch]].map(async ([width, height, options]) => {
    const page = await open('ru/', width, height, { reducedMotion: 'reduce', ...options });
    const bad = [];
    let stops = 0;
    for (; stops < 160; stops += 1) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(70);
      const state = await page.evaluate(() => {
        const element = document.activeElement;
        if (!element || element === document.body) return null;
        // the map above can be drawn just now, the browser moves the page on the next stop
        if (element.closest('.tech-map, .tech-list, .tech-used')) element.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        const box = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        const seen = [0.1, 0.5, 0.9].filter((part) => {
          const over = document.elementFromPoint(box.left + box.width * part, box.top + box.height / 2);
          return over && (element.contains(over) || over.contains(element));
        }).length;
        const name = element.getAttribute('aria-label') || element.textContent.trim();
        const ring = style.outlineStyle !== 'none' || element.matches('.tech-map g');
        return name && ring && seen === 3 ? '' : `${element.tagName}.${element.className} «${name.slice(0, 30)}» frame ${ring}, seen ${seen} of 3`;
      });
      if (state === null) break;
      if (state) bad.push(state);
    }
    assert.deepEqual(bad, [], `${width} px`);
    assert.ok(stops > 40 && stops < 160, `${stops} stops`);
    await finish(page);
  }));
});

test('TC-DK-43 open windows and the light version pass the accessibility rules', async () => {
  const states = {
    menu: (page) => page.locator('.quick-menu > summary').click(),
    languages: (page) => page.locator('.lang-menu > summary').click(),
    search: (page) => page.locator('.command-open').click(),
    screen: (page) => page.locator('.shot-larger').first().click(),
    tiles: (page) => openAllTiles(page),
    installation: (page) => page.evaluate(() => document.querySelector('.install-help').showModal()),
    light: (page) => page.evaluate(() => document.documentElement.classList.add('is-light')),
  };
  await Promise.all(Object.entries(states).map(async ([state, act], i) => {
    const page = await open(LANGUAGES[i % LANGUAGES.length], 390, 844, { ...touch, bypassCSP: true, reducedMotion: 'reduce' });
    await walk(page);
    await page.evaluate(() => scrollTo(0, 0));
    await act(page);
    await page.waitForTimeout(500);
    await page.addScriptTag({ path: axe });
    const found = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'], rules: { 'target-size': { enabled: true } } })).violations.map((v) => `${v.id}: ${v.nodes[0].target}`));
    assert.deepEqual(found, [], state);
    await finish(page);
  }));
});

test('TC-DK-44 a contrast theme and less transparency', async () => {
  const page = await open('ru/', 1280, 860, { forcedColors: 'active' });
  await walk(page);
  const state = await page.evaluate(() => {
    const probe = document.createElement('p');
    probe.className = 'theme-probe';
    document.body.append(probe);
    const text = getComputedStyle(probe).color;
    return {
      titles: [...document.querySelectorAll('h1, h2, h3, .word')].filter((part) => getComputedStyle(part).color !== text).length,
      plates: [...document.querySelectorAll('h1, h2, .word')].filter((part) => getComputedStyle(part).forcedColorAdjust !== 'none').length,
      buttons: [...document.querySelectorAll('.btn, .project-link, .contact-link, .back-top')].filter((part) => getComputedStyle(part).borderTopStyle !== 'solid').length,
    };
  });
  assert.deepEqual(state, { titles: 0, plates: 0, buttons: 0 });
  await finish(page);
  const solid = await open('ru/', 1280, 860);
  await (await solid.context().newCDPSession(solid)).send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] });
  assert.equal(await solid.evaluate(() => [...document.querySelectorAll('body *')].filter((part) => getComputedStyle(part).backdropFilter !== 'none').length), 0);
  await finish(solid);
});

test('TC-DK-45 a small phone loads little and scrolls without extra work', async () => {
  const page = await open('ru/', 360, 740, { ...touch, deviceScaleFactor: 2 });
  await page.waitForTimeout(1500);
  const loaded = await page.evaluate(() => performance.getEntriesByType('resource').map((file) => [file.name.split('/').pop(), file.encodedBodySize]));
  const total = loaded.reduce((sum, file) => sum + file[1], 0) / 1000;
  assert.ok(total <= 300 && loaded.length <= 25, `${Math.round(total)} KB in ${loaded.length} files`);
  await walk(page);
  assert.deepEqual(await page.evaluate(() => {
    const line = document.querySelector('.scroll-progress span');
    return [line.getAnimations().map((animation) => animation.timeline.constructor.name), line.getAttribute('style'), new DOMMatrix(getComputedStyle(line).transform).a > 0.98];
  }), [['ScrollTimeline'], null, true]);
  const wide = await page.evaluate(() => [...document.images].filter((image) => /-?projects/.test(image.currentSrc) && !image.currentSrc.includes('-720')).map((image) => image.currentSrc));
  assert.deepEqual(wide, []);
  await finish(page);
});

test('TC-DK-46 a phone without a network shows the saved large pictures', async () => {
  const page = await open('ru/', 360, 740, { ...touch, deviceScaleFactor: 2, serviceWorkers: 'allow' });
  await saveSite(page);
  await page.context().setOffline(true);
  await page.goto(`${site.url}it/`);
  const missing = await page.evaluate(async () => {
    await Promise.allSettled([...document.images].map((image) => { image.loading = 'eager'; return image.decode(); }));
    return [...document.images].filter((image) => !image.naturalWidth).map((image) => image.currentSrc);
  });
  assert.deepEqual(missing, []);
  await page.context().close();
});

test('TC-DK-48 a slow phone answers a press at once', async () => {
  const page = await open('ru/', 360, 740, { ...touch, deviceScaleFactor: 2 });
  await page.evaluate(() => {
    window.answers = [];
    new PerformanceObserver((list) => list.getEntries().forEach((entry) => entry.interactionId && window.answers.push(entry.duration)))
      .observe({ type: 'event', durationThreshold: 16 });
  });
  await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const press = async (selector) => {
    const target = page.locator(selector).first();
    await target.scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    await page.evaluate(() => { window.answers.length = 0; });
    await target.tap();
    await page.waitForFunction(() => window.answers.length);
    await page.waitForTimeout(200);
    const time = await page.evaluate(() => Math.max(...window.answers));
    assert.ok(time <= 500, `${selector}: ${time} ms`);
  };
  await press('.quick-menu > summary');
  await press('.quick-menu > summary');
  await press('.command-open');
  await press('.command-close');
  await press('.tile-more > summary');
  await press('.shot-larger');
  await finish(page);
});

// Synthetic frame timestamps exercise animation policy independent of CI rendering hardware.
const strongClock = () => {
  const next = window.requestAnimationFrame.bind(window);
  let stamp = 0;
  let seen = -1;
  window.strongStep = 16;
  window.requestAnimationFrame = (act) => next((now) => {
    if (now !== seen) stamp += window.strongStep;
    seen = now;
    act(stamp);
  });
};
const extra = (page) => page.evaluate(() => performance.getEntriesByType('resource').filter((file) => file.name.includes('/assets/strong/')).length);

// a computer with these numbers; its graphics card and the time of a frame are pretended too
const computer = (cores, frame) => [([count, step]) => {
  Object.defineProperty(navigator, 'hardwareConcurrency', { value: count });
  Object.defineProperty(navigator, 'deviceMemory', { value: 8 });
  const { getContext } = HTMLCanvasElement.prototype;
  HTMLCanvasElement.prototype.getContext = function (kind, rules) {
    if (kind !== 'webgl') return getContext.call(this, kind, rules);
    if (this.className === 'hero-light') return null;
    return new Proxy({}, { get: (_, key) => {
      if (key === 'getProgramParameter') return () => true;
      if (key === 'getAttribLocation') return () => 0;
      if (key === 'getExtension') return () => null;
      if (key === 'isContextLost') return () => false;
      if (String(key).startsWith('create')) return () => ({});
      return () => {};
    } });
  };
  const next = window.requestAnimationFrame.bind(window);
  let time = 0;
  let seen = 0;
  let frameNumber = 0;
  window.requestAnimationFrame = (act) => next((now) => {
    if (now !== seen) time += Array.isArray(step) ? step[frameNumber++ % step.length] : step;
    seen = now;
    act(time);
  });
}, [cores, frame]];

test('TC-DK-49 only a strong computer downloads the extra effects', async () => {
  const cases = [
    [2, { strong: '', init: computer(8, 16) }],
    [0, { strong: '', init: computer(4, 16) }],
    [0, { strong: '', init: computer(8, 33) }],
    [0, { strong: '', init: computer(8, [16, 16, 16, 16, 70]) }],
    [0, { width: 390, ...touch }],
    [0, { reducedMotion: 'reduce' }],
    [0, { contrast: 'more' }],
    [0, { weak: true, init: [() => sessionStorage.setItem('portfolio-light', 'on')] }],
  ];
  // Run eligibility fixtures separately: a group of simultaneous tabs would test the CI host, not the policy.
  for (const [i, [files, { width = 1440, strong = 'on', ...options }]] of cases.entries()) {
    const page = await open('ru/', width, 900, { strong, ...options });
    if (files) await page.waitForSelector('.sparks', { state: 'attached', timeout: 20000 });
    else await page.waitForTimeout(5000);
    assert.equal(await extra(page), files, `case ${i + 1}`);
    assert.equal(await page.locator('.embers, .sparks').count(), files, `case ${i + 1}`);
    await finish(page);
  }
});

test('TC-DK-50 the effects of a strong computer answer to the mouse and stop', async () => {
  const page = await open('ru/', 1440, 900, { strong: 'on', bypassCSP: true, init: [strongClock] });
  await page.waitForFunction(() => document.documentElement.classList.contains('is-strong'));
  const turn = (selector) => page.locator(selector).evaluate((part) => Number(getComputedStyle(part).getPropertyValue('--turn-y')));
  await page.mouse.move(500, 300);
  await page.mouse.move(1300, 500, { steps: 8 });
  await page.waitForTimeout(700);
  assert.ok(await turn('.hero-visual') > 0.5, 'the panel does not turn');
  // the mouse turns over the screens of a large tile, so it stays straight
  const large = page.locator('.tile-a');
  await large.evaluate((part) => scrollTo({ top: part.getBoundingClientRect().top + scrollY - 150, behavior: 'instant' }));
  await page.waitForTimeout(900);
  const area = await large.boundingBox();
  await page.mouse.move(area.x + area.width * 0.9, area.y + 60, { steps: 6 });
  await page.waitForTimeout(500);
  assert.ok(await large.evaluate((part) => new DOMMatrix(getComputedStyle(part).transform).is2D && getComputedStyle(part.querySelector('.shots')).translate === 'none'), 'a large tile leans');
  const tile = page.locator('#project-binario');
  await tile.evaluate((part) => scrollTo({ top: part.getBoundingClientRect().top + scrollY - 150, behavior: 'instant' }));
  await page.waitForTimeout(900);
  const box = await tile.boundingBox();
  await page.mouse.move(box.x + 20, box.y + 40, { steps: 4 });
  await page.waitForTimeout(500);
  assert.ok(await turn('#project-binario') < -0.5 && !await tile.evaluate((part) => new DOMMatrix(getComputedStyle(part).transform).is2D), 'the tile does not lean');
  // the sparks lie over the page and catch no press
  await tile.locator('summary').click();
  await page.waitForTimeout(600);
  assert.equal(await tile.evaluate((part) => getComputedStyle(part).transform), 'none', 'an open tile leans');
  assert.ok(await tile.locator('details').evaluate((part) => part.open));
  await page.mouse.move(5, 5);
  await page.waitForTimeout(500);
  assert.equal(await turn('#project-binario'), 0, 'the tile does not return');
  await page.addScriptTag({ path: axe });
  assert.deepEqual(await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations.map((rule) => rule.id)), []);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  const button = page.locator('.motion-toggle');
  const isStrong = () => page.evaluate(() => document.documentElement.classList.contains('is-strong'));
  await button.click();
  assert.ok(!await isStrong());
  await button.click();
  assert.ok(await isStrong());
  await finish(page);
});

test('TC-DK-51 a computer that became slow loses the extra effects', async () => {
  const page = await open('ru/', 1440, 900, { strong: 'on', init: [strongClock] });
  await page.waitForFunction(() => document.documentElement.classList.contains('is-strong'));
  await page.evaluate(() => { window.strongStep = 45; });
  await page.waitForFunction(() => !document.documentElement.classList.contains('is-strong'), null, { timeout: 30000 });
  assert.equal(await page.locator('.embers, .sparks').count(), 0);
  await page.reload();
  await page.waitForTimeout(1500);
  assert.equal(await page.locator('.embers, .sparks').count(), 0);
  await finish(page);
});

// Hero-only simulated GPU and frame timestamps keep the policy test independent of CI hardware.
const heroComputer = () => {
  window.heroDraws = 0;
  window.heroContexts = 0;
  window.heroStep = 16;
  window.heroHidden = false;
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.heroHidden });
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, rules) {
    if (this.className !== 'hero-light') return getContext.call(this, kind, rules);
    window.heroContexts++;
    return new Proxy({}, { get: (_, key) => {
      if (key === 'getShaderParameter' || key === 'getProgramParameter') return () => true;
      if (key === 'getAttribLocation') return () => 0;
      if (key === 'isContextLost') return () => false;
      if (key === 'getExtension') return () => null;
      if (key === 'drawArrays') return () => { window.heroDraws++; };
      if (String(key).startsWith('create')) return () => ({});
      return () => {};
    } });
  };
  const next = window.requestAnimationFrame.bind(window);
  let stamp = 0;
  let seen = -1;
  window.requestAnimationFrame = (act) => next((now) => {
    if (now !== seen) stamp += window.heroStep;
    seen = now;
    act(stamp);
  });
};

test('TC-DK-52 hero quality adapts to frame tails and safely falls back', async () => {
  const page = await open('ru/', 1440, 900, { init: [heroComputer] });
  const size = () => page.evaluate(() => { const canvas = document.querySelector('.hero-light'); return canvas ? canvas.width * canvas.height : 0; });
  await page.waitForSelector('.hero-light.is-on', { state: 'attached' });
  assert.ok(await size() > 24000 && await size() <= 72000);
  await page.waitForFunction(() => window.heroDraws > 2);
  await page.evaluate(() => { window.heroStep = 45; });
  await page.waitForFunction(() => { const c = document.querySelector('.hero-light'); return c && c.width * c.height <= 24000; });
  await page.evaluate(() => { window.heroStep = 16; });
  assert.ok(await size() > 0);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForTimeout(100);
  assert.ok(await size() > 0 && await size() <= 24000);
  await page.evaluate(() => { window.heroStep = 160; });
  await page.waitForFunction(() => !document.querySelector('.hero-light'));
  const draws = await page.evaluate(() => window.heroDraws);
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.heroDraws), draws);
  assert.ok(await page.locator('.hero h1').isVisible());
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains('is-light')), false);
  await finish(page);
});

test('TC-DK-53 hero lifecycle stops offscreen/hidden and respects motion, resize and context loss', async () => {
  const page = await open('it/', 1440, 900, { init: [heroComputer] });
  const count = () => page.evaluate(() => window.heroDraws);
  const stops = async () => { await page.waitForTimeout(150); const before = await count(); await page.waitForTimeout(250); assert.equal(await count(), before); };
  await page.waitForFunction(() => window.heroDraws > 2);
  await page.evaluate(() => scrollTo({ top: document.querySelector('#stack').offsetTop, behavior: 'instant' }));
  await stops();
  let before = await count();
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForFunction((n) => window.heroDraws > n, before);
  await page.evaluate(() => { window.heroHidden = true; document.dispatchEvent(new Event('visibilitychange')); });
  await stops();
  before = await count();
  await page.evaluate(() => { window.heroHidden = false; document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForFunction((n) => window.heroDraws > n, before);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  await page.waitForFunction(() => !document.querySelector('.hero-light'));
  await stops();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForSelector('.hero-light.is-on', { state: 'attached' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => !document.querySelector('.hero-light'));
  await stops();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForSelector('.hero-light.is-on', { state: 'attached' });
  await page.evaluate(() => { document.documentElement.classList.add('motion-off'); document.dispatchEvent(new Event('motionchange')); });
  await page.waitForFunction(() => !document.querySelector('.hero-light'));
  await page.evaluate(() => { document.documentElement.classList.remove('motion-off'); document.dispatchEvent(new Event('motionchange')); });
  await page.waitForSelector('.hero-light.is-on', { state: 'attached' });
  await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await stops();
  await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await page.waitForSelector('.hero-light.is-on', { state: 'attached' });
  await page.locator('.hero-light').evaluate(c => c.dispatchEvent(new Event('webglcontextlost')));
  await page.waitForFunction(() => !document.querySelector('.hero-light'));
  await stops();
  await finish(page);
});

test('TC-DK-54 hero starts only for eligible desktop, static gradient remains in every locale', async () => {
  for (const [locale, width, options] of [['', 320, touch], ['ru/', 390, touch], ['it/', 1180, touch], ['de/', 1440, { reducedMotion: 'reduce' }], ['', 1440, { contrast: 'more' }], ['ru/', 1440, { weak: true }]]) {
    const page = await open(locale, width, 900, { ...options, init: [heroComputer] });
    if (options.weak) await page.evaluate(() => { document.documentElement.classList.add('is-light'); document.dispatchEvent(new Event('motionchange')); });
    await page.waitForTimeout(200);
    assert.equal(await page.locator('.hero-light').count(), 0);
    if (!options.weak) assert.equal(await page.evaluate(() => window.heroContexts), 0);
    assert.ok(await page.locator('.hero h1').isVisible());
    if (options.contrast !== 'more') assert.notEqual(await page.locator('body').evaluate(e => getComputedStyle(e).backgroundImage), 'none');
    await finish(page);
  }
});

// Track actual canvas submissions in a deterministic browser fixture instead of comparing GPU speed in CI.
const particleComputer = () => {
  const next = window.requestAnimationFrame.bind(window);
  let stamp = 0, seen = -1;
  window.strongStep = 16;
  window.particleOps = { sparks: { draw: 0, clear: 0 }, embers: { draw: 0, clear: 0 } };
  window.particleHidden = false;
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.particleHidden });
  window.requestAnimationFrame = (act) => next((now) => {
    if (now !== seen) stamp += window.strongStep;
    seen = now;
    act(stamp);
  });
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, rules) {
    if (this.className === 'hero-light') return null;
    const ops = window.particleOps[this.className];
    if (!ops) return getContext.call(this, kind, rules);
    return new Proxy({}, { get: (_, key) => {
      if (key === 'getProgramParameter') return () => true;
      if (key === 'getAttribLocation') return () => 0;
      if (key === 'getExtension') return () => null;
      if (key === 'isContextLost') return () => false;
      if (key === 'drawArrays') return () => { ops.draw++; };
      if (key === 'clear') return () => { ops.clear++; };
      if (String(key).startsWith('create')) return () => ({});
      return () => {};
    } });
  };
};

test('TC-DK-55 particle canvas budgets, empty frames and active quality tails', async () => {
  const page = await open('ru/', 1920, 1080, { strong: 'on', init: [particleComputer], deviceScaleFactor: 2 });
  const sizes = () => page.evaluate(() => [...document.querySelectorAll('.embers,.sparks')].map(c => c.width * c.height));
  await page.waitForFunction(() => window.particleOps.embers.draw > 2);
  assert.ok((await sizes()).every(n => n > 160000 && n <= 450000));
  assert.deepEqual(await page.evaluate(() => window.particleOps.sparks), { draw: 0, clear: 0 }, 'empty sparks never clear the full canvas');
  await page.mouse.click(100, 333);
  await page.waitForFunction(() => window.particleOps.sparks.draw > 1);
  await page.waitForFunction(() => window.particleOps.sparks.clear > window.particleOps.sparks.draw);
  const sparksBefore = await page.evaluate(() => window.particleOps.sparks);
  await page.waitForTimeout(400);
  assert.deepEqual(await page.evaluate(() => window.particleOps.sparks), sparksBefore, 'expired sparks need no more submissions');
  await page.evaluate(() => { window.strongStep = 45; });
  await page.waitForFunction(() => { const c = document.querySelector('.embers'); return c && c.width * c.height <= 160000; });
  await page.evaluate(() => { window.strongStep = 16; });
  assert.equal((await sizes()).length, 2);
  assert.ok((await sizes()).every(n => n <= 160000));
  await page.evaluate(() => { window.strongStep = 160; });
  await page.waitForFunction(() => !document.querySelector('.embers,.sparks'));
  assert.equal(await page.evaluate(() => sessionStorage.getItem('portfolio-strong')), 'off');
  assert.ok(await page.locator('.hero h1').isVisible());
  await finish(page);
});

test('TC-DK-56 strong particle lifecycle stops hidden, offscreen and ineligible rendering', async () => {
  const page = await open('de/', 1440, 900, { strong: 'on', init: [particleComputer] });
  const draws = () => page.evaluate(() => window.particleOps.embers.draw + window.particleOps.sparks.draw);
  const stops = async () => { await page.waitForTimeout(150); const before = await draws(); await page.waitForTimeout(300); assert.equal(await draws(), before); };
  await page.waitForFunction(() => window.particleOps.embers.draw > 2);
  await page.evaluate(() => scrollTo({ top: document.querySelector('#stack').offsetTop, behavior: 'instant' }));
  await stops();
  let before = await draws();
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForFunction((n) => window.particleOps.embers.draw + window.particleOps.sparks.draw > n, before);
  await page.evaluate(() => { window.particleHidden = true; document.dispatchEvent(new Event('visibilitychange')); });
  await stops();
  before = await draws();
  await page.evaluate(() => { window.particleHidden = false; document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForFunction((n) => window.particleOps.embers.draw + window.particleOps.sparks.draw > n, before);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  await page.waitForFunction(() => !document.querySelector('.embers,.sparks'));
  await stops();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForSelector('.embers', { state: 'attached' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => !document.querySelector('.embers,.sparks'));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForSelector('.embers', { state: 'attached' });
  await page.locator('.embers').evaluate(c => c.dispatchEvent(new Event('webglcontextlost')));
  await page.waitForFunction(() => !document.querySelector('.embers,.sparks'));
  await stops();
  await finish(page);
});

test('TC-DK-57 cinema triggers run only near the showcase; returning and hiding do not collapse layout', async () => {
  const page = await open('ru/', 1440, 900);
  await page.waitForFunction(() => window.lenis);
  const measure = () => page.evaluate(async () => {
    const { ScrollTrigger } = await import('../assets/vendor/gsap-3.15.1/gsap-scrolltrigger.js');
    const stories = [...document.querySelectorAll('.showcase .case')];
    return { enabled: ScrollTrigger.getAll().filter(t => t.enabled).map(t => stories.indexOf(t.trigger.closest('.case'))),
      total: ScrollTrigger.getAll().length, cinema: document.querySelector('.showcase').classList.contains('is-cinema'),
      height: document.querySelector('.showcase').offsetHeight, y: scrollY };
  });
  const scripts = await page.evaluate(() => performance.getEntriesByType('resource').filter(r => r.name.includes('/gsap-')).length);
  assert.equal(scripts, 0, 'cinema must remain lazy');
  await page.locator('.showcase .case').first().evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForFunction(() => document.querySelector('.showcase').classList.contains('is-cinema'));
  await page.waitForTimeout(300);
  const active = await measure();
  assert.ok(active.total > 0 && active.enabled.length > 0 && active.enabled.length === active.total, JSON.stringify(active));
  await page.evaluate(() => scrollTo({ top: document.querySelector('#stack').offsetTop + 500, behavior: 'instant' }));
  await page.waitForTimeout(400);
  const far = await measure();
  assert.ok(far.cinema);
  assert.equal(far.height, active.height, 'pausing must not collapse story layout');
  assert.equal(far.enabled.length, 0, JSON.stringify(far));
  await page.locator('.showcase .case').last().evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(400);
  assert.ok((await measure()).enabled.length > 0);
  // Simulate the visibility event without changing the browser real display surface.
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(200);
  assert.equal((await measure()).enabled.length, 0);
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains('lenis')), false);
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForFunction(() => document.documentElement.classList.contains('lenis'));
  assert.ok((await measure()).enabled.length > 0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => !document.querySelector('.showcase').classList.contains('is-cinema'));
  assert.equal((await measure()).total, 0);
  assert.ok(await page.locator('.showcase .case .shots').first().isVisible());
  await finish(page);
});

test('TC-DK-58 pointer bursts coalesce and still mode abandons queued decoration', async () => {
  const page = await open('it/', 1440, 900);
  const burst = () => page.evaluate(() => new Promise(resolve => {
    const glow = document.querySelector('.cursor-glow');
    let writes = 0;
    const watch = new MutationObserver(list => { writes += list.length; });
    watch.observe(glow, { attributes: true, attributeFilter: ['style'] });
    for (let i = 0; i < 100; i++) window.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX: 400 + i, clientY: 300 + i }));
    requestAnimationFrame(() => requestAnimationFrame(() => {
      watch.disconnect(); resolve({ writes, x: glow.style.getPropertyValue('--x'), y: glow.style.getPropertyValue('--y') });
    }));
  }));
  const normal = await burst();
  assert.ok(normal.writes <= 2 && normal.x === '499px' && normal.y === '399px', JSON.stringify(normal));
  await page.evaluate(() => { document.documentElement.classList.add('motion-off'); document.dispatchEvent(new Event('motionchange')); });
  assert.equal((await burst()).writes, 0);
  await finish(page);
});
