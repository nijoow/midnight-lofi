'use client';
import { useState, type Dispatch, type SetStateAction } from 'react';
import { useYouTubePlayer } from './useYouTubePlayer';
import {
  adjacentTrack,
  appendTrack,
  canAddTrack,
  moveTrack,
  removeTrack,
  type SavedRoom,
  type Track,
} from '../_lib/room';

/** Coordinate queue changes with playback intent; room persistence stays with useRoomState. */
export function usePlaylistPlayback(
  room: SavedRoom,
  setRoom: Dispatch<SetStateAction<SavedRoom>>,
) {
  const preferences = room.preferences;
  const [preview, setPreview] = useState<Track | null>(null);
  const currentTrack =
    preview ?? room.playlist.find(track => track.id === room.currentId);
  const adjacent = (direction: -1 | 1, ended = false) => {
    if (preview) {
      if (ended && preferences.repeat === 'one') return preview.id;
      if (ended && preferences.repeat === 'off') return null;
      return room.playlist.at(direction === 1 ? 0 : -1)?.id ?? null;
    }
    return adjacentTrack(
      room.playlist,
      room.currentId,
      direction,
      preferences.repeat,
      ended,
    );
  };
  const player = useYouTubePlayer({
    videoId: currentTrack?.id ?? null,
    volume: preferences.volume,
    muted: preferences.muted,
    onEnded: () => navigateTrack(1, true),
  });
  function selectTrack(track: Track) {
    if (track.id === currentTrack?.id) {
      player.play();
      return;
    }
    player.prepare();
    if (room.playlist.some(saved => saved.id === track.id)) {
      setPreview(null);
      setRoom(prev => ({ ...prev, currentId: track.id }));
    } else {
      setPreview(track);
    }
  }
  function navigateTrack(direction: -1 | 1, ended = false) {
    const id = adjacent(direction, ended);
    if (id && id === currentTrack?.id) player.play();
    else {
      const track = room.playlist.find(saved => saved.id === id);
      if (track) selectTrack(track);
    }
  }
  const addTrack = (track: Track) => {
    if (!canAddTrack(room.playlist, track.id)) return false;
    if (preview?.id === track.id) {
      setPreview(null);
      setRoom(prev => ({ ...appendTrack(prev, track), currentId: track.id }));
    } else {
      setRoom(prev => appendTrack(prev, track));
    }
    return true;
  };
  const previous = adjacent(-1);
  const next = adjacent(1);
  return {
    currentTrack,
    player,
    selectTrack,
    navigateTrack,
    addTrack,
    removeTrack: (id: string) => {
      if (id === currentTrack?.id) player.pause();
      setRoom(prev => removeTrack(prev, id));
    },
    moveTrack: (id: string, direction: -1 | 1) =>
      setRoom(prev => ({
        ...prev,
        playlist: moveTrack(prev.playlist, id, direction),
      })),
    canPrevious: !!previous && previous !== currentTrack?.id,
    canNext: !!next && next !== currentTrack?.id,
  };
}
