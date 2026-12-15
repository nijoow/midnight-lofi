import { test, expect, type Page } from '@playwright/test';
import {
  DEFAULT_ROOM,
  STORAGE_KEY,
  type SavedRoom,
} from '../../src/app/_lib/room';
const initial = {
  ...DEFAULT_ROOM,
  preferences: {
    ...DEFAULT_ROOM.preferences,
    mode: '2d' as const,
    repeat: 'off' as const,
  },
};
async function seed(page: Page, room: SavedRoom = initial) {
  await page.addInitScript(
    ({ key, saved }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify(saved));
    },
    { key: STORAGE_KEY, saved: room },
  );
}
async function mockYouTube(page: Page, deferred = false) {
  await page.addInitScript(deferred => {
    type EventHandler = (event: { target: Player; data?: number }) => void;
    const host = window as unknown as {
      YT: unknown;
      __player: Player;
      __calls: string[];
    };
    host.__calls = [];
    class Player {
      state = -1;
      volume = 40;
      muted = false;
      frame: HTMLIFrameElement;
      constructor(
        element: HTMLElement,
        public options: {
          videoId: string;
          events: Record<string, EventHandler>;
        },
      ) {
        this.frame = document.createElement('iframe');
        this.frame.title = 'Test player';
        element.append(this.frame);
        host.__player = this;
        setTimeout(() => options.events.onReady({ target: this }), 10);
      }
      playVideo() {
        this.state = 1;
        host.__calls.push('play:' + this.options.videoId);
        this.options.events.onStateChange({ target: this, data: 1 });
      }
      pauseVideo() {
        this.state = 2;
        host.__calls.push('pause');
        this.options.events.onStateChange({ target: this, data: 2 });
      }
      setVolume(value: number) {
        this.volume = value;
      }
      mute() {
        this.muted = true;
      }
      unMute() {
        this.muted = false;
      }
      getIframe() {
        return this.frame;
      }
      getPlayerState() {
        return this.state;
      }
      destroy() {
        this.frame.remove();
      }
      stopVideo() {
        this.state = 0;
      }
      loadVideoById(options: {videoId: string}) {
        this.options.videoId = options.videoId;
        this.playVideo();
      }
      cueVideoById(options: {videoId: string}) {
        this.options.videoId = options.videoId;
        this.state = 5;
        this.options.events.onStateChange({ target: this, data: 5 });
      }
      finish() {
        this.state = 0;
        this.options.events.onStateChange({ target: this, data: 0 });
      }
      fail() {
        this.options.events.onError({ target: this, data: 150 });
      }
    }
    const api = { Player, PlayerState: { ENDED: 0, PLAYING: 1, PAUSED: 2 } };
    if (deferred) Object.assign(window, { mockAPI: api });
    else host.YT = api;
  }, deferred);
}
async function openMusic(page: Page) {
  await page.getByRole('button', { name: '음악 고르기', exact: true }).click();
}
test('saves mood, volume and view without autoplay, and restores them after refresh', async ({
  page,
}) => {
  await seed(page);
  await page.goto('/');
  await page.getByRole('button', { name: '방 설정', exact: true }).click();
  await page.getByRole('button', { name: '노을 지는 방', exact: true }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('slider', { name: '음악 볼륨' }).fill('65');
  await expect(page.locator('.midnight-app')).toHaveAttribute(
    'data-mood',
    'sunset',
  );
  await page.reload();
  await expect(page.locator('.midnight-app')).toHaveAttribute(
    'data-mood',
    'sunset',
  );
  await expect(page.getByRole('slider', { name: '음악 볼륨' })).toHaveValue(
    '65',
  );
  await expect(page.getByRole('img', { name: /노을 지는 방/ })).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
});
test('re-selecting a paused track resumes playback and the last track ending clears playing state', async ({
  page,
}) => {
  await seed(page);
  await mockYouTube(page);
  await page.goto('/');
  await page.getByRole('button', { name: '음악 재생', exact: true }).click();
  await expect(page.getByText('재생 중', { exact: true })).toBeVisible();
  await page
    .getByRole('button', { name: '음악 일시정지', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: '음악 재생', exact: true }),
  ).toBeVisible();
  await openMusic(page);
  await page.getByRole('tab', { name: /내 목록/ }).click();
  await page
    .getByRole('button', {
      name: DEFAULT_ROOM.playlist[0].title + ' 재생',
      exact: true,
    })
    .click();
  await expect(page.getByText('재생 중', { exact: true })).toBeVisible();
  await page.evaluate(() =>
    (
      window as unknown as { __player: { finish: () => void } }
    ).__player.finish(),
  );
  await expect(page.getByText('재생 종료')).toBeVisible();
  await expect(
    page.getByRole('button', { name: '음악 재생', exact: true }),
  ).toBeVisible();
});
test('empty queue stops the player and accepts a new URL without duplicate tracks', async ({
  page,
}) => {
  await seed(page);
  await mockYouTube(page);
  await page.goto('/');
  await page.getByRole('button', { name: '음악 재생', exact: true }).click();
  await expect(page.getByText('재생 중', { exact: true })).toBeVisible();
  await openMusic(page);
  await page.getByRole('tab', { name: /내 목록/ }).click();
  await page
    .getByRole('button', { name: DEFAULT_ROOM.playlist[0].title + ' 삭제' })
    .click();
  await expect(
    page.getByText('목록이 비어 있어요.', { exact: false }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: '음악 재생', exact: true }),
  ).toBeDisabled();
  await openMusic(page);
  await page
    .getByLabel('내 음악 링크로 담기')
    .fill('https://youtu.be/abcdefghijk');
  await page.getByLabel('곡 이름 (선택)').fill('내가 붙인 이름');
  await page.getByRole('button', { name: 'YouTube 링크 추가' }).click();
  await expect(page.getByRole('button', { name: '내가 붙인 이름 재생' })).toBeVisible();
  await expect(page.getByRole('tab', { name: '내 목록 · 1' })).toBeVisible();
  await page
    .getByLabel('내 음악 링크로 담기')
    .fill('https://youtube.com/watch?v=abcdefghijk');
  await page.getByRole('button', { name: 'YouTube 링크 추가' }).click();
  await expect(page.getByText('이미 담겨 있는 음악이에요.')).toBeVisible();
});
test('search pagination stays attached to its submitted query and stale responses cannot replace new results', async ({
  page,
}) => {
  await seed(page);
  const requests: string[] = [];
  await page.route('**/api/youtube/search?*', async route => {
    const url = new URL(route.request().url()),
      q = url.searchParams.get('q');
    requests.push(url.search);
    if (q === 'slow') await new Promise(r => setTimeout(r, 400));
    await route.fulfill({
      json: {
        items: [
          {
            id: url.searchParams.has('pageToken')
              ? 'lmnopqrstuv'
              : 'abcdefghijk',
            title: q + ' result',
            channelTitle: 'Test',
          },
        ],
        nextPageToken:
          q === 'alpha' && !url.searchParams.has('pageToken')
            ? 'TOKEN_ALPHA'
            : null,
      },
    });
  });
  await page.goto('/');
  await openMusic(page);
  await page.getByRole('tab', { name: 'YouTube 검색' }).click();
  const search = page.getByRole('textbox', { name: 'YouTube 검색어' });
  await search.fill('alpha');
  await search.press('Enter');
  await expect(
    page.getByRole('button', { name: 'alpha result 재생' }),
  ).toBeVisible();
  await search.fill('beta');
  await page.getByRole('button', { name: '결과 더 보기' }).click();
  await expect
    .poll(() => requests.at(-1))
    .toBe('?q=alpha&pageToken=TOKEN_ALPHA');
  await search.fill('slow');
  await search.press('Enter');
  await expect.poll(() => requests.at(-1)).toBe('?q=slow');
  await search.fill('fast');
  await search.press('Enter');
  await expect(
    page.getByRole('button', { name: 'fast result 재생' }),
  ).toBeVisible();
  await page.waitForTimeout(500);
  await expect(
    page.getByRole('button', { name: 'slow result 재생' }),
  ).toHaveCount(0);
});
test('mobile long queues keep search accessible and dialogs close with Escape and restore focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const playlist = Array.from({ length: 18 }, (_, i) => ({
    id: 'track' + String(i).padStart(6, '0'),
    title: '테스트 음악 ' + i,
  }));
  await seed(page, { ...initial, playlist, currentId: playlist[0].id });
  await page.goto('/');
  await openMusic(page);
  await page.getByRole('tab', { name: /내 목록/ }).click();
  await expect(
    page.getByRole('button', { name: '테스트 음악 0 재생' }),
  ).toBeVisible();
  await page.getByRole('tab', { name: 'YouTube 검색' }).click();
  await expect(
    page.getByRole('textbox', { name: 'YouTube 검색어' }),
  ).toBeInViewport();
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('button', { name: '음악 고르기', exact: true }),
  ).toBeFocused();
});
test('focus timer survives refresh, pauses accurately, and completes only once after a long background interval', async ({
  page,
}) => {
  await seed(page);
  await page.clock.install({ time: new Date('2026-10-10T10:00:00Z') });
  await page.goto('/');
  if (
    (await page
      .getByRole('button', { name: '타이머', exact: true })
      .getAttribute('aria-expanded')) === 'false'
  )
    await page
      .getByRole('button', { name: '타이머', exact: true })
      .click();
  await page.getByRole('button', { name: '집중 시작', exact: true }).click();
  await page.clock.fastForward(25000);
  await expect(page.getByRole('timer')).toContainText('24:35');
  await page.reload();
  await page.getByRole('button', { name: '타이머', exact: true }).click();
  await expect(page.getByRole('timer')).toContainText(/24:3[0-5]/);
  await page.getByRole('button', { name: '잠시 멈추기', exact: true }).click();
  const pausedTime = (await page.getByRole('timer').textContent()) || '';
  await page.clock.fastForward(60000);
  await expect(page.getByRole('timer')).toHaveText(pausedTime);
  if (
    (await page
      .getByRole('button', { name: '타이머', exact: true })
      .getAttribute('aria-expanded')) === 'false'
  )
    await page
      .getByRole('button', { name: '타이머', exact: true })
      .click();
  await page.getByRole('button', { name: '집중 시작', exact: true }).click();
  await page.clock.fastForward(25 * 60000);
  await expect(
    page.getByRole('button', { name: '휴식 시작', exact: true }),
  ).toBeVisible();
  await expect(page.getByText('이 탭에서 1회 완료')).toBeVisible();
  await page.clock.fastForward(10 * 60000);
  await expect(page.getByRole('timer')).toContainText('05:00');
});
test('playback errors are recoverable and do not stop focus controls', async ({
  page,
}) => {
  await seed(page);
  await mockYouTube(page);
  await page.goto('/');
  await page.getByRole('button', { name: '음악 재생', exact: true }).click();
  await expect(page.getByText('재생 중', { exact: true })).toBeVisible();
  await page.evaluate(() =>
    (window as unknown as { __player: { fail: () => void } }).__player.fail(),
  );
  await expect(
    page.getByText('이 영상은 여기에서 재생할 수 없어요.', { exact: false }),
  ).toBeVisible();
  if (
    (await page
      .getByRole('button', { name: '타이머', exact: true })
      .getAttribute('aria-expanded')) === 'false'
  )
    await page
      .getByRole('button', { name: '타이머', exact: true })
      .click();
  await page.getByRole('button', { name: '집중 시작', exact: true }).click();
  await expect(
    page.getByRole('button', { name: '잠시 멈추기', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: '다시 시도', exact: true }).click();
  await expect(page.getByText('재생 중', { exact: true })).toBeVisible();
});
test('sleep timer pauses music after the selected duration', async ({
  page,
}) => {
  await seed(page);
  await mockYouTube(page);
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('button', { name: '음악 재생', exact: true }).click();
  await expect(page.getByText('재생 중', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '타이머', exact: true }).click();
  await page.getByLabel('음악을 멈출 시간').selectOption('30');
  await expect(page.locator('#focus-toggle')).toHaveText('30분');
  await page.getByRole('button', { name: '타이머 접기' }).click();
  await page.clock.fastForward(30 * 60000);
  await expect(
    page.getByRole('button', { name: '음악 재생', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('취침 예약 시간이 되어 음악을 멈췄어요.', { exact: false }),
  ).toBeVisible();
});

test('the original CRT keeps the same playing iframe through camera and 2D fallback changes', async ({
  page,
}) => {
  test.setTimeout(60000);
  await seed(page, {
    ...initial,
    preferences: { ...initial.preferences, mode: '3d', quality: 'low' },
  });
  await mockYouTube(page);
  const model = page.waitForResponse(response =>
    response.url().endsWith('/3D/vintage-television.glb'),
  );
  await page.goto('/');
  expect((await model).ok()).toBe(true);
  const screen = page.locator('.tv-screen');
  await expect(screen).toHaveAttribute('data-projected', 'true', {
    timeout: 20000,
  });
  await page.getByRole('button', { name: '음악 켜기', exact: true }).click();
  await expect(page.getByText('재생 중', { exact: true })).toBeVisible();
  await page.evaluate(() => {
    (window as unknown as { __originalFrame: Element | null }).__originalFrame =
      document.querySelector('iframe');
  });
  const originalTransform = await screen.evaluate(
    element => element.style.transform,
  );
  await page.mouse.move(160, 260);
  await page.mouse.wheel(0, -500);
  // Wait in the browser so WebGL rendering cannot stall locator round trips.
  await page.waitForFunction(
    previousTransform => {
      const projectedScreen = document.querySelector<HTMLElement>(
        '.tv-screen[data-projected="true"]',
      );
      const transform = projectedScreen?.style.transform;
      return transform?.startsWith('matrix3d(') && transform !== previousTransform;
    },
    originalTransform,
    { timeout: 5000 },
  );
  await page.getByRole('button', { name: '방 설정', exact: true }).click();
  await page
    .getByRole('button', { name: '2D 보기', exact: true })
    .click();
  await expect(page.getByRole('img', { name: /빈티지 TV/ })).toBeVisible();
  await page
    .getByRole('button', { name: '3D 보기', exact: true })
    .click();
  await expect(screen).toHaveAttribute('data-projected', 'true');
  await page.keyboard.press('Escape');
  await page
    .locator('canvas')
    .evaluate(canvas =>
      canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true })),
    );
  await expect(page.getByRole('img', { name: /빈티지 TV/ })).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        document.querySelector('iframe') ===
        (window as unknown as { __originalFrame: Element }).__originalFrame,
    ),
  ).toBe(true);
  await expect(page.locator('iframe')).toHaveCount(1);
  await expect(page.getByText('재생 중', { exact: true })).toBeVisible();
});


