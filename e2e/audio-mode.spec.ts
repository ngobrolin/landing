import { test, expect, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { resolveSlug } from '../src/lib/slug';
import { stubAudio } from './helpers/audio';

interface RawEpisode {
  videoId: string;
  title: string;
  slug?: string;
  publishedAt: string;
  audioUrl?: string;
  audioDuration?: number;
  audioFileSize?: number;
}

const EPISODES: RawEpisode[] = JSON.parse(
  readFileSync(join(process.cwd(), 'src/data/episodes.json'), 'utf-8')
);
const jsonIds = (folder: string) =>
  new Set(
    readdirSync(join(process.cwd(), 'src/data', folder))
      .filter((f) => f.endsWith('.json'))
      .map((f) => f.replace(/\.json$/, ''))
  );
const TRANSCRIPT_IDS = jsonIds('transcripts');
const ARTICLE_IDS = jsonIds('articles');

const hasAudio = (ep: RawEpisode) => !!(ep.audioUrl && ep.audioDuration && ep.audioFileSize);
const pathOf = (ep: RawEpisode) => `/episodes/${resolveSlug(ep)}`;

const withAudio = EPISODES.find((ep) => hasAudio(ep) && TRANSCRIPT_IDS.has(ep.videoId) && !ARTICLE_IDS.has(ep.videoId));
const withoutAudio = EPISODES.find((ep) => !hasAudio(ep));

const MODE_KEY = 'ngobrolin:media-mode';
const RATE_KEY = 'ngobrolin:playback-rate';

/** Never let a test reach YouTube; an activated embed gets a blank frame. */
async function stubYouTube(page: Page) {
  await page.route('https://www.youtube-nocookie.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: '<html><body></body></html>' })
  );
  await page.route('https://www.youtube.com/**', (route) => route.abort());
}

function modeToggle(page: Page) {
  return page.getByRole('group', { name: 'Mode pemutar' });
}

async function audioState(page: Page) {
  return page.getByTestId('episode-audio').evaluate((el) => {
    const a = el as HTMLAudioElement;
    return {
      paused: a.paused,
      currentTime: a.currentTime,
      playbackRate: a.playbackRate,
      src: a.getAttribute('src'),
    };
  });
}

test.describe('Audio-only mode', () => {
  test.beforeAll(() => {
    expect(withAudio, 'an episode with audio, a transcript and no article').toBeTruthy();
  });

  test.beforeEach(async ({ page }) => {
    await stubYouTube(page);
  });

  test('defaults to video and fetches no audio until asked', async ({ page }) => {
    const requested = await stubAudio(page);
    await page.goto(pathOf(withAudio!));

    const toggle = modeToggle(page);
    await expect(toggle).toBeVisible();
    await expect(toggle.getByRole('button', { name: 'Video' })).toHaveAttribute('aria-pressed', 'true');
    await expect(toggle.getByRole('button', { name: 'Audio saja' })).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('lite-youtube')).toBeVisible();
    await expect(page.getByTestId('audio-player')).toBeHidden();

    // Switching mode alone must not download an 80 MB file either.
    await toggle.getByRole('button', { name: 'Audio saja' }).click();
    await expect(page.getByTestId('audio-player')).toBeVisible();
    await page.waitForTimeout(300);
    expect(requested).toEqual([]);
    expect((await audioState(page)).src).toBeNull();
  });

  test('audio mode shows a real player with standard controls and hides the video', async ({ page }) => {
    await stubAudio(page);
    await page.goto(pathOf(withAudio!));
    await modeToggle(page).getByRole('button', { name: 'Audio saja' }).click();

    const player = page.getByTestId('audio-player');
    await expect(player).toBeVisible();
    await expect(page.locator('lite-youtube')).toBeHidden();
    await expect(player.getByRole('button', { name: 'Putar audio' })).toBeVisible();
    await expect(player.getByRole('slider', { name: 'Posisi audio' })).toBeVisible();
    await expect(player.getByRole('button', { name: /Mundur 15 detik/ })).toBeVisible();
    await expect(player.getByRole('button', { name: /Maju 30 detik/ })).toBeVisible();
    await expect(player.getByRole('group', { name: 'Kecepatan putar' })).toBeVisible();

    await player.getByRole('button', { name: 'Putar audio' }).click();
    await expect.poll(async () => (await audioState(page)).paused).toBe(false);
    expect((await audioState(page)).src).toBe(withAudio!.audioUrl);
    await expect(player.getByRole('button', { name: 'Jeda audio' })).toBeVisible();

    await player.getByRole('button', { name: 'Jeda audio' }).click();
    await expect.poll(async () => (await audioState(page)).paused).toBe(true);
  });

  test('playback speed offers 1x, 1.5x and 2x and is remembered', async ({ page }) => {
    await stubAudio(page);
    await page.goto(pathOf(withAudio!));
    await modeToggle(page).getByRole('button', { name: 'Audio saja' }).click();

    const speed = page.getByRole('group', { name: 'Kecepatan putar' });
    await expect(speed.getByRole('button')).toHaveText(['1x', '1.5x', '2x']);
    await expect(speed.getByRole('button', { name: '1x' })).toHaveAttribute('aria-pressed', 'true');

    await speed.getByRole('button', { name: '1.5x' }).click();
    await expect(speed.getByRole('button', { name: '1.5x' })).toHaveAttribute('aria-pressed', 'true');
    await expect(speed.getByRole('button', { name: '1x' })).toHaveAttribute('aria-pressed', 'false');
    expect((await audioState(page)).playbackRate).toBe(1.5);

    // Loading the source resets playbackRate to defaultPlaybackRate, so the
    // chosen speed has to survive the first play.
    await page.getByRole('button', { name: 'Putar audio' }).click();
    await expect.poll(async () => (await audioState(page)).paused).toBe(false);
    expect((await audioState(page)).playbackRate).toBe(1.5);

    await page.reload();
    expect(await page.evaluate((k) => localStorage.getItem(k), RATE_KEY)).toBe('1.5');
    await expect(
      page.getByRole('group', { name: 'Kecepatan putar' }).getByRole('button', { name: '1.5x' })
    ).toHaveAttribute('aria-pressed', 'true');
  });

  test('the mode preference survives a reload and switching back', async ({ page }) => {
    await stubAudio(page);
    await page.goto(pathOf(withAudio!));
    await modeToggle(page).getByRole('button', { name: 'Audio saja' }).click();
    expect(await page.evaluate((k) => localStorage.getItem(k), MODE_KEY)).toBe('audio');

    await page.reload();
    await expect(page.getByTestId('audio-player')).toBeVisible();
    await expect(page.locator('lite-youtube')).toBeHidden();

    await modeToggle(page).getByRole('button', { name: 'Video' }).click();
    expect(await page.evaluate((k) => localStorage.getItem(k), MODE_KEY)).toBe('video');
    await page.reload();
    await expect(page.locator('lite-youtube')).toBeVisible();
    await expect(page.getByTestId('audio-player')).toBeHidden();
  });

  test('switching to video pauses the audio and hands back the media controls', async ({ page }) => {
    await stubAudio(page);
    await page.goto(pathOf(withAudio!));
    await modeToggle(page).getByRole('button', { name: 'Audio saja' }).click();
    await page.getByRole('button', { name: 'Putar audio' }).click();
    await expect.poll(async () => (await audioState(page)).paused).toBe(false);
    const sessionTitle = () => page.evaluate(() => navigator.mediaSession?.metadata?.title ?? null);
    await expect.poll(sessionTitle).not.toBeNull();

    await modeToggle(page).getByRole('button', { name: 'Video' }).click();
    await expect.poll(async () => (await audioState(page)).paused).toBe(true);
    await expect(page.locator('lite-youtube')).toBeVisible();
    // Lock-screen controls must not keep driving a player that is hidden.
    expect(await sessionTitle()).toBeNull();
  });

  test('the video picks up where the audio was, and from zero after a seek back', async ({ page }) => {
    await page.goto(pathOf(withAudio!));
    const toggle = modeToggle(page);
    const slider = page.getByRole('slider', { name: 'Posisi audio' });
    const params = () => page.locator('lite-youtube').getAttribute('params');

    await toggle.getByRole('button', { name: 'Audio saja' }).click();
    await slider.fill('60');
    await toggle.getByRole('button', { name: 'Video' }).click();
    expect(await params()).toBe('enablejsapi=1&start=60');

    await toggle.getByRole('button', { name: 'Audio saja' }).click();
    await slider.fill('0');
    await toggle.getByRole('button', { name: 'Video' }).click();
    expect(await params()).toBe('enablejsapi=1');
  });

  test('switching to audio stops a video that was already playing', async ({ page }) => {
    await stubAudio(page);
    await page.goto(pathOf(withAudio!));
    await page.locator('lite-youtube').click();
    await expect(page.locator('lite-youtube iframe')).toHaveCount(1);

    await modeToggle(page).getByRole('button', { name: 'Audio saja' }).click();
    // A hidden iframe keeps playing; the frame has to go.
    await expect(page.locator('lite-youtube iframe')).toHaveCount(0);

    // And the embed still works when the reader comes back to it.
    await modeToggle(page).getByRole('button', { name: 'Video' }).click();
    await page.locator('lite-youtube').click();
    await expect(page.locator('lite-youtube iframe')).toHaveCount(1);
  });

  test('a transcript timecode seeks the audio, not the hidden video, in audio mode', async ({ page }) => {
    await stubAudio(page);
    await page.goto(pathOf(withAudio!));
    await modeToggle(page).getByRole('button', { name: 'Audio saja' }).click();

    await page.locator('#transcript-details > summary').click();
    const stamp = page
      .locator('#transcript-details .timestamp-seek-btn')
      .filter({ has: page.locator('xpath=self::*[number(@data-seek-time) > 5 and number(@data-seek-time) < 100]') })
      .first();
    const seconds = Number(await stamp.getAttribute('data-seek-time'));
    await stamp.click();

    await expect.poll(async () => (await audioState(page)).paused).toBe(false);
    // The seek lands once metadata arrives, a moment after play starts.
    await expect
      .poll(async () => (await audioState(page)).currentTime)
      .toBeGreaterThanOrEqual(seconds - 1);
    await expect(page.locator('lite-youtube')).not.toHaveClass(/lyt-activated/);
  });

  /** Opens the full transcript and returns a timecode the two-minute stub can reach. */
  async function earlyStamp(page: Page) {
    await page.locator('#transcript-details > summary').click();
    const stamp = page
      .locator('#transcript-details .timestamp-seek-btn')
      .filter({ has: page.locator('xpath=self::*[number(@data-seek-time) > 5 and number(@data-seek-time) < 100]') })
      .first();
    await stamp.scrollIntoViewIfNeeded();
    return stamp;
  }

  test('a timecode clicked below the player plays in the pinned bar and keeps the page still', async ({ page }) => {
    await stubAudio(page);
    await page.goto(pathOf(withAudio!));

    const stamp = await earlyStamp(page);
    await expect(page.getByTestId('video-player')).not.toBeInViewport();
    const seconds = Number(await stamp.getAttribute('data-seek-time'));
    const top = async () => Math.round((await stamp.boundingBox())!.y);
    const before = await top();
    await stamp.evaluate((el) => {
      const start = el.getBoundingClientRect().top;
      const track = () => {
        const drift = Math.abs(el.getBoundingClientRect().top - start);
        document.body.dataset.maxDrift = String(Math.max(drift, Number(document.body.dataset.maxDrift ?? 0)));
        requestAnimationFrame(track);
      };
      track();
    });
    await stamp.click();

    const bar = page.getByTestId('pinned-player');
    await expect(bar).toBeVisible();
    await expect.poll(async () => (await audioState(page)).paused).toBe(false);
    await expect.poll(async () => (await audioState(page)).currentTime).toBeGreaterThanOrEqual(seconds - 1);
    await expect(page.locator('lite-youtube')).not.toHaveClass(/lyt-activated/);
    // The player above changes height when audio takes over; the line the reader clicked must not move.
    await expect.poll(top).toBeGreaterThanOrEqual(before - 2);
    expect(await top()).toBeLessThanOrEqual(before + 2);
    expect(Number(await page.locator('body').getAttribute('data-max-drift'))).toBeLessThanOrEqual(2);
    // Audio took over for this visit; the reader never chose it.
    expect(await page.evaluate((key) => window.localStorage.getItem(key), MODE_KEY)).toBeNull();

    await bar.getByRole('button', { name: 'Jeda audio' }).click();
    await expect.poll(async () => (await audioState(page)).paused).toBe(true);
  });

  test('a timecode the pinned bar would cover moves just clear of it', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await stubAudio(page);
    await page.goto(pathOf(withAudio!));

    const stamp = await earlyStamp(page);
    await stamp.evaluate((el) => {
      window.scrollBy({ top: el.getBoundingClientRect().bottom + 6 - window.innerHeight, behavior: 'instant' });
    });
    await expect(stamp).toBeInViewport({ ratio: 1 });
    await stamp.click();

    const bar = page.getByTestId('pinned-player');
    await expect(bar).toBeVisible();
    const gapAboveBar = async () => {
      const [line, cover] = await Promise.all([stamp.boundingBox(), bar.boundingBox()]);
      return cover!.y - (line!.y + line!.height);
    };
    await expect.poll(gapAboveBar).toBeGreaterThanOrEqual(0);
    expect(await gapAboveBar()).toBeLessThan(2);
    await expect(stamp).toBeFocused();
  });

  test('the pinned bar leads back to the player and then gets out of the way', async ({ page }) => {
    await stubAudio(page);
    await page.goto(pathOf(withAudio!));

    await (await earlyStamp(page)).click();
    const bar = page.getByTestId('pinned-player');
    await expect(bar).toBeVisible();

    await bar.getByRole('button', { name: 'Ke pemutar' }).click();
    await expect(page.getByTestId('audio-player')).toBeInViewport();
    await expect(bar).toBeHidden();
  });

  test('a short screen always shows a pause button while a timecode plays', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await stubAudio(page);
    await page.goto(pathOf(withAudio!));

    await (await earlyStamp(page)).click();
    await expect.poll(async () => (await audioState(page)).paused).toBe(false);

    const media = page.locator('[data-episode-media]');
    const playerPause = page.getByTestId('audio-player').getByRole('button', { name: 'Jeda audio' });
    const bar = page.getByTestId('pinned-player');
    await media.evaluate((el) => {
      const { top, height } = el.getBoundingClientRect();
      window.scrollBy({ top: top + height * 0.55 - window.innerHeight, behavior: 'instant' });
    });
    await expect(media).toBeInViewport({ ratio: 0.5 });
    await expect(playerPause).not.toBeInViewport();
    await expect(bar.getByRole('button', { name: 'Jeda audio' })).toBeInViewport({ ratio: 1 });

    await bar.getByRole('button', { name: 'Ke pemutar' }).press('Enter');
    await expect(playerPause).toBeInViewport({ ratio: 1 });
    await expect(bar).toBeHidden();
    await expect(playerPause).toBeFocused();
  });

  async function playInPlayer(page: Page) {
    await stubAudio(page);
    await page.goto(pathOf(withAudio!));
    await modeToggle(page).getByRole('button', { name: 'Audio saja' }).click();
    const player = page.getByTestId('audio-player');
    await player.getByRole('button', { name: 'Putar audio' }).click();
    await expect(player.getByRole('button', { name: 'Jeda audio' })).toBeVisible();
    return player;
  }

  test('audio started in the player keeps a pause button after scrolling away', async ({ page }) => {
    const player = await playInPlayer(page);

    const bar = page.getByTestId('pinned-player');
    await expect(bar).toBeHidden();
    await earlyStamp(page);
    await expect(player).not.toBeInViewport();
    await bar.getByRole('button', { name: 'Jeda audio' }).click();
    await expect.poll(async () => (await audioState(page)).paused).toBe(true);
    await expect(bar.getByRole('button', { name: 'Putar audio' })).toBeVisible();
  });

  test('the pinned bar never covers the link that takes keyboard focus', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await playInPlayer(page);
    await earlyStamp(page);
    const bar = page.getByTestId('pinned-player');
    await expect(bar).toBeVisible();

    const stamps = page.locator('#transcript-details .timestamp-seek-btn');
    const next = stamps.nth(6);
    const gapAboveBar = async () => {
      const [link, cover] = await Promise.all([next.boundingBox(), bar.boundingBox()]);
      return cover!.y - (link!.y + link!.height);
    };
    await next.evaluate((el) => {
      window.scrollBy({ top: el.getBoundingClientRect().bottom + 6 - window.innerHeight, behavior: 'instant' });
    });
    await expect.poll(gapAboveBar).toBeLessThan(0);
    await stamps.nth(5).evaluate((el: HTMLElement) => el.focus({ preventScroll: true }));
    await page.keyboard.press('Tab');
    await expect(next).toBeFocused();
    await expect.poll(gapAboveBar).toBeGreaterThanOrEqual(0);
  });

  test('the header and scroll buttons stay clickable while the pinned bar shows', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await playInPlayer(page);
    await earlyStamp(page);
    const bar = page.getByTestId('pinned-player');
    await expect(bar).toBeVisible();

    await page.getByRole('button', { name: 'Ke bawah halaman' }).click({ trial: true });
    await page.getByRole('button', { name: 'Ke atas halaman' }).click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect(bar).toBeVisible();
    await page.getByRole('banner').getByRole('link', { name: 'Ngobrolin WEB' }).click();
    await expect(page).toHaveURL('/');
  });

  test('every footer control scrolls clear of the pinned bar', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await playInPlayer(page);
    await earlyStamp(page);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.getByRole('link', { name: 'Lompat ke konten utama' }).focus();
    await page.keyboard.press('Tab');

    const controls = page.getByRole('contentinfo').locator('a, button');
    await expect(controls).toHaveCount(6);
    const covered = () =>
      controls.evaluateAll((elements) => {
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
        return elements
          .filter((el) => {
            const { left, right, top, bottom } = el.getBoundingClientRect();
            return [top + 1, bottom - 1].some((y) => !el.contains(document.elementFromPoint((left + right) / 2, y)));
          })
          .map((el) => el.textContent!.trim());
      });
    await expect.poll(covered).toEqual([]);
    await expect(page.getByTestId('pinned-player')).toBeVisible();
  });

  test('the pinned bar outlasts an outside pause only while it holds focus', async ({ page }) => {
    await playInPlayer(page);
    const stamp = await earlyStamp(page);
    const bar = page.getByTestId('pinned-player');
    const showPlayer = bar.getByRole('button', { name: 'Ke pemutar' });
    await showPlayer.focus();
    await page.getByTestId('episode-audio').evaluate((el) => (el as HTMLAudioElement).pause());

    await expect(page.getByTestId('audio-player').locator('[data-audio-play]')).toHaveAttribute('aria-label', 'Putar audio');
    await expect(showPlayer).toBeInViewport({ ratio: 1 });
    await expect(showPlayer).toBeFocused();
    await expect(bar.getByRole('button', { name: 'Putar audio' })).toBeVisible();

    await page.keyboard.press('Shift+Tab');
    await expect(bar.getByRole('button', { name: 'Putar audio' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(showPlayer).toBeFocused();
    await stamp.evaluate((el: HTMLElement) => el.focus({ preventScroll: true }));
    await expect(bar).toBeHidden();
    await expect(stamp).toBeFocused();
  });

  test('the pinned bar takes over as soon as any part of the pause button is clipped', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    const player = await playInPlayer(page);
    const pause = player.getByRole('button', { name: 'Jeda audio' });
    const bar = page.getByTestId('pinned-player');
    const align = (edge: 'top' | 'bottom', offset: number) =>
      pause.evaluate((button, target) => {
        const media = button.closest<HTMLElement>('[data-episode-media]')!;
        const distance = () => {
          const rect = button.getBoundingClientRect();
          return target.edge === 'top' ? rect.top : rect.bottom - window.innerHeight;
        };
        document.documentElement.style.overflowAnchor = 'none';
        media.style.paddingTop = '0px';
        window.scrollBy({ top: Math.ceil(distance()) + 1, behavior: 'instant' });
        media.style.paddingTop = `${target.offset - distance()}px`;
        return distance();
      }, { edge, offset });

    for (const [edge, clipped] of [['bottom', 0.25], ['top', -0.25]] as const) {
      expect(await align(edge, 0)).toBe(0);
      await expect(bar).toBeHidden();
      expect(await align(edge, clipped)).toBe(clipped);
      await expect(bar).toBeVisible();
      expect(await align(edge, 0)).toBe(0);
      await expect(bar).toBeHidden();
    }
  });

  test('a failed load from the pinned bar brings the reader back to the notice', async ({ page }) => {
    await stubAudio(page, 'fail');
    await page.goto(pathOf(withAudio!));

    await (await earlyStamp(page)).click();

    await expect(page.getByTestId('media-notice')).toContainText('Audio gagal dimuat');
    await expect(page.getByTestId('media-notice')).toBeInViewport();
    await expect(page.getByTestId('pinned-player')).toBeHidden();
    await expect(page.locator('lite-youtube')).toBeVisible();
  });

  test('the pinned bar does not follow the reader to the next episode', async ({ page }) => {
    await stubAudio(page);
    await page.goto(pathOf(withAudio!));

    await (await earlyStamp(page)).click();
    await expect(page.getByTestId('pinned-player')).toBeVisible();

    await page.getByTestId('related-episode').first().click();
    await expect(page).not.toHaveURL(new RegExp(`${resolveSlug(withAudio!)}/?$`));
    await expect(page.getByTestId('pinned-player')).toBeHidden();
  });

  test('an episode without audio still scrolls a timecode up to the video', async ({ page }) => {
    test.skip(!withoutAudio || !TRANSCRIPT_IDS.has(withoutAudio.videoId), 'every episode has audio');
    await page.goto(pathOf(withoutAudio!));

    await page.locator('[data-transcript-jump] .timestamp-seek-btn').first().click();
    await expect(page.locator('lite-youtube')).toHaveAttribute('params', /autoplay=1&start=0$/);
    await expect(page.locator('lite-youtube')).toBeInViewport();
    await expect(page.getByTestId('pinned-player')).toHaveCount(0);
  });

  test('falls back to the video when the audio fails to load', async ({ page }) => {
    await stubAudio(page, 'fail');
    await page.goto(pathOf(withAudio!));
    await modeToggle(page).getByRole('button', { name: 'Audio saja' }).click();
    await page.getByRole('button', { name: 'Putar audio' }).click();

    await expect(page.locator('lite-youtube')).toBeVisible();
    await expect(page.getByTestId('audio-player')).toBeHidden();
    await expect(page.getByTestId('media-notice')).toContainText('Audio');
    await expect(modeToggle(page).getByRole('button', { name: 'Video' })).toHaveAttribute('aria-pressed', 'true');
    // A transient failure must not silently erase the reader's choice.
    expect(await page.evaluate((k) => localStorage.getItem(k), MODE_KEY)).toBe('audio');
  });

  test('an episode without audio shows the video and says why', async ({ page }) => {
    // The archive is being backfilled. Once every episode has audio this
    // state no longer exists in the build, which is the goal rather than a
    // failure; getEpisodeAudio's unit tests still cover the rule itself.
    test.skip(!withoutAudio, 'every episode has audio');
    await page.goto(pathOf(withoutAudio!));
    await page.evaluate((k) => localStorage.setItem(k, 'audio'), MODE_KEY);
    await page.reload();

    await expect(page.locator('lite-youtube')).toBeVisible();
    await expect(modeToggle(page)).toHaveCount(0);
    await expect(page.getByTestId('audio-player')).toHaveCount(0);
    await expect(page.getByTestId('media-notice')).toBeVisible();

    // Readers who never chose audio see nothing extra.
    await page.evaluate((k) => localStorage.removeItem(k), MODE_KEY);
    await page.reload();
    await expect(page.getByTestId('media-notice')).toBeHidden();
  });

  test('works when localStorage is unavailable', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    // The comments widget (utteranc.es) reads localStorage unguarded and
    // throws on its own; it is third-party and not what this test is about.
    await page.route('https://utteranc.es/**', (route) => route.abort());
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() {
          throw new DOMException('blocked', 'SecurityError');
        },
      });
    });
    await stubAudio(page);
    await page.goto(pathOf(withAudio!));

    await modeToggle(page).getByRole('button', { name: 'Audio saja' }).click();
    await expect(page.getByTestId('audio-player')).toBeVisible();
    await page.getByRole('group', { name: 'Kecepatan putar' }).getByRole('button', { name: '2x' }).click();
    expect((await audioState(page)).playbackRate).toBe(2);
    expect(errors).toEqual([]);
  });

  test('is keyboard operable', async ({ page }) => {
    await stubAudio(page);
    await page.goto(pathOf(withAudio!));

    await modeToggle(page).getByRole('button', { name: 'Audio saja' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('audio-player')).toBeVisible();

    await page.getByRole('button', { name: 'Putar audio' }).focus();
    await page.keyboard.press('Space');
    await expect.poll(async () => (await audioState(page)).paused).toBe(false);

    const slider = page.getByRole('slider', { name: 'Posisi audio' });
    await expect(slider).toHaveAttribute('aria-valuetext', /dari/);
  });

  test('survives client-side navigation without initialising twice', async ({ page }) => {
    await stubAudio(page);
    // Two neighbouring episodes that both have audio, so prev/next links
    // move between players with the client router.
    const sorted = [...EPISODES].sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );
    const i = sorted.findIndex((ep, n) => hasAudio(ep) && sorted[n + 1] && hasAudio(sorted[n + 1]));
    expect(i, 'neighbouring audio episodes').toBeGreaterThanOrEqual(0);
    const [newer, older] = [sorted[i], sorted[i + 1]];

    await page.goto(pathOf(newer));
    await page.waitForLoadState('load');
    await modeToggle(page).getByRole('button', { name: 'Audio saja' }).click();
    await page.evaluate(() => ((window as unknown as { __noReload: boolean }).__noReload = true));

    // Generous timeouts: under a full parallel suite the router's fetch of the
    // next page is the slow part, not anything this test is checking.
    await page.getByRole('link', { name: /Episode Sebelumnya/ }).click();
    await expect(page).toHaveURL(new RegExp(resolveSlug(older)), { timeout: 15_000 });
    await expect(page.getByTestId('audio-player')).toBeVisible();
    await page.getByRole('link', { name: /Episode Selanjutnya/ }).click();
    await expect(page).toHaveURL(new RegExp(resolveSlug(newer)), { timeout: 15_000 });
    expect(await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);

    await expect(page.getByTestId('audio-player')).toBeVisible();
    // One click, one toggle: a duplicated listener would play then pause.
    await page.getByRole('button', { name: 'Putar audio' }).click();
    await expect.poll(async () => (await audioState(page)).paused).toBe(false);
    await page.waitForTimeout(200);
    expect((await audioState(page)).paused).toBe(false);
    expect((await audioState(page)).src).toBe(newer.audioUrl);
  });

  // Astro encodes transition:name into a CSS ident (every `_` becomes `__`), so
  // the test compares the encoded names the page renders, never the raw slug.
  const morphCases = [
    ['a plain video id', EPISODES.find((ep) => hasAudio(ep) && !resolveSlug(ep).includes('_'))],
    ['a leading-underscore video id', EPISODES.find((ep) => hasAudio(ep) && resolveSlug(ep).startsWith('_'))],
  ] as const;

  for (const [label, episode] of morphCases) {
    test(`the episode media keeps one visible morph target in either mode (${label})`, async ({ page }) => {
      expect(episode, `an audio episode with ${label}`).toBeDefined();

      await page.goto(pathOf(episode!));
      const scoped = page.locator('[data-episode-media] [data-astro-transition-scope]');
      const visibleNames = () =>
        scoped.evaluateAll((els) =>
          els
            .filter((el) => (el as HTMLElement).offsetParent !== null)
            .map((el) => getComputedStyle(el).viewTransitionName)
        );

      // Two elements carrying one name is only valid while one is not rendered.
      await expect(page.getByTestId('video-player')).toBeVisible();
      const initial = await visibleNames();
      expect(initial).toHaveLength(1);
      const [cardName] = initial;
      expect(cardName).toMatch(/^episode-thumbnail-/);
      await modeToggle(page).getByRole('button', { name: 'Audio saja' }).click();
      await expect(page.getByTestId('audio-player')).toBeVisible();
      expect(await visibleNames()).toEqual([cardName]);
      await modeToggle(page).getByRole('button', { name: 'Video' }).click();
      await expect(page.getByTestId('video-player')).toBeVisible();
      expect(await visibleNames()).toEqual([cardName]);
    });
  }

  test('fits a small screen', async ({ page }) => {
    await stubAudio(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(pathOf(withAudio!));
    await modeToggle(page).getByRole('button', { name: 'Audio saja' }).click();
    await expect(page.getByTestId('audio-player')).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
    const box = await page.getByRole('button', { name: 'Putar audio' }).boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
  });

  /**
   * Real boxes for the controls row. The transport is measured from the left
   * edge of back-15 to the right edge of forward-30, and the speed row as the
   * "Kecepatan" label plus the rate group, which stay on one line.
   */
  async function controlsLayout(page: Page) {
    const player = page.getByTestId('audio-player');
    const box = async (locator: ReturnType<Page['locator']>) => (await locator.boundingBox())!;
    const back = await box(player.getByRole('button', { name: 'Mundur 15 detik' }));
    const play = await box(player.getByRole('button', { name: 'Putar audio' }));
    const forward = await box(player.getByRole('button', { name: 'Maju 30 detik' }));
    const label = await box(player.getByText('Kecepatan', { exact: true }));
    const rates = await box(player.getByRole('group', { name: 'Kecepatan putar' }));
    const rateButtons = await player
      .getByRole('group', { name: 'Kecepatan putar' })
      .getByRole('button')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON() as DOMRect));
    const content = await player.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      const left = rect.left + el.clientLeft + parseFloat(style.paddingLeft);
      const right = rect.left + el.clientLeft + el.clientWidth - parseFloat(style.paddingRight);
      return { left, right, centre: rect.left + rect.width / 2 };
    });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    const span = (a: { x: number; y: number; width: number; height: number }[]) => {
      const left = Math.min(...a.map((b) => b.x));
      const right = Math.max(...a.map((b) => b.x + b.width));
      const top = Math.min(...a.map((b) => b.y));
      const bottom = Math.max(...a.map((b) => b.y + b.height));
      return { left, right, top, bottom, centreX: (left + right) / 2, centreY: (top + bottom) / 2 };
    };
    return {
      back,
      play,
      forward,
      rateButtons,
      content,
      overflow,
      transport: span([back, play, forward]),
      speed: span([label, rates]),
    };
  }

  async function openAudioAt(page: Page, width: number, height: number) {
    await stubAudio(page);
    await page.setViewportSize({ width, height });
    await page.goto(pathOf(withAudio!));
    await modeToggle(page).getByRole('button', { name: 'Audio saja' }).click();
    await expect(page.getByTestId('audio-player')).toBeVisible();
  }

  for (const width of [360, 390, 430]) {
    test(`centres the transport and speed rows at ${width}px`, async ({ page }) => {
      await openAudioAt(page, width, 844);
      const l = await controlsLayout(page);
      const centre = l.content.centre;

      expect(Math.abs(l.transport.centreX - centre), 'transport group centred on the card').toBeLessThanOrEqual(1);
      expect(Math.abs(l.play.x + l.play.width / 2 - centre), 'play button centred on the card').toBeLessThanOrEqual(1);
      const gapBefore = l.play.x - (l.back.x + l.back.width);
      const gapAfter = l.forward.x - (l.play.x + l.play.width);
      expect(Math.abs(gapBefore - gapAfter), 'back→play gap equals play→forward gap').toBeLessThanOrEqual(1);

      expect(Math.abs(l.speed.centreX - centre), 'speed row centred on the card').toBeLessThanOrEqual(1);
      expect(l.speed.top, 'speed row sits below the transport').toBeGreaterThanOrEqual(l.transport.bottom);

      for (const b of [l.back, l.play, l.forward, ...l.rateButtons]) {
        expect(b.width).toBeGreaterThanOrEqual(44);
        expect(b.height).toBeGreaterThanOrEqual(44);
      }
      expect(l.overflow).toBeLessThanOrEqual(0);
    });
  }

  for (const width of [640, 1280]) {
    test(`keeps transport left and speed right on one row at ${width}px`, async ({ page }) => {
      await openAudioAt(page, width, 900);
      const l = await controlsLayout(page);

      expect(Math.abs(l.transport.centreY - l.speed.centreY), 'one row').toBeLessThanOrEqual(2);
      expect(Math.abs(l.transport.left - l.content.left), 'transport at the left content edge').toBeLessThanOrEqual(1);
      expect(Math.abs(l.speed.right - l.content.right), 'speed at the right content edge').toBeLessThanOrEqual(1);
      expect(l.overflow).toBeLessThanOrEqual(0);
    });
  }
});
