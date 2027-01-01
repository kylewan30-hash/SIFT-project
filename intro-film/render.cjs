// Renders the film. Needs Playwright with Chromium, and ffmpeg.
//   node render.cjs out.mp4              the whole film
//   node render.cjs folder 30 75 110     single frames as PNG files
const { chromium } = require('playwright');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const [out, ...picked] = process.argv.slice(2);
const movie = !picked.length;
const frames = movie ? Array.from({ length: 450 }, (_, i) => i) : picked.map(Number);
const folder = movie ? fs.mkdtempSync(path.join(os.tmpdir(), 'film-')) : out;
(async () => {
  fs.mkdirSync(folder, { recursive: true });
  const queue = [...frames];
  await Promise.all(Array.from({ length: Math.min(4, frames.length) }, async () => {
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    page.on('pageerror', error => { console.error(error); process.exitCode = 1; });
    await page.goto('file://' + path.join(__dirname, 'film.html') + '?still');
    await page.evaluate(() => window.ready);
    for (let frame; (frame = queue.shift()) !== undefined;) {
      await page.evaluate(f => window.seek(f), frame);
      await page.screenshot({ path: path.join(folder, `${String(frame).padStart(4, '0')}.png`) });
    }
    await browser.close();
  }));
  if (!movie) return;
  const result = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(folder, '%04d.png'),
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', out], { stdio: 'inherit' });
  fs.rmSync(folder, { recursive: true });
  process.exitCode = result.status;
})();