test('natural end keeps the iframe and starts the next queued track', async ({ page }) => {
  const tracks = [
    { id: 'abcdefghijk', title: 'First' },
    { id: 'lmnopqrstuv', title: 'Second' },
  ];
  await seed(page, {
    ...initial,
    preferences: { ...initial.preferences, repeat: 'all' },
    playlist: tracks,
    currentId: tracks[0].id,
  });
  await mockYouTube(page);
  await page.goto('/');
  await page.getByRole('button', { name: '음악 재생', exact: true }).click();
  await expect(page.getByText('재생 중', { exact: true })).toBeVisible();
  await page.locator('iframe').evaluate(frame => frame.setAttribute('data-original', 'true'));
  await page.evaluate(() => (window as unknown as {__player: {finish(): void}}).__player.finish());
  await expect(page.getByRole('heading', {name: 'Second', exact: true})).toBeVisible();
  await expect(page.getByText('재생 중', { exact: true })).toBeVisible();
  await expect(page.locator('iframe')).toHaveAttribute('data-original', 'true');
  await expect.poll(() => page.evaluate(() => (window as unknown as {__calls: string[]}).__calls.at(-1))).toBe('play:lmnopqrstuv');
  await page.evaluate(() => (window as unknown as {__player: {finish(): void}}).__player.finish());
  await expect(page.getByRole('heading', {name: 'First', exact: true})).toBeVisible();
  await expect(page.getByText('재생 중', { exact: true })).toBeVisible();
  await expect(page.locator('iframe')).toHaveAttribute('data-original', 'true');
  await expect.poll(() => page.evaluate(() => (window as unknown as {__calls: string[]}).__calls.at(-1))).toBe('play:abcdefghijk');
  await page.getByRole('slider', {name: '음악 볼륨'}).fill('23');
  await expect.poll(() => page.evaluate(() => (window as unknown as {__player: {volume: number}}).__player.volume)).toBe(23);
  await page.getByRole('button', {name: '음악 일시정지', exact: true}).click();
  await expect(page.getByText('일시정지', {exact: true})).toBeVisible();
});

