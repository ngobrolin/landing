import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { EpisodeArticle } from '../src/lib/episode-articles';

const episodes: { videoId: string; slug: string }[] =
  JSON.parse(readFileSync('src/data/episodes.json', 'utf8'));
const article: EpisodeArticle =
  JSON.parse(readFileSync('src/data/articles/3C-psD7dx9w.json', 'utf8'));

const path = `/episodes/${episodes.find(({ videoId }) => videoId === '3C-psD7dx9w')!.slug}/`;

test('article keeps its transcript on a linked, searchable page with player timecodes', async ({ page, request }) => {
  const initial = await request.get(path);
  expect(initial.ok()).toBe(true);
  expect(await initial.text()).not.toContain('data-transcript-container');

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
  await page.locator('#transcript-search-input').fill('session');
  const result = page.locator('[data-transcript-result]').first();
  await expect(result).toBeVisible();
  const timecode = result.locator('[data-seek-time]');
  const time = Number(await timecode.getAttribute('data-seek-time'));
  await timecode.click();
  await expect(page.locator('[data-audio-seek]')).toHaveValue(String(Math.floor(time)));
});
