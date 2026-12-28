// TC-DK-06: Lighthouse, the middle of three runs. Limits are below the measured values (100 / 0 ms / 0), because CI machines differ
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { promisify } from 'node:util';
import { serve } from './server.mjs';

const LIMITS = { score: 90, shift: 0.05 };
const cli = createRequire(import.meta.url).resolve('lighthouse/cli/index.js');
const site = await serve();
let failed = false;
for (const [name, options] of [['phone', []], ['computer', ['--preset=desktop']]]) {
  const runs = [];
  for (let i = 0; i < 3; i += 1) {
    const { stdout } = await promisify(execFile)(process.execPath, [cli, `${site.url}ru/`, '--only-categories=performance', '--output=json', '--quiet', '--chrome-flags=--headless=new --no-sandbox', ...options], { maxBuffer: 1e8 });
    const { categories, audits } = JSON.parse(stdout);
    runs.push({ score: Math.round(categories.performance.score * 100), paint: Math.round(audits['largest-contentful-paint'].numericValue), blocking: Math.round(audits['total-blocking-time'].numericValue), shift: audits['cumulative-layout-shift'].numericValue });
  }
  const middle = runs.sort((a, b) => a.score - b.score)[1];
  const good = middle.score >= LIMITS.score && middle.shift <= LIMITS.shift;
  failed ||= !good;
  console.log(`${good ? 'ok' : 'FAILED'} ${name}: score ${middle.score}, largest paint ${middle.paint} ms, blocking ${middle.blocking} ms, shift ${middle.shift.toFixed(3)}`);
}
site.close();
process.exitCode = failed ? 1 : 0;