test('preview stays outside the queue until saved and then supports reorder and removal', async ({ page }) => {
  await seed(page);
  await mockYouTube(page);
  await page.goto('/');
  await openMusic(page);
  await page.route('**/api/youtube/search?*', route => route.fulfill({ json: {
    items: [{ id: 'abcdefghijk', title: 'Preview track', channelTitle: 'Test' }],
    nextPageToken: null,
  } }));
  await page.getByRole('tab', { name: 'YouTube 검색' }).click();
  const searchBox = page.getByRole('textbox', { name: 'YouTube 검색어' });
  await searchBox.fill('preview');
  await searchBox.press('Enter');
  await page.getByRole('button', { name: 'Preview track 재생', exact: true }).click();
  await expect(page.getByText('재생 중', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Preview track', exact: true })).toBeVisible();
  await openMusic(page);
  await expect(page.getByRole('tab', { name: '내 목록 · 1' })).toBeVisible();
  await page.getByRole('button', { name: 'Preview track 목록에 담기', exact: true }).click();
  await expect(page.getByRole('tab', { name: '내 목록 · 2' })).toBeVisible();
  await page.getByRole('tab', { name: /내 목록/ }).click();
  await page.getByRole('button', { name: 'Preview track 위로 이동', exact: true }).click();
  await expect(page.locator('.track-list li').first()).toContainText('Preview track');
  await page.getByRole('button', { name: 'Preview track 삭제', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: DEFAULT_ROOM.playlist[0].title, exact: true })).toBeVisible();
  await expect(page.getByText('일시정지', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator('iframe')).toHaveCount(0);
  await openMusic(page);
  await expect(page.getByRole('tab', { name: '내 목록 · 1' })).toBeVisible();
});

test('search reports unreadable responses, recovers on retry and retains a draft across close/reopen', async ({ page }) => {
  await seed(page);
  let attempt = 0;
  await page.route('**/api/youtube/search?*', route => route.fulfill({ json: ++attempt === 1 ? null : {
    items: [null, { id: 'abcdefghijk', title: 'Recovered &amp; safe', channelTitle: 'Artist' }], nextPageToken: null,
  } }));
  await page.goto('/');
  await openMusic(page);
  await page.getByRole('tab', { name: 'YouTube 검색' }).click();
  const input = page.getByRole('textbox', { name: 'YouTube 검색어' });
  await input.fill('my music');
  await input.press('Enter');
  await expect(page.getByRole('dialog', { name: '음악', exact: true }).getByRole('alert')).toHaveText('검색 결과를 읽지 못했어요. 다시 시도해 주세요.');
  await input.press('Enter');
  await expect(page.getByRole('button', { name: 'Recovered & safe 재생' })).toBeVisible();
  await input.fill('unfinished draft');
  await page.keyboard.press('Escape');
  await openMusic(page);
  await expect(input).toHaveValue('unfinished draft');
  await expect(page.getByRole('button', { name: 'Recovered & safe 재생' })).toBeVisible();
});

test('canceling and replacing a sleep deadline leaves music playing until the new deadline', async ({ page }) => {
  await seed(page);
  await mockYouTube(page);
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('button', { name: '음악 재생', exact: true }).click();
  await expect(page.getByText('재생 중', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '타이머', exact: true }).click();
  await page.getByLabel('음악을 멈출 시간').selectOption('30');
  await page.getByRole('button', { name: '예약 취소', exact: true }).click();
  await page.clock.fastForward(31 * 60000);
  await expect(page.locator('.sleep-status')).toHaveCount(0);
  await page.getByLabel('음악을 멈출 시간').selectOption('60');
  await page.getByRole('button', { name: '타이머 접기' }).click();
  await page.clock.fastForward(30 * 60000);
  await expect(page.getByText('재생 중', { exact: true })).toBeVisible();
  await page.clock.fastForward(30 * 60000);
  await expect(page.getByText('일시정지', { exact: true })).toBeVisible();
});


test('compact listening console keeps mobile controls visible and room tools return focus after dismissal', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page);
  await page.goto('/');
  await expect(page.getByRole('button', { name: '음악 재생', exact: true })).toBeInViewport();
  await expect(page.getByRole('button', { name: '음악 고르기', exact: true })).toBeInViewport();
  await expect(page.getByRole('button', { name: '노을 지는 방', exact: true })).toHaveCount(0);
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: '방 설정', exact: true }).click();
    await expect(page.getByRole('button', { name: 'TV 가까이', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: '노을 지는 방', exact: true }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: '방 설정', exact: true })).toBeFocused();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const dock = await page.locator('.player-dock').boundingBox();
  expect(dock!.x).toBeGreaterThan(0);
  expect(dock!.x * 2 + dock!.width).toBeCloseTo(390);
  expect(dock!.y + dock!.height).toBeLessThan(844);
});

