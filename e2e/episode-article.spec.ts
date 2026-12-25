import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { EpisodeArticle } from '../src/lib/episode-articles';
import { stubAudio } from './helpers/audio';

const episodes: { videoId: string; slug: string; audioDuration?: number }[] =
  JSON.parse(readFileSync('src/data/episodes.json', 'utf8'));
const article: EpisodeArticle =
  JSON.parse(readFileSync('src/data/articles/3C-psD7dx9w.json', 'utf8'));

const episode = episodes.find(({ videoId }) => videoId === '3C-psD7dx9w')!;
const path = `/episodes/${episode.slug}/`;

test('article keeps its transcript on a linked, searchable page with player timecodes', async ({ page, request }) => {
  const initial = await request.get(path);
  expect(initial.ok()).toBe(true);
  expect(await initial.text()).not.toContain('data-transcript-container');

  const [markdown, index] = await Promise.all([
    request.get(`${path.slice(0, -1)}.md`),
    request.get('/llms-full.txt'),
  ]);
  expect(markdown.ok()).toBe(true);
  expect(index.ok()).toBe(true);
  const episodeText = await markdown.text();
  const indexText = await index.text();
  const jwtEntry = indexText.split('\n## EP ').find((entry) => entry.includes(path))!;
  for (const text of [episodeText, jwtEntry]) {
    expect(text).toContain(article.heading);
    expect(text).toContain(article.intro);
    expect(text).toContain('| Aspek | JWT bertanda tangan | Session di server |');
    expect(text).toContain('Kapan session lebih masuk akal?');
    expect(text).toContain(`${path}transcript/`);
    expect(text).not.toContain('## Ringkasan');
    expect(text).not.toContain('## Poin Penting');
    expect(text).not.toContain('Key points:');
  }

  const legacy = episodes.find(({ videoId }) => videoId === 'k-4ZMXMGISA')!;
  const legacySummary = JSON.parse(readFileSync(`src/data/summaries/${legacy.videoId}.json`, 'utf8'));
  const legacyExport = await request.get(`/episodes/${legacy.slug}.md`);
  expect(legacyExport.ok()).toBe(true);
  expect(await legacyExport.text()).toContain(`## Ringkasan\n\n${legacySummary.brief}`);
  const legacyEntry = indexText.split('\n## EP ').find((entry) => entry.includes(`/episodes/${legacy.slug}/`))!;
  expect(legacyEntry).toContain(legacySummary.brief);
  expect(legacyEntry).toContain('Key points:');

  await stubAudio(page, 'ok', episode.audioDuration);
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1, name: article.heading })).toBeVisible();
  await expect(page).toHaveTitle(article.seoTitle);
  await expect(page.getByTestId('episode-key-points')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Kapan session lebih masuk akal?' })).toBeVisible();

  const table = page.getByRole('table', { name: 'JWT atau session di server?' });
  await expect(table.getByRole('columnheader', { name: 'JWT bertanda tangan' })).toBeVisible();
  await expect(table.getByRole('rowheader')).toHaveCount(5);

  await page.getByRole('link', { name: '1:08:40' }).click();
  await expect(page.locator('[data-audio-seek]')).toHaveValue('4120');

  await page.getByRole('link', { name: 'Baca dan cari transkrip' }).click();
  await expect(page).toHaveURL(`${path}transcript/`);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow');
  await expect(page.locator('html')).not.toHaveAttribute('data-astro-transition');
  const search = page.locator('#transcript-search-input');
  await search.evaluate((input) => input.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await search.fill('session');
  const result = page.locator('[data-transcript-result]').first();
  await expect(result).toBeVisible();
  const timecode = result.locator('[data-seek-time]');
  const time = Number(await timecode.getAttribute('data-seek-time'));
  await timecode.evaluate((button) => {
    window.scrollBy({ top: button.getBoundingClientRect().top - 8, behavior: 'instant' });
  });
  await expect(timecode).toBeInViewport({ ratio: 1 });
  await expect(page.locator('[data-episode-media]')).not.toBeInViewport({ ratio: 0.5 });
  await timecode.click();
  await expect(page.locator('[data-audio-seek]')).toHaveValue(String(Math.floor(time)));
  await expect(page.getByTestId('pinned-player')).toBeVisible();
});
