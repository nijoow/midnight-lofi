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
import { MOODS, formatTime, roomLighting } from './_lib/room';

export default function Home() {
  const {
    room,
    setRoom,
    updatePreferences,
    hydrated,
    storageUnavailable,
    reducedMotion,
  } = useRoomState();
  const preferences = room.preferences;
  const [panel, setPanel] = useState<'music' | 'settings' | 'help' | null>(
    null,
  );
  const screenRef = useRef<HTMLDivElement>(null);
  const [focusOpen, setFocusOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [cameraRevision, setCameraRevision] = useState(0);
  const focus = useFocusTimer();
  const playback = usePlaylistPlayback(room, setRoom);
  const { currentTrack, player } = playback;
  const sleep = useSleepTimer(() => {
    player.pause();
    setNotice('취침 예약 시간이 되어 음악을 멈췄어요.');
  });
  const openMusic = useCallback(() => setPanel('music'), []);
  const lighting = roomLighting(preferences.lampOn, focus.focusing);
  const toggleLamp = () => {
    if (!lighting.automatic) updatePreferences({ lampOn: !lighting.on });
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
        집중 타이머로 이동
      </button>
      <h1 className="sr-only">Midnight Lofi</h1>
      <header className="app-header">
        <Link href="/" className="wordmark" aria-label="Midnight Lofi 홈">
          <Icon name="moon" size={21} />
          <span>
            midnight <em>lofi</em>
          </span>
        </Link>
        <div className="room-caption">{MOODS[preferences.mood].label}</div>
        <div className="header-actions">
          <button
            className={'icon-button' + (focusOpen ? ' selected' : '')}
            aria-label="집중 타이머"
            id="focus-toggle"
            aria-expanded={focusOpen}
            aria-controls="focus-panel"
            onClick={() => setFocusOpen(value => !value)}
          >
            <Icon name="clock" size={18} />
            {focus.timer.running && (
              <span className="running-clock">
                {formatTime(focus.remaining)}
              </span>
            )}
          </button>
          <button
            className="icon-button"
            aria-label="방 설정"
            onClick={() => setPanel('settings')}
          >
            <Icon name="settings" size={17} />
            <span className="action-label">공간</span>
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
              camera={preferences.camera}
              cameraRevision={cameraRevision}
              lampOn={lighting.on}
              playing={player.status === 'playing'}
              reducedMotion={reducedMotion}
              lowQuality={preferences.quality === 'low'}
              screenRef={screenRef}
              onLamp={toggleLamp}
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
          track={currentTrack}
          player={player}
          onLibrary={openMusic}
          screenRef={screenRef}
          mood={preferences.mood}
        />
        <div className="room-vignette" aria-hidden="true" />
      </section>
      <aside id="focus-panel" className="focus-widget" hidden={!focusOpen}>
        <div className="focus-widget-heading">
          <span>집중 타이머</span>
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
        <FocusPanel focus={focus} />
      </aside>
      <div className="player-area">
        <footer className="app-footer">
          <span>
            {preferences.mode === '3d'
              ? '드래그로 방 둘러보기'
              : '가벼운 2D 감상실'}
          </span>
          {(storageUnavailable || sleep.deadline) && (
            <span>
              {storageUnavailable ? '설정을 저장할 수 없어요' : ''}
              {storageUnavailable && sleep.deadline ? ' · ' : ''}
              {sleep.deadline ? sleep.minutes + '분 뒤 음악 종료' : ''}
            </span>
          )}
          <button
            className="footer-lamp"
            aria-pressed={lighting.on}
            disabled={lighting.automatic}
            onClick={toggleLamp}
          >
            <Icon name="lamp" size={16} /> {lighting.label}
          </button>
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
          onVolume={volume =>
            updatePreferences({
              volume,
              ...(volume > 0 ? { muted: false } : {}),
            })
          }
          onMute={() => updatePreferences({ muted: !preferences.muted })}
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
        lighting={lighting}
        onLamp={toggleLamp}
        sleep={sleep}
        onCamera={camera => {
          updatePreferences({ camera });
          setCameraRevision(value => value + 1);
        }}
      />
      <Dialog
        open={panel === 'help'}
        onClose={() => setPanel(null)}
        title="사용법"
      >
        <div className="help-body">
          <p>음악을 고르고 재생 버튼을 눌러주세요.</p>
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
              상단 시계 버튼에서 집중 타이머를 열고 접을 수 있어요.
            </li>
            <li>
              <Icon name="expand" />
              3D 방을 드래그해 둘러보세요. ‘기본 시점’으로 돌아올 수 있어요.
            </li>
            <li>
              <Icon name="leaf" />
              기기가 뜨거워지면 설정에서 절전 모드나 2D 보기를 선택해 주세요.
            </li>
          </ul>
          <p className="subtle-text">
            음악은 재생 버튼을 누르면 시작해요. 브라우저가 자동 재생을 막으면
            영상 안의 재생 버튼을 눌러주세요.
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