test('focus lighting locks the footer lamp and restores the saved preference', async ({page}) => {
  await seed(page, { ...initial, preferences: { ...initial.preferences, lampOn: false } });
  await page.goto('/');
  const lamp = page.locator('.footer-lamp');
  await expect(lamp).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: '타이머', exact: true }).click();
  await page.getByRole('button', { name: '집중 시작' }).click();
  await expect(lamp).toHaveAttribute('aria-pressed', 'true');
  await expect(lamp).toBeDisabled();
  await page.getByRole('button', { name: '방 설정' }).click();
  const toggle = page.getByRole('switch', { name: /거실 스탠드/ });
  await expect(toggle).toHaveCount(0);
  await expect(page.getByRole('switch', { name: /움직임 줄이기/ })).toBeChecked();
  await expect(page.getByText('기기의 움직임 줄이기 설정이 적용 중이에요.')).toBeVisible();
  await expect(page.getByRole('dialog').getByText('취침 예약')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '타이머 초기화' }).click();
  await expect(lamp).toHaveAttribute('aria-pressed', 'false');
  await expect(lamp).toBeEnabled();
  await page.getByRole('button', { name: '방 설정' }).click();
  await expect(page.getByRole('heading', { name: '그래픽 품질' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '시점' })).toHaveCount(0);
});

