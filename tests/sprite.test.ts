import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { formatIndex, mergeIcons, parseIcon, slugify } from '../src/sprite.ts';
import { main } from '../src/cli.ts';

const circle = `<?xml version='1.0'?>
<svg viewBox='0 0 16 16' width='16' height='16'>
  <!-- icon -->
  <circle cx='8' cy='8' r='7' />
</svg>`;

test('parseIcon reads viewBox and body', () => {
  const icon = parseIcon('icons/check.svg', circle);
  assert.equal(icon.name, 'check');
  assert.equal(icon.viewBox, '0 0 16 16');
  assert.match(icon.body, /<circle/);
  assert.doesNotMatch(icon.body, /<!--/);
});

test('parseIcon falls back to width and height', () => {
  const icon = parseIcon('icons/alert.svg', `<svg width='12' height='10'><path d='M1 1' /></svg>`);
  assert.equal(icon.viewBox, '0 0 12 10');
});

test('slugify makes safe ids', () => {
  assert.equal(slugify('Check Circle.svg'), 'check-circle-svg');
  assert.equal(slugify('9 lives'), 'icon-9-lives');
});

test('mergeIcons keeps ids unique', () => {
  const icons = [
    parseIcon('icons/check circle.svg', `<svg viewBox='0 0 24 24'><path d='M1 1' /></svg>`),
    parseIcon('icons/check-circle.svg', `<svg viewBox='0 0 24 24'><path d='M2 2' /></svg>`),
  ];
  const result = mergeIcons(icons);
  assert.deepEqual(result.index.map((entry) => entry.id), ['check-circle', 'check-circle-2']);
  assert.match(result.sprite, /id='check-circle-2'/);
});

test('mergeIcons applies prefix and title', () => {
  const icon = parseIcon('icons/alert.svg', `<svg viewBox='0 0 24 24'><path d='M1 1' /></svg>`);
  const result = mergeIcons([icon], { prefix: 'event', title: 'Webhook icons' });
  assert.equal(result.index[0]?.id, 'event-alert');
  assert.match(result.sprite, /<title>Webhook icons<\/title>/);
  assert.match(formatIndex(result.index), /event-alert/);
});

test('cli writes sprite and prints index', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sprite-'));
  const icons = join(dir, 'icons');
  mkdirSync(icons);
  writeFileSync(join(icons, 'check.svg'), `<svg viewBox='0 0 24 24'><path d='M1 1' /></svg>`);
  const out = join(dir, 'sprite.svg');
  const code = main([icons, '--out', out]);
  assert.equal(code, 0);
  const sprite = readFileSync(out, 'utf8');
  assert.match(sprite, /<symbol id='check'/);
  rmSync(dir, { recursive: true, force: true });
});
