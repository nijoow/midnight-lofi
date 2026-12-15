export type DialKind = 'volume' | 'channel';
export const DIAL_Y = { channel: 0.549, volume: 0.091 };
export const CHANNEL_STEP = Math.PI / 5;
export const VOLUME_SWEEP = 4.6;

// Screen y grows down, so positive angular deltas are clockwise.
export function startTurn(x: number, y: number, radius: number) {
  const deadZone = Math.max(3, radius * 0.32);
  return {
    x,
    y,
    deadZone,
    linear: Math.hypot(x, y) < deadZone,
    previous: Math.atan2(y, x) as number | null,
  };
}

export function turnDelta(
  turn: ReturnType<typeof startTurn>,
  x: number,
  y: number,
) {
  const linearDelta = (x - turn.x + turn.y - y) * 0.03;
  const nearCenter = Math.hypot(x, y) < turn.deadZone;
  // A chord through the spindle has no unique angular direction.
  const crossed =
    turn.x * x + turn.y * y < 0 &&
    Math.abs(turn.x * y - turn.y * x) <
      turn.deadZone * Math.hypot(x - turn.x, y - turn.y);
  const angle = Math.atan2(y, x);
  const delta =
    nearCenter || crossed || turn.previous === null ? 0 : angle - turn.previous;
  turn.previous = nearCenter ? null : angle;
  turn.x = x;
  turn.y = y;
  return turn.linear
    ? linearDelta
    : Math.atan2(Math.sin(delta), Math.cos(delta));
}

// Switch after 65% of a detent. The remaining 35% prevents boundary chatter.
export function detents(residual: number) {
  return (
    Math.sign(residual) * Math.floor(Math.abs(residual) / CHANNEL_STEP + 0.35)
  );
}