test('one retry loads the iframe API again after a blocked request', async ({ page }) => {
  await seed(page);
  await mockYouTube(page, true);
  let requests = 0;
  await page.route('https://www.youtube.com/iframe_api', route =>
    ++requests === 1 ? route.abort() : route.fulfill({
      contentType: 'application/javascript',
      body: 'window.YT = window.mockAPI; window.onYouTubeIframeAPIReady()',
    }),
  );
  await page.goto('/');
  await page.getByRole('button', { name: '음악 재생', exact: true }).click();
  const retry = page.getByRole('button', { name: '다시 시도' });
  await expect(retry).toBeVisible({timeout: 16000});
  await retry.click();
  await expect(page.getByText('재생 중', {exact:true})).toBeVisible();
  expect(requests).toBe(2);
});

test('library tabs follow keyboard focus and free timing hides the deadline bar', async ({ page }) => {
  await seed(page);
  await page.goto('/');
  const trigger = page.getByRole('button', { name: '음악 고르기', exact: true });
  await trigger.click();
  const tabs = page.getByRole('tab');
  await expect(tabs).toHaveCount(2);
  await expect(tabs.first()).toHaveAccessibleName('내 목록 · 1');
  await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
  await tabs.first().focus();
  for (const [key, index] of [['End', 1], ['ArrowRight', 0], ['ArrowLeft', 1], ['Home', 0]] as const) {
    await page.keyboard.press(key);
    await expect(tabs.nth(index)).toBeFocused();
    await expect(tabs.nth(index)).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('[role="tab"][tabindex="0"]')).toHaveCount(1);
  }
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await page.getByRole('button', { name: '타이머', exact: true }).click();
  await expect(page.locator('.timer-progress')).toBeVisible();
  await page.getByRole('button', { name: '자유', exact: true }).click();
  await expect(page.locator('.timer-progress')).toHaveCount(0);
});

