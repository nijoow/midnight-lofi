import { BREAK_SECONDS } from '../../_lib/timer';
import { formatTime } from '../../_lib/room';
import type { useFocusTimer } from '../../_hooks/useFocusTimer';
import { Icon } from './Icon';
import type { useSleepTimer } from '../../_hooks/useSleepTimer';
export function FocusPanel({
  focus,
  sleep,
}: {
  sleep: ReturnType<typeof useSleepTimer>;
  focus: ReturnType<typeof useFocusTimer>;
}) {
  const { timer, remaining, toggle, selectMode, reset, notice } = focus;
  const total = timer.phase === 'break' ? BREAK_SECONDS : timer.mode * 60;
  const progress = total ? Math.min(100, (1 - remaining / total) * 100) : 0;
  return (
    <>
      <section
        className={'focus-card' + (focus.focusing ? ' is-focusing' : '')}
        aria-labelledby="focus-section-title"
      >
        <h3 id="focus-section-title">
          {timer.phase === 'break' ? '휴식' : '집중'}
        </h3>
        <div className="focus-modes" aria-label="집중 시간">
          {([25, 50, 0] as const).map(mode => (
            <button
              key={mode}
              onClick={() => selectMode(mode)}
              disabled={timer.running}
              aria-pressed={timer.mode === mode}
            >
              {mode === 0 ? '자유' : mode + '분'}
            </button>
          ))}
        </div>
        <div
          className="timer-display"
          role="timer"
          aria-label={
            timer.phase === 'break'
              ? '남은 휴식 시간'
              : timer.mode
                ? '남은 집중 시간'
                : '집중한 시간'
          }
        >
          {formatTime(remaining)}
          <span>
            {timer.mode === 0 && timer.phase !== 'break'
              ? '경과 시간'
              : '남은 시간'}
          </span>
        </div>
        {total > 0 && (
          <div className="timer-progress" aria-hidden="true">
            <i style={{ width: progress + '%' }} />
          </div>
        )}
        <div className="focus-actions">
          <button id="focus-start" className="primary-button" onClick={toggle}>
            <Icon name={timer.running ? 'pause' : 'play'} size={15} />
            {timer.running
              ? '잠시 멈추기'
              : timer.phase === 'break'
                ? '휴식 시작'
                : '집중 시작'}
          </button>
          <button
            className="icon-button"
            onClick={reset}
            aria-label="타이머 초기화"
          >
            <Icon name="reset" size={17} />
          </button>
        </div>
        {focus.focusing && (
          <p className="focus-note">집중 중에는 스탠드가 자동으로 켜져요.</p>
        )}
        {timer.completed > 0 && (
          <p className="focus-note">이 탭에서 {timer.completed}회 완료</p>
        )}
        <p className="sr-only" role="status">
          {notice}
        </p>
      </section>
      <div className="setting-section sleep-section">
        <h3>
          <Icon name="moon" size={18} /> 취침 예약
        </h3>
        <p>정해진 시간이 지나면 음악을 멈춰요.</p>
        <label className="sr-only" htmlFor="sleep-duration">
          음악을 멈출 시간
        </label>
        <select
          id="sleep-duration"
          value=""
          onChange={e => sleep.schedule(Number(e.target.value))}
        >
          <option value="" disabled>
            예약 시간 선택
          </option>
          <option value="30">30분 뒤</option>
          <option value="60">60분 뒤</option>
          <option value="90">90분 뒤</option>
        </select>
        {sleep.deadline && (
          <div className="sleep-status" role="status">
            {sleep.minutes}분 뒤 음악이 멈춰요.
            <button className="text-button" onClick={() => sleep.schedule(0)}>
              예약 취소
            </button>
          </div>
        )}
      </div>
      <p className="timer-footnote">
        타이머는 이 탭이 열려 있는 동안 동작해요.
      </p>
    </>
  );
}
