import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { AxeBuilder } from '@axe-core/playwright';
import { names, page as render, schemaOf } from '../scripts/render.mjs';

let browser;
before(async () => { browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' }); });
after(() => browser?.close());

const open = async (t, options = {}, overrides) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', ...options });
  t.after(() => context.close());
  const page = await context.newPage();
  await page.setContent(await render(overrides));
  return page;
};
const slider = (page) => page.getByRole('slider', { name: 'Height in centimetres' });
const shown = (page) => page.locator('[data-size]:visible');

for (const [label, viewport] of [['desktop', { width: 1280, height: 900 }], ['320px phone', { width: 320, height: 640 }]]) {
  test(`axe finds no problems: ${label}`, async (t) => {
    const page = await open(t, { viewport });
    for (const summary of await page.locator('summary').all()) await summary.click();
    const { violations } = await new AxeBuilder({ page }).analyze();
    assert.deepEqual(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`), []);
    const spill = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(spill <= 0, `page scrolls sideways by ${spill}px`);
  });
}

for (const background of ['#ffffff', '#000000', '#777777', '#a23b22', '#ffc845']) {
  test(`slider text stays readable on ${background}`, async (t) => {
    const page = await open(t, {}, { 'acs-size-slider': { background } });
    const { violations, incomplete } = await new AxeBuilder({ page }).include('.acs-size').withRules('color-contrast').analyze();
    assert.equal(violations.length, 0);
    assert.equal(incomplete.length, 0);
  });
}

test('slider works from the keyboard and tells screen readers the size', async (t) => {
  const page = await open(t);
  await slider(page).focus();
  assert.equal(await slider(page).getAttribute('aria-valuetext'), '104 centimetres, Size M');
  await page.keyboard.press('Home');
  assert.equal(await slider(page).getAttribute('aria-valuetext'), '80 centimetres, Size S');
  assert.equal(await shown(page).count(), 1);
  for (let i = 0; i < 15; i++) await page.keyboard.press('ArrowRight');
  assert.equal(await slider(page).getAttribute('aria-valuetext'), '95 centimetres, Size M');
});

test('slider links to a version in stock, and says when a size is sold out', async (t) => {
  const page = await open(t);
  assert.equal(await shown(page).getByRole('link').getAttribute('href'), '/products/sample-coat?variant=3');
  await slider(page).focus();
  await page.keyboard.press('End');
  assert.equal(await shown(page).getByRole('link').count(), 0);
  assert.match(await shown(page).innerText(), /Sold out/);
});

test('arrows move the strip and keep keyboard focus at the end', async (t) => {
  const page = await open(t);
  const next = page.getByRole('button', { name: 'More photos' });
  await next.focus();
  for (let i = 0; i < 6; i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(50); }
  assert.equal(await next.getAttribute('aria-disabled'), 'true');
  assert.ok(await next.evaluate((b) => b === document.activeElement));
  assert.ok(await page.locator('[data-row]').evaluate((r) => r.scrollLeft > 0));
});

test('questions open from the keyboard', async (t) => {
  const page = await open(t);
  await page.locator('summary').first().focus();
  await page.keyboard.press('Enter');
  assert.ok(await page.getByText('Sample answer about delivery.').isVisible());
});

test('without JavaScript every size and photo is still there', async (t) => {
  const page = await open(t, { javaScriptEnabled: false });
  assert.equal(await shown(page).count(), 3);
  assert.equal(await page.locator('[data-row] a:visible').count(), 6);
  assert.equal(await page.locator('[data-tool]:visible, [data-nav]:visible').count(), 0);
});

test('things you press are at least 44px', async (t) => {
  const page = await open(t, { viewport: { width: 320, height: 640 } });
  for (const el of await page.locator('.acs :is(a, button, summary, input):visible').all()) {
    const { width, height } = await el.boundingBox();
    assert.ok(width >= 44 && height >= 44, `${await el.evaluate((e) => e.outerHTML.slice(0, 80))} is ${width} x ${height}`);
  }
});

test('section settings are valid and every id is unique', async () => {
  for (const name of names) {
    const schema = schemaOf(await readFile(new URL(`../sections/${name}.liquid`, import.meta.url), 'utf8'));
    assert.ok(schema.name.length <= 25 && schema.presets.length);
    for (const list of [schema.settings, ...schema.blocks.map((b) => b.settings)]) {
      const ids = list.map((s) => s.id);
      assert.equal(new Set(ids).size, ids.length);
    }
  }
});
