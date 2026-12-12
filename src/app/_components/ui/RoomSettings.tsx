import {
  MOODS,
  type Mood,
  type Preferences,
} from '../../_lib/room';
import { Dialog } from './Dialog';
export function RoomSettings({
  open,
  onClose,
  preferences,
  onChange,
  systemReducedMotion,
}: {
  open: boolean;
  onClose: () => void;
  preferences: Preferences;
  onChange: (patch: Partial<Preferences>) => void;
  systemReducedMotion: boolean;
}) {
  return (
    <Dialog open={open} onClose={onClose} title="방 설정">
      <div className="settings-body">
        <div className="setting-section">
          <h3>방 분위기</h3>
          <p>오늘의 방에 어울리는 빛과 풍경을 골라요.</p>
          <div className="segmented-control" aria-label="방 분위기">
            {(Object.keys(MOODS) as Mood[]).map(mood => (
              <button
                key={mood}
                aria-pressed={preferences.mood === mood}
                onClick={() => onChange({ mood })}
              >
                {MOODS[mood].label}
              </button>
            ))}
          </div>
        </div>
        <div className="setting-section">
          <h3>화면과 성능</h3>
          <h4>화면 모드</h4>
          <p>2D 보기는 그래픽 부하가 적어요.</p>
          <div className="segmented-control">
            {(['3d', '2d'] as const).map(mode => (
              <button
                key={mode}
                aria-pressed={preferences.mode === mode}
                onClick={() => onChange({ mode })}
              >
                {mode.toUpperCase()} 보기
              </button>
            ))}
          </div>
          {preferences.mode === '3d' && (
            <>
              <h4>그래픽 품질</h4>
              <p>절전 모드는 그림자와 움직임을 줄여요.</p>
              <div className="segmented-control">
                <button
                  aria-pressed={preferences.quality === 'balanced'}
                  onClick={() => onChange({ quality: 'balanced' })}
                >
                  기본 품질
                </button>
                <button
                  aria-pressed={preferences.quality === 'low'}
                  onClick={() => onChange({ quality: 'low' })}
                >
                  절전 모드
                </button>
              </div>
            </>
          )}
        </div>
        <div className="setting-section">
          <h3>접근성</h3>
          <label className="setting-toggle">
            <span>
              <strong>움직임 줄이기</strong>
              <small>
                {systemReducedMotion
                  ? '기기의 움직임 줄이기 설정이 적용 중이에요.'
                  : '공기 중 입자와 화면 움직임을 줄여요.'}
              </small>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={preferences.reducedMotion || systemReducedMotion}
              disabled={systemReducedMotion}
              onChange={e => onChange({ reducedMotion: e.target.checked })}
            />
          </label>
        </div>
        <p className="settings-footnote">설정은 이 브라우저에 저장돼요.</p>
      </div>
    </Dialog>
  );
}
