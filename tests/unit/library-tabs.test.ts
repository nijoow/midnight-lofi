import assert from 'node:assert/strict';
import test from 'node:test';
import { nextLibraryTab } from '../../src/app/_lib/library-tabs';

test('library tabs wrap at both ends and leave Tab to the browser', () => {
  assert.equal(nextLibraryTab(0, 'ArrowLeft', 2), 1);
  assert.equal(nextLibraryTab(1, 'ArrowRight', 2), 0);
  assert.equal(nextLibraryTab(1, 'Home', 2), 0);
  assert.equal(nextLibraryTab(1, 'End', 2), 1);
  assert.equal(nextLibraryTab(1, 'Tab', 2), null);
});
