'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { RoomScene } from './_components/three/RoomScene';
import { FocusPanel } from './_components/ui/FocusPanel';
import { PlayerScreen } from './_components/ui/PlayerScreen';
import { PlayerDock } from './_components/ui/PlayerDock';
import { MusicLibrary } from './_components/ui/MusicLibrary';
import { RoomSettings } from './_components/ui/RoomSettings';
import { Icon } from './_components/ui/Icon';
import { Dialog } from './_components/ui/Dialog';
import { useRoomState } from './_hooks/useRoomState';
import { useFocusTimer } from './_hooks/useFocusTimer';
import { usePlaylistPlayback } from './_hooks/usePlaylistPlayback';
import { useSleepTimer } from './_hooks/useSleepTimer';
import { DEFAULT_PREFERENCES, MOODS, formatTime, roomLighting } from './_lib/room';

export default function Home() {
  const {
    room,
    setRoom,
    updatePreferences,
    hydrated,
    storageUnavailable,
    reducedMotion,
    systemReducedMotion,
  } = useRoomState();
  const preferences = room.preferences;
  const [panel, setPanel] = useState<'music' | 'settings' | 'help' | null>(
    null,
  );
  const screenRef = useRef<HTMLDivElement>(null);
  const [focusOpen, setFocusOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [cameraRevision, setCameraRevision] = useState(0);
  const [viewChanged, setViewChanged] = useState(false);
  const resetView = useCallback(() => setCameraRevision(value => value + 1), []);
  const focus = useFocusTimer();
  const playback = usePlaylistPlayback(room, setRoom);
  const { currentTrack, player } = playback;
  const channel = room.playlist.findIndex(track => track.id === currentTrack?.id);
  const channelLabel = channel < 0 && room.playlist.length > 0
    ? '—'
    : String(channel + 1).padStart(2, '0');
  const sleep = useSleepTimer(() => {
    player.pause();
    setNotice('취침 예약 시간이 되어 음악을 멈췄어요.');
  });
  const openMusic = useCallback(() => setPanel('music'), []);
  const rightLamp = preferences.rightLampOn ?? preferences.lampOn;
  const lighting = roomLighting(preferences.lampOn || rightLamp, focus.focusing);
  const setVolume = (volume: number) => updatePreferences({ volume, ...(volume > 0 ? { muted: false } : {}) });
  const lastVolume = useRef(DEFAULT_PREFERENCES.volume);
  useEffect(() => {
    if (preferences.volume > 0) lastVolume.current = preferences.volume;
  }, [preferences.volume]);
  const toggleMute = () => {
    if (preferences.volume === 0) updatePreferences({ volume: lastVolume.current, muted: false });
    else updatePreferences({ muted: !preferences.muted });
  };
  const toggleLamp = () => {
    if (!lighting.automatic) updatePreferences({ lampOn: !lighting.on, rightLampOn: !lighting.on });
  };
  const focusClock = useCallback(() => setFocusOpen(true), []);
  useEffect(() => {
    if (focusOpen) document.getElementById('focus-start')?.focus();
  }, [focusOpen]);
  const sceneFallback = useCallback(() => {
    updatePreferences({ mode: '2d' });
    setNotice(
      '이 기기에서는 2D 방으로 전환했어요. 음악과 타이머는 그대로 사용할 수 있어요.',
    );
  }, [updatePreferences]);
  const togglePlayback = player.toggle;
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (
        event.code !== 'Space' ||
        event.repeat ||
        panel ||
        target.closest(
          'button, input, select, textarea, a, [contenteditable="true"]',
        )
      )
        return;
      event.preventDefault();
      togglePlayback();
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [panel, togglePlayback]);
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(''), 7000);
    return () => clearTimeout(timeout);
  }, [notice]);
  return (
    <main
      className={'midnight-app' + (reducedMotion ? ' reduce-motion' : '')}
      data-mood={preferences.mood}
      data-view={preferences.mode}
    >
      <button onClick={focusClock} className="skip-link">
        타이머로 이동
      </button>
      <h1 className="sr-only">Midnight Lofi</h1>
      <header className="app-header">
        <div className="brand-stack">
          <Link href="/" className="wordmark" aria-label="Midnight Lofi 홈">
            <Icon name="moon" size={18} />
            <span>
              Midnight <em>lofi</em>
            </span>
          </Link>
          <div className="room-caption">
            <span className="room-caption-dot" aria-hidden="true" />
            {MOODS[preferences.mood].label}
          </div>
        </div>
        <div className="header-actions">
          <button
            className={'icon-button' + (focusOpen ? ' selected' : '')}
            aria-label="타이머"
            title="타이머"
            id="focus-toggle"
            aria-expanded={focusOpen}
            aria-controls="focus-panel"
            onClick={() => setFocusOpen(value => !value)}
          >
            <Icon name="clock" size={18} />
            {(focus.timer.running || sleep.deadline) && (
              <span className="running-clock">
                {focus.timer.running
                  ? formatTime(focus.remaining)
                  : sleep.minutes + '분'}
              </span>
            )}
          </button>
          <button
            className="icon-button"
            aria-label="방 설정"
            title="방 설정"
            onClick={() => setPanel('settings')}
          >
            <Icon name="settings" size={17} />
          </button>
        </div>
      </header>
      <section className="room-stage" aria-label="빈티지 TV가 있는 밤의 거실">
        <div className="room-canvas">
          {hydrated ? (
            <RoomScene
              key={preferences.mode}
              mode={preferences.mode}
              mood={preferences.mood}
              interactive={!panel && !focusOpen}
              onViewChanged={setViewChanged}
              onReset={resetView}
              cameraRevision={cameraRevision}
              lampOn={preferences.lampOn || focus.focusing}
              rightLampOn={rightLamp || focus.focusing}
              volume={preferences.muted ? 0 : preferences.volume}
              channel={channel}
              channelLabel={channelLabel}
              count={room.playlist.length}
              wrap={preferences.repeat === 'all'}
              muted={preferences.muted}
              onMute={toggleMute}
              onPicker={openMusic}
              onVolume={setVolume}
              onChannel={index => {
                const track = room.playlist[index];
                if (track && track.id !== currentTrack?.id) playback.selectTrack(track);
              }}
              playing={player.status === 'playing'}
              reducedMotion={reducedMotion}
              lowQuality={preferences.quality === 'low'}
              screenRef={screenRef}
              onLamp={control => {
                if (!focus.focusing) updatePreferences(control === 'leftLamp'
                  ? { lampOn: !preferences.lampOn, rightLampOn: rightLamp }
                  : { rightLampOn: !rightLamp });
              }}
              onFallback={sceneFallback}
            />
          ) : (
            <div className="scene-loading">
              <span />
              TV를 준비하고 있어요
            </div>
          )}
        </div>
        <PlayerScreen
          channelLabel={channelLabel}
          track={currentTrack}
          player={player}
          onLibrary={openMusic}
          screenRef={screenRef}
        />
        <div className="room-vignette" aria-hidden="true" />
      </section>
      <aside id="focus-panel" className="focus-widget" hidden={!focusOpen}>
        <div className="focus-widget-heading">
          <h2 id="focus-title">타이머</h2>
          <button
            className="icon-button"
            aria-label="타이머 접기"
            onClick={() => {
              setFocusOpen(false);
              document.getElementById('focus-toggle')?.focus();
            }}
          >
            <Icon name="close" size={17} />
          </button>
        </div>
        <FocusPanel focus={focus} sleep={sleep} />
      </aside>
      <div className="player-area">
        <footer className="app-footer">
          <button
            className="footer-lamp"
            aria-pressed={lighting.on}
            disabled={lighting.automatic}
            onClick={toggleLamp}
          >
            <Icon name="lamp" size={16} /> {lighting.label}
          </button>
          {preferences.mode === '3d' && (
            <>
              <span className="footer-view-hint">드래그 · 휠로 둘러보기</span>
              {viewChanged && (
                <button className="footer-lamp" onClick={resetView}>시점 초기화</button>
              )}
            </>
          )}
          {(storageUnavailable || sleep.deadline) && (
            <span className="footer-status">
              {storageUnavailable ? '설정을 저장할 수 없어요' : ''}
              {storageUnavailable && sleep.deadline ? ' · ' : ''}
              {sleep.deadline ? sleep.minutes + '분 뒤 음악 종료' : ''}
            </span>
          )}
          <button onClick={() => setPanel('help')} className="text-button">
            사용법
          </button>
        </footer>
        <PlayerDock
          track={currentTrack}
          player={player}
          volume={preferences.volume}
          muted={preferences.muted}
          repeat={preferences.repeat}
          onVolume={setVolume}
          onMute={toggleMute}
          onRepeat={() =>
            updatePreferences({
              repeat:
                preferences.repeat === 'off'
                  ? 'all'
                  : preferences.repeat === 'all'
                    ? 'one'
                    : 'off',
            })
          }
          onPrevious={() => playback.navigateTrack(-1)}
          onNext={() => playback.navigateTrack(1)}
          canPrevious={playback.canPrevious}
          canNext={playback.canNext}
          onLibrary={openMusic}
        />
      </div>
      <MusicLibrary
        open={panel === 'music'}
        onClose={() => setPanel(null)}
        playlist={room.playlist}
        currentId={currentTrack?.id ?? null}
        onAdd={playback.addTrack}
        onSelect={playback.selectTrack}
        onRemove={playback.removeTrack}
        onMove={playback.moveTrack}
      />
      <RoomSettings
        open={panel === 'settings'}
        onClose={() => setPanel(null)}
        preferences={preferences}
        onChange={updatePreferences}
        systemReducedMotion={systemReducedMotion}
      />
      <Dialog
        open={panel === 'help'}
        onClose={() => setPanel(null)}
        title="사용법"
      >
        <div className="help-body">
          <ul>
            <li>
              <Icon name="music" />
              TV 화면을 눌러 재생하거나 ‘음악 고르기’에서 음악을 담아보세요.
            </li>
            <li>
              <Icon name="lamp" />
              스탠드를 눌러 불빛을 켜고 끌 수 있어요.
            </li>
            <li>
              <Icon name="clock" />
              상단 시계 버튼에서 타이머를 열고 접을 수 있어요.
            </li>
            <li>
              <Icon name="expand" />
              드래그로 둘러보고 휠이나 두 손가락으로 확대해요. 시점 초기화 버튼이나 방 더블클릭으로 돌아올 수 있어요.
            </li>
            <li>
              <Icon name="leaf" />
              기기가 뜨거워지면 설정에서 절전 모드나 2D 보기를 선택해 주세요.
            </li>
          </ul>
          <p className="subtle-text">
            브라우저가 자동 재생을 막으면 영상 안의 재생 버튼을 눌러주세요.
          </p>
          <p className="subtle-text">
            집중과 취침 예약은 이 탭이 열려 있을 때 동작해요. 기기 절전으로
            중단되면 돌아왔을 때 남은 시간을 다시 확인해요.
          </p>
        </div>
      </Dialog>
      {notice && (
        <div className="toast" role="status">
          <Icon name="check" size={16} />
          <span>{notice}</span>
          <button
            className="small-icon-button"
            onClick={() => setNotice('')}
            aria-label="안내 닫기"
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      )}
      {focus.notice && (
        <div className="focus-complete" role="status">
          <Icon name="leaf" size={19} />
          {focus.notice}
        </div>
      )}
    </main>
  );
}
