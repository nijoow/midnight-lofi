import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHANNEL_STEP,
  detents,
  startTurn,
  turnDelta,
} from '../../src/app/_lib/dial';

test('rim rotation unwraps both directions at the negative x axis', () => {
  const position = (degrees: number): [number, number] => [
    20 * Math.cos((degrees * Math.PI) / 180),
    20 * Math.sin((degrees * Math.PI) / 180),
  ];
  const turn = startTurn(...position(170), 20);
  assert.ok(Math.abs(turnDelta(turn, ...position(-170)) - Math.PI / 9) < 1e-8);
  assert.ok(Math.abs(turnDelta(turn, ...position(170)) + Math.PI / 9) < 1e-8);
});
test('center starts use linear assist and rim drags can cross the spindle without a half-turn', () => {
  assert.equal(turnDelta(startTurn(1, 1, 20), 1, -9), 0.3);
  const through = startTurn(20, 0, 20);
  assert.equal(turnDelta(through, -20, 1), 0);
  assert.equal(turnDelta(through, 0, 0), 0);
  assert.equal(turnDelta(through, 20, 1), 0);
});
test('channel detents have symmetric thresholds and a dead band after each step', () => {
  for (const sign of [1, -1]) {
    assert.equal(Math.abs(detents(sign * CHANNEL_STEP * 0.64)), 0);
    assert.equal(detents(sign * CHANNEL_STEP * 0.66), sign);
    assert.equal(Math.abs(detents(sign * CHANNEL_STEP * -0.34)), 0);
    assert.equal(detents(sign * CHANNEL_STEP * 2.7), 3 * sign);
  }
});
