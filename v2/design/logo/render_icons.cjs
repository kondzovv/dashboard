const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const fs = require('fs');
const K = '/home/user/dashboard/v2/design/logo/kit/', P = '/home/user/dashboard/v2/public/';
const jobs = [['icon-tile.svg', 192, 'icon-192.png'], ['icon-tile.svg', 512, 'icon-512.png'], ['maskable.svg', 512, 'icon-512-maskable.png'],
  ['apple-touch.svg', 180, 'apple-touch-icon-v2.png'], ['favicon.svg', 32, 'favicon-32.png']];
(async () => {
  const b = await chromium.launch();
  for (const [src, size, out] of jobs) {
    const p = await b.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    const svg = fs.readFileSync(K + src, 'utf8').replace('<svg ', `<svg width="${size}" height="${size}" `);
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await p.screenshot({ path: P + out, omitBackground: !/apple|maskable/.test(out), clip: { x: 0, y: 0, width: size, height: size } });
    await p.close();
  }
  await b.close();
})();
