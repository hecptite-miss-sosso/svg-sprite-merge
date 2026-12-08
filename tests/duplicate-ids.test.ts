import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeIcons, parseIcon } from '../src/sprite.ts';

test('duplicate ids get a suffix', () => {
  const icons = [
    parseIcon('icons/check circle.svg', `<svg viewBox='0 0 24 24'><path d='M1 1' /></svg>`),
    parseIcon('icons/check-circle.svg', `<svg viewBox='0 0 24 24'><path d='M2 2' /></svg>`),
  ];
  const result = mergeIcons(icons);
  assert.deepEqual(result.index.map((entry) => entry.id), ['check-circle', 'check-circle-2']);
});
