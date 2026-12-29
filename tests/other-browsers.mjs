// TC-DK-47: the page in Firefox and Safari, through the standard WebDriver protocol, without new packages
// node other-browsers.mjs firefox | safari | webkit     (geckodriver, safaridriver or WebKitWebDriver must be on the machine)
import { spawn } from 'node:child_process';
import { serve } from './server.mjs';

const kinds = {
  firefox: { command: process.env.GECKODRIVER || 'geckodriver', args: ['--port', '4555'], asks: { browserName: 'firefox', 'moz:firefoxOptions': { args: ['-headless'], ...(process.env.FIREFOX && { binary: process.env.FIREFOX }) } } },
  safari: { command: 'safaridriver', args: ['--port', '4555'], asks: { browserName: 'safari' } },
  webkit: { command: 'WebKitWebDriver', args: ['--port=4555'], asks: { 'webkitgtk:browserOptions': { binary: process.env.MINIBROWSER, args: ['--automation'] } } },
};
const kind = kinds[process.argv[2]];
if (!kind) throw new Error('Name the browser: firefox, safari or webkit');

// runs in the page
async function look(strong) {
  const wait = (time) => new Promise((resolve) => { setTimeout(resolve, time); });
  const until = async (check) => { for (let i = 0; i < 40 && !check(); i += 1) await wait(100); return Boolean(check()); };
  const one = (selector) => document.querySelector(selector);
  const problems = [];
  const expect = (good, text) => { if (!good) problems.push(text); };
  document.documentElement.style.scrollBehavior = 'auto';
  for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.7) {
    scrollTo(0, y);
    await wait(60);
  }
  await wait(1200);
  expect(document.documentElement.scrollWidth <= document.documentElement.clientWidth, 'the page moves sideways');
  const outside = [...document.querySelectorAll('main *')].filter((part) => {
    const box = part.getBoundingClientRect();
    return box.width > 1 && box.right > innerWidth + 2 && !part.closest('[aria-hidden="true"], .shots, .marquee-wrap, svg');
  });
  expect(!outside.length, `outside the screen: ${outside.slice(0, 3).map((part) => part.className || part.tagName)}`);
  expect(![...document.querySelectorAll('.reveal')].some((part) => getComputedStyle(part).opacity < 0.99), 'hidden blocks');
  expect(![...document.images].some((image) => image.complete && !image.naturalWidth), 'broken pictures');
  expect(new DOMMatrix(getComputedStyle(one('.scroll-progress span')).transform).a > 0.9, 'the progress line stands');

  const tile = one('.tile-more');
  const next = () => tile.closest('.tile').nextElementSibling.offsetTop;
  const place = next();
  tile.querySelector('summary').click();
  expect(await until(() => tile.open && tile.querySelector('.tile-panel').getBoundingClientRect().height > 40), 'a tile does not open');
  expect(next() === place, 'an open tile moves the next one');
  tile.open = false;

  one('.command-open').click();
  const query = one('.command-query');
  query.value = 'python';
  query.dispatchEvent(new Event('input'));
  expect(one('.command-dialog').open && document.querySelectorAll('.command-result').length > 1, 'the search finds nothing');
  one('.command-close').click();
  expect(!one('.command-dialog').open, 'the search does not close');

  one('.console').scrollIntoView();
  const before = one('.console-log').textContent.length;
  one('.console-keys button').click();
  expect(await until(() => one('.console-log').textContent.length > before + 50), 'the terminal is silent');

  one('.shot-larger').click();
  expect(await until(() => one('.viewer')?.open && one('.viewer img').naturalWidth > 900), 'no larger screen');
  one('.viewer').close();

  if (innerWidth >= 1100) {
    one('#stack').scrollIntoView();
    expect(await until(() => document.querySelectorAll('.tech-map svg g').length > 30), 'no technology map');
  }
  one('a[href="#contact"]').click();
  expect(await until(() => Math.abs(one('#contact').getBoundingClientRect().top) < innerHeight), 'the link to «Contact» does not work');
  let note = strong ? 'effects' : '';
  if (strong && !await until(() => document.querySelector('.sparks'))) {
    // the settings of the machine may forbid the effects (UC-DK-11, alternatives); then their absence is right
    const forbids = ['(prefers-reduced-motion: reduce)', '(prefers-contrast: more)', '(prefers-reduced-transparency: reduce)', 'not all and (hover: hover) and (pointer: fine)', '(max-width: 999px)']
      .filter((rule) => matchMedia(rule).matches);
    if (!document.createElement('canvas').getContext('webgl')) forbids.push('no WebGL');
    expect(forbids.length, `no effects, page classes: ${document.documentElement.className}`);
    note = `without effects because of ${forbids.join(', ')}`;
  }
  return { problems, note };
}

const site = await serve();
const driver = spawn(kind.command, kind.args, { stdio: 'ignore' });
driver.on('error', (error) => { console.log(`FAILED ${error.message}`); process.exit(1); });
async function call(method, path, body) {
  const response = await fetch(`http://127.0.0.1:4555${path}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  const { value } = await response.json();
  if (value?.error) throw new Error(`${path}: ${value.error} ${value.message}`);
  return value;
}
let session = '';
let failed = false;
try {
  for (let i = 0; i < 50 && !await call('GET', '/status').catch(() => null); i += 1) await new Promise((resolve) => { setTimeout(resolve, 200); });
  const { sessionId, capabilities } = await call('POST', '/session', { capabilities: { alwaysMatch: kind.asks } });
  session = `/session/${sessionId}`;
  console.log(capabilities.browserName, capabilities.browserVersion);
  await call('POST', `${session}/timeouts`, { script: 60000 });
  for (const [width, language, strong] of [[1280, ''], [1280, 'ru/'], [1280, 'it/'], [1280, 'de/'], [600, 'ru/'], [1280, 'ru/', 'effects']]) {
    await call('POST', `${session}/window/rect`, { width, height: 860 });
    await call('POST', `${session}/url`, { url: site.url + language });
    if (strong) {
      // the effects of a strong computer, without the measurement (UC-DK-11)
      await call('POST', `${session}/execute/sync`, { script: "sessionStorage.setItem('portfolio-strong', 'on');sessionStorage.setItem('portfolio-light', 'off')", args: [] });
      await call('POST', `${session}/refresh`, {});
    }
    const { problems, note } = await call('POST', `${session}/execute/async`, {
      script: `const done = arguments[arguments.length - 1]; (${look})(${Boolean(strong)}).then(done, (error) => done({ problems: [String(error)], note: '' }));`, args: [],
    });
    failed ||= problems.length > 0;
    console.log(problems.length ? 'FAILED' : 'ok', width, language || 'en', note, problems.join('; '));
  }
} catch (error) {
  failed = true;
  console.log('FAILED', error.message);
} finally {
  if (session) await call('DELETE', session).catch(() => {});
  driver.kill();
  site.close();
}
process.exit(failed ? 1 : 0);