for (const touch of [false, true]) {
  test(`physical lamps and dials drive the room and player with ${touch ? 'touch' : 'mouse'}`, async ({
    browser,
    baseURL,
  }) => {
    // Desktop SwiftShader spends more time processing pointer moves and
    // rebuilding the 3D scene across reloads. Keep assertion deadlines intact.
    test.setTimeout(touch ? 60_000 : 90_000);
    const context = await browser.newContext({
      baseURL,
      viewport: touch
        ? { width: 390, height: 844 }
        : { width: 1280, height: 900 },
      hasTouch: touch,
      reducedMotion: 'reduce',
    });
    try {
      const page = await context.newPage();
      const second = { id: 'abcdefghijk', title: '새벽 산책' };
      await seed(page, {
        ...DEFAULT_ROOM,
        preferences: { ...DEFAULT_ROOM.preferences, quality: 'low' },
        playlist: [
          ...DEFAULT_ROOM.playlist,
          second,
          { id: 'bcdefghijkl', title: '창가의 재즈' },
          { id: 'cdefghijklm', title: '늦은 밤' },
          { id: 'defghijklmn', title: '마지막 곡' },
        ],
      });
      await mockYouTube(page);
      await page.goto('/');
      const screen = page.locator('.tv-screen[data-projected="true"]');
      await expect(screen).toBeVisible({ timeout: 20000 });
      const view = await screen.evaluate(e => e.style.transform);
      const canvas = await page.locator('canvas').boundingBox();
      if (!canvas) throw new Error('Missing canvas');
      // Project measured positions on the actual model into the home camera.
      const { PerspectiveCamera, Vector3, Spherical } = await import('three');
      const { width, height } = canvas;
      const radius = Math.max(5.4, (3.8 * height) / width);
      const camera = new PerspectiveCamera(48, width / height, 0.1, 40);
      camera.position.setFromSpherical(
        new Spherical(
          radius,
          1.38,
          Math.max(1.36, Math.acos(Math.min(1, 2 / radius))),
        ),
      );
      camera.position.y -= 0.12;
      camera.lookAt(0, -0.12, 0);
      camera.updateMatrixWorld();
      const project = (x: number, y: number, z: number) => {
        const v = new Vector3(x, y, z).project(camera);
        return {
          x: canvas.x + ((v.x + 1) * width) / 2,
          y: canvas.y + ((1 - v.y) * height) / 2,
        };
      };
      const click = async (p: { x: number; y: number }) =>
        touch ? page.touchscreen.tap(p.x, p.y) : page.mouse.click(p.x, p.y);
      const saved = () =>
        page.evaluate(
          key => JSON.parse(localStorage.getItem(key)!),
          STORAGE_KEY,
        );
      await click(project(-0.78, touch ? 1.51 : 0.96, touch ? 1.39 : 2.5));
      await expect
        .poll(async () => (await saved()).preferences.lampOn)
        .toBe(false);
      expect((await saved()).preferences.rightLampOn).toBe(true);
      await click(project(-0.78, touch ? 1.51 : 0.96, touch ? -1.36 : -3.05));
      await expect(page.locator('.footer-lamp').first()).toHaveAttribute(
        'aria-pressed',
        'false',
      );
      await page.locator('.footer-lamp').first().click();
      await page
        .getByRole('button', { name: '음악 켜기', exact: true })
        .click();
      await expect(page.getByText('재생 중', { exact: true })).toBeVisible();
      await page
        .locator('iframe')
        .evaluate(e => e.setAttribute('data-original', 'true'));
      const readout = page.locator('.dial-readout');
      const actualVolume = () =>
        page.evaluate(
          () =>
            (window as unknown as { __player: { volume: number } }).__player
              .volume,
        );
      const actualMute = () =>
        page.evaluate(
          () =>
            (window as unknown as { __player: { muted: boolean } }).__player
              .muted,
        );
      const cdp = await context.newCDPSession(page);
      type Point = { x: number; y: number };
      async function down(p: Point) {
        if (touch)
          await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchStart',
            touchPoints: [p],
          });
        else {
          await page.mouse.move(p.x, p.y);
          await page.mouse.down();
        }
      }
      async function move(p: Point) {
        if (touch)
          await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchMove',
            touchPoints: [p],
          });
        else await page.mouse.move(p.x, p.y);
      }
      async function up(cancel = false) {
        if (touch)
          await cdp.send('Input.dispatchTouchEvent', {
            type: cancel ? 'touchCancel' : 'touchEnd',
            touchPoints: [],
          });
        else await page.mouse.up();
      }
      // Both arcs cross the atan2 seam. All samples use current camera coordinates.
      async function arc(center: Point, r: number, from: number, to: number) {
        const point = (t: number) => ({
          x: center.x + r * Math.cos((t * Math.PI) / 180),
          y: center.y + r * Math.sin((t * Math.PI) / 180),
        });
        await down(point(from));
        for (let i = 1; i <= 8; i++)
          await move(point(from + ((to - from) * i) / 8));
      }
      const homeChannel = project(0.703, 0.549, -1.205);
      const volume = project(0.703, 0.091, -1.205);
      const originalVolume=touch ? 40 : 48;
      if (!touch) await page.getByRole('slider',{name:'음악 볼륨'}).fill('48');
      await expect(readout).toHaveCount(0);
      await click(volume);
      await expect.poll(actualMute).toBe(true);
      await expect(readout).toHaveText('음소거');
      await click(volume);
      await expect.poll(actualMute).toBe(false);
      await expect.poll(actualVolume).toBe(originalVolume);
      await arc(volume, touch ? 13 : 21, 140, 230);
      await expect.poll(actualVolume).toBeGreaterThan(70);
      await expect(readout).toBeVisible();
      const box = await readout.boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
      await up();
      await arc(volume, touch ? 13 : 21, 230, 140);
      await up();
      expect(Math.abs((await actualVolume()) - originalVolume)).toBeLessThan(3);
      await down(volume);
      await move({ x: volume.x, y: volume.y - 120 });
      await up();
      await expect.poll(actualVolume).toBe(100);
      expect(await screen.evaluate(e => e.style.transform)).toBe(view);

      // Recalculate both projected centers after an orbit and a modest zoom.
      await page.mouse.move(135, 120);
      await page.mouse.down();
      await page.mouse.move(95, 120, { steps: 5 });
      await page.mouse.up();
      await page.mouse.wheel(0, -45);
      await expect(
        page.getByRole('button', { name: '시점 초기화' }),
      ).toBeVisible();
      await page.waitForTimeout(1100);
      camera.position.setFromSpherical(
        new Spherical(
          radius * Math.exp(-45 * 0.0016),
          1.38,
          Math.max(1.36, Math.acos(Math.min(1, 2 / radius))) + 0.2,
        ),
      );
      camera.position.y -= 0.12;
      camera.lookAt(0, -0.12, 0);
      camera.updateMatrixWorld();
      const angled = await screen.evaluate(e => e.style.transform);
      const channel = project(0.703, 0.549, -1.205);
      await arc(channel, touch ? 14 : 22, 160, 200);
      await expect(readout).toHaveText('CH 02 / 05');
      await page.waitForTimeout(1250);
      await expect(readout).toBeVisible();
      await expect.poll(async () => (await saved()).currentId).toBe(second.id);
      if (touch) await up(true);
      else await up();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await arc(channel, touch ? 14 : 22, 200, 160);
      // Read the detent while held, before release starts the fade timer.
      await expect(readout).toHaveText('CH 01 / 05');
      await up();
      await expect
        .poll(async () => (await saved()).currentId)
        .toBe(DEFAULT_ROOM.currentId);
      await expect(readout).toHaveCount(0, { timeout: 2200 });
      expect(await screen.evaluate(e => e.style.transform)).toBe(angled);
      await expect(page.locator('iframe')).toHaveAttribute(
        'data-original',
        'true',
      );
      await page.getByRole('button',{name:'다음 음악',exact:true}).click();
      await down(channel);
      await expect(readout).toHaveText('CH 02 / 05');
      await up();
      await expect(page.getByRole('dialog')).toBeVisible();

      // Track changes activate the iframe. Reopening the room brings the persisted
      // selection back to the idle CRT without altering playback semantics.
      async function verifyIdleChannel(number: string, source: string) {
        await page.reload();
        await expect(screen).toBeVisible();
        const crt = screen.locator('.crt-channel');
        await expect(crt).toHaveText('CH ' + number);
        await down(homeChannel);
        await expect(readout).toHaveText('CH ' + number + ' / 05');
        await expect(readout).toBeVisible();
        await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
        });
        await expect(crt).toHaveText('CH ' + number);
        const prefix = (touch ? 'mobile-' : 'desktop-') + source;
        await page.screenshot({ path: test.info().outputPath(prefix + '-held.png') });
        // Exceed the tap slop while staying below the channel detent threshold.
        await move({ x: homeChannel.x, y: homeChannel.y - 8 });
        await up();
        await expect(readout).toHaveCount(0, { timeout: 2200 });
        await expect(crt).toHaveText('CH ' + number);
        await page.screenshot({ path: test.info().outputPath(prefix + '-faded.png') });
      }
      await verifyIdleChannel('02', 'hud');
      await arc(homeChannel, touch ? 13 : 21, 160, 200);
      await expect(readout).toHaveText('CH 03 / 05');
      await up();
      await expect.poll(async () => (await saved()).currentId).toBe('bcdefghijkl');
      await verifyIdleChannel('03', 'knob');

      // Re-open a single-track room and verify turns cannot restart the player.
      await page.evaluate(
        ({ key, room }) => localStorage.setItem(key, JSON.stringify(room)),
        {
          key: STORAGE_KEY,
          room: {
            ...DEFAULT_ROOM,
            preferences: { ...DEFAULT_ROOM.preferences, quality: 'low' },
          },
        },
      );
      await page.reload();
      await expect(screen).toBeVisible();
      camera.position.setFromSpherical(
        new Spherical(
          radius,
          1.38,
          Math.max(1.36, Math.acos(Math.min(1, 2 / radius))),
        ),
      );
      camera.position.y -= 0.12;
      camera.lookAt(0, -0.12, 0);
      camera.updateMatrixWorld();
      await arc(project(0.703, 0.549, -1.205), touch ? 13 : 21, 150, 240);
      await expect(readout).toHaveText('CH 01 / 01탭해서 곡 추가');
      await expect(screen.locator('.crt-channel')).toHaveText('CH 01');
      await up();
      await expect(readout).toHaveCount(0, { timeout: 2200 });
      await expect(page.locator('iframe')).toHaveCount(0);
      await expect(page.getByRole('dialog')).toHaveCount(0);
    } finally {
      await context.close();
    }
  });
}
