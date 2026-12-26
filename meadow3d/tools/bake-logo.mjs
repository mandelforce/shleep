// Saves the logo (tools/logo.html) in every size: logo/. Serve meadow3d/ on :8173 (or set PORT), then: node tools/bake-logo.mjs
import { createRequire } from 'module';
import { writeFileSync } from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
try {
  const p = await b.newPage();
  await p.goto(`http://localhost:${process.env.PORT || 8173}/tools/logo.html`);
  await p.waitForFunction('window.ready', null, { timeout: 30000 });
  for (const [name, o] of Object.entries({
    logo: { round: true },
    sheep: { bare: true }, // on nothing, for any background
    // for the title screen
    'title-word': { bare: 'word', trim: 900 },
    'title-leap': { bare: 'leap', trim: 520 },
    'title-lie': { bare: true, trim: 440 },
    'title-nap': { bare: 'nap', trim: 440 },
    'icon-512': { size: 512 },
    'icon-192': { size: 192 },
    'icon-180': { size: 180 }, // phones round the corners themselves
    'icon-64': { size: 64, round: true, close: true },
  }))
    writeFileSync(
      new URL(`../logo/${name}.${o.trim ? 'webp' : 'png'}`, import.meta.url),
      Buffer.from((await p.evaluate((o) => window.draw(o), o)).split(',')[1], 'base64'),
    );
} finally {
  await b.close();
}
