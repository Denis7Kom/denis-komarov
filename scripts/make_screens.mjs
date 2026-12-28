// Pictures of the site for the installation window (UC-DK-06, 1):
// cd tests && npm install && node ../scripts/make_screens.mjs
// Run it again when the look of the first screen, the projects or the terminal changes.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const require = createRequire(pathToFileURL(`${process.cwd()}/`));
const { chromium } = require('playwright-core');
const { serve } = await import('../tests/server.mjs');

const folder = new URL('../assets/screens/', import.meta.url);
await mkdir(folder, { recursive: true });
const site = await serve();
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const kinds = {
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  wide: { viewport: { width: 1280, height: 800 } },
};
for (const lang of ['en', 'ru', 'it', 'de']) {
  for (const [kind, options] of Object.entries(kinds)) {
    const page = await browser.newPage({ ...options, reducedMotion: 'reduce' });
    await page.goto(site.url + (lang === 'en' ? '' : `${lang}/`));
    for (const [number, place] of [[1, null], [2, '#work'], [3, '#terminal']]) {
      if (kind === 'wide' && number === 3) break;
      if (place) await page.locator(place).evaluate((part) => part.scrollIntoView({ block: 'start' }));
      // the signature in the header is drawn in about 3 seconds
      await page.waitForTimeout(place ? 700 : 3500);
      const { data } = await (await page.context().newCDPSession(page)).send('Page.captureScreenshot', { format: 'webp', quality: 72 });
      await writeFile(new URL(`${lang}-${kind}-${number}.webp`, folder), Buffer.from(data, 'base64'));
    }
    await page.context().close();
  }
}
await browser.close();
site.close();
