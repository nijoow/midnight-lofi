import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement, useState } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { usePlaylistPlayback } from '../../src/app/_hooks/usePlaylistPlayback';
import {
  DEFAULT_ROOM,
  MAX_PLAYLIST_TRACKS,
  roomLighting,
  type SavedRoom,
} from '../../src/app/_lib/room';

test('automatic focus lighting preserves both saved preferences through reset', () => {
  for (const saved of [true, false]) {
    assert.equal(roomLighting(saved, true).on, true);
    assert.equal(roomLighting(saved, true).automatic, true);
    assert.equal(roomLighting(saved, false).on, saved);
    assert.equal(roomLighting(saved, false).automatic, false);
  }
});

test('a full queue supports transient previews, retry, repeats, navigation and explicit saving', async () => {
  Object.assign(globalThis, {
    IS_REACT_ACT_ENVIRONMENT: true,
    window: globalThis,
  });
  const preview = { id: 'abcdefghijk', title: 'Preview' };
  const initial = {
    ...DEFAULT_ROOM,
    playlist: Array.from({ length: MAX_PLAYLIST_TRACKS }, (_, i) => ({
      id: String(i).padStart(11, '0'),
      title: String(i),
    })),
    currentId: '00000000000',
  };
  let room!: SavedRoom;
  let playback!: ReturnType<typeof usePlaylistPlayback>;
  let setRepeat!: (repeat: 'off' | 'one' | 'all') => void;
  function Harness() {
    const [state, setState] = useState(initial as SavedRoom);
    room = state;
    playback = usePlaylistPlayback(state, setState);
    setRepeat = repeat =>
      setState(prev => ({
        ...prev,
        preferences: { ...prev.preferences, repeat },
      }));
    return null;
  }
  let root!: ReactTestRenderer;
  try {
    await act(() => {
      root = create(createElement(Harness));
    });
    await act(() => playback.selectTrack(preview));
    assert.equal(room, initial);
    assert.equal(playback.currentTrack?.id, preview.id);
    assert.equal(playback.addTrack(preview), false);
    await act(() => playback.player.play());
    assert.equal(playback.currentTrack?.id, preview.id);
    for (const repeat of ['off', 'one'] as const) {
      await act(() => setRepeat(repeat));
      await act(() => playback.player.onEnd());
      assert.equal(playback.currentTrack?.id, preview.id);
      assert.equal(
        playback.player.status,
        repeat === 'off' ? 'ended' : 'loading',
      );
    }
    await act(() => playback.navigateTrack(-1));
    assert.equal(playback.currentTrack?.id, initial.playlist.at(-1)?.id);
    await act(() => playback.selectTrack(preview));
    await act(() => setRepeat('all'));
    await act(() => playback.player.onEnd());
    assert.equal(playback.currentTrack?.id, initial.currentId);
    await act(() => playback.selectTrack(preview));
    await act(() => playback.removeTrack(initial.currentId));
    assert.equal(playback.currentTrack?.id, preview.id);
    await act(() => {
      assert.ok(playback.addTrack(preview));
    });
    assert.equal(room.currentId, preview.id);
    assert.equal(room.playlist.at(-1)?.id, preview.id);
  } finally {
    await act(() => root?.unmount());
    Reflect.deleteProperty(globalThis, 'window');
    Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
  }
});
