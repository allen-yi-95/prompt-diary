const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const out = path.resolve(process.env.DIARY_PREVIEW || 'preview');
const url = pathToFileURL(path.join(out, 'index.html')).href;
const screenshot = (p, name) =>
  p.screenshot({ path: path.join(out, name + '.png'), animations: 'disabled' });
const errors = [];
(async () => {
  await require('./check-ui.cjs')();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  try {
    const p = await browser.newPage({
      viewport: { width: 1440, height: 940 },
      reducedMotion: 'reduce',
      offline: true,
    });
    p.setDefaultTimeout(4000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 140));
    });
    await p.goto(url);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(180);
    await screenshot(p, 'desktop');
    for (let i = 1; i <= 3; i++) {
      await p.locator('#next').click();
      await screenshot(p, 'chapter-' + (i + 1));
    }
    await p.locator('#tabs button').first().click();
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForTimeout(180);
    await screenshot(p, 'mobile');
    await p.locator('#next').click();
    await screenshot(p, 'mobile-calendar');
    assert.equal(await p.locator('[data-day]').count(), 365);
    await p.getByRole('button', { name: '放大10月' }).click();
    await screenshot(p, 'month');
    assert.match(await p.locator('#dateNote').innerText(), /126/);
    await p.locator('#peakLink').click();
    assert.equal(await p.locator('.tearoff b').innerText(), '18');
    await p.keyboard.press('ArrowRight');
    await screenshot(p, 'mobile-story');
    await p.locator('#tabs button').last().click();
    await p.fill('#memo', '这句留在手帐里 2468');
    const noteDownload = p.waitForEvent('download');
    await p.locator('#saveMemo').click();
    const note = await noteDownload;
    assert.match(require('node:fs').readFileSync(await note.path(), 'utf8'), /2468/);
    await p.locator('#memo').focus();
    await p.keyboard.press('ArrowLeft');
    assert.equal(await p.locator('#memo').count(), 1);
    await p.locator('#next').click();
    await p.locator('#makeCard').click();
    await p.waitForSelector('#save[href]');
    await p.locator('#poster').evaluate((img) => img.decode());
    await screenshot(p, 'mobile-share');
    const cards = [];
    for (const i of [0, 1, 2]) {
      await p.locator('.choices button').nth(i).click();
      await p.waitForSelector('#save[href]');
      const imgSize = await p.locator('#poster').evaluate(async (img) => {
        await img.decode();
        return [img.naturalWidth, img.naturalHeight];
      });
      assert.deepEqual(imgSize, [1080, 1440]);
      const download = p.waitForEvent('download');
      await p.locator('#save').click();
      const file = await download;
      const savePath = path.join(out, file.suggestedFilename());
      await file.saveAs(savePath);
      cards.push(savePath);
    }
    assert.equal(new Set(cards).size, 3);
    await p.keyboard.press('Escape');
    await p.locator('#prev').click();
    assert.equal(await p.inputValue('#memo'), '这句留在手帐里 2468');
    await p.locator('#about').click();
    await p.keyboard.press('Escape');
    await p.locator('#tabs button').first().click();
    await p.locator('.startReading').click();
    assert.equal(await p.locator('#calendar').count(), 1);
    await p.setViewportSize({ width: 1280, height: 720 });
    await p.waitForTimeout(160);
    await screenshot(p, 'laptop');
    await p.locator('.sticky').click();
    assert.equal(await p.locator('.timeline').count(), 1);
    await p.locator('#shareButton').click();
    await p.waitForSelector('#save[href]');
    await p.locator('#poster').evaluate((img) => img.decode());
    await screenshot(p, 'share');
    await p.keyboard.press('Escape');
    await p.keyboard.press('ArrowRight');
    await p.locator('.chart button').nth(10).click();
    assert.match(await p.locator('.readout').innerText(), /318/);
    const open = async (name) => {
      await p.goto(pathToFileURL(path.join(out, name + '.html')).href);
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(130);
    };
    await p.setViewportSize({ width: 1440, height: 940 });
    await open('en');
    await screenshot(p, 'desktop-en');
    for (let i = 0; i < 3; i++) {
      await p.locator('#shareButton').click();
      await p.waitForSelector('#save[href]');
      await p.locator('#poster').evaluate((img) => img.decode());
      const download = p.waitForEvent('download');
      await p.locator('#save').click();
      const file = await download;
      await file.saveAs(path.join(out, 'en-' + file.suggestedFilename()));
      await p.keyboard.press('Escape');
      await p.locator('#next').click();
      await screenshot(p, 'chapter-en-' + (i + 2));
    }
    for (const lang of ['fixture', 'fixture-en']) {
      await open(lang);
      assert.equal(await p.locator('[data-day]').count(), 366);
      assert.equal(await p.locator('.partners').innerText(), 'Claude Code');
      await p.locator('.sticky').click();
      assert.equal(await p.locator('.tearoff b').innerText(), '29');
      assert.equal(await p.locator('.personal time').first().innerText(), '08:12');
      await screenshot(p, lang);
      await p.fill('#memory', 'private text');
      await p.locator('#next').click();
      assert.match(await p.locator('.clock').innerText(), /08:00/);
      await p.locator('#shareButton').click();
      await p.waitForSelector('#save[href]');
      await p.locator('#poster').evaluate((img) => img.decode());
      await p.keyboard.press('Escape');
    }
    console.log('365 days, month navigation, letter, PNG download, desktop and mobile controls OK');
    console.log(errors);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
