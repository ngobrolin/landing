import { test, expect } from '@playwright/test';
import { getCoverTitleScale } from '../src/lib/episode-title';

test.describe('Homepage', () => {
  test('homepage loads successfully', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Ngobrolin WEB/);
  });

  test('recent episodes are displayed', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Episode Sebelumnya' })).toBeVisible();
    const episodeCards = page.locator('[data-testid="episode-card"]');
    await expect(episodeCards.first()).toBeVisible();
  });

  test('the latest episode is featured once, not repeated in the grid', async ({ page }) => {
    await page.goto('/');
    const latestHref = await page.getByTestId('home-latest-link').getAttribute('href');
    expect(latestHref).toMatch(/^\/episodes\/.+/);

    const cardHrefs = await page
      .getByTestId('episode-card')
      .evaluateAll((els) => els.map((el) => el.getAttribute('href')));
    expect(cardHrefs.length).toBeGreaterThan(0);
    expect(cardHrefs).not.toContain(latestHref);
  });

  test('the latest episode link is named by its title alone', async ({ page }) => {
    await page.goto('/');
    const link = page.getByTestId('home-latest-link');
    const action = (await page.getByTestId('home-latest-action').innerText()).trim();
    const name = await link.evaluate((el) => (el as HTMLElement).innerText.trim());
    expect(action.length).toBeGreaterThan(0);
    expect(name).not.toContain(action);
    await expect(link).toHaveAccessibleName(name);
    await expect(link.locator('[data-testid="home-latest-action"]')).toHaveCount(0);
  });

  test('on a phone the latest episode and its action sit in the first viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByTestId('home-latest-link')).toBeInViewport({ ratio: 1 });
    await expect(page.getByTestId('home-latest-action')).toBeInViewport({ ratio: 1 });

    const title = 'Rahasia Dibalik Konfigurasi File: INI, XML, JSON, YAML, TOML - Mana yang Terbaik?';
    const headline = page.locator('#home-latest-title');
    const link = page.getByTestId('home-latest-link');
    const currentTitle = await link.innerText();
    await expect(headline).toHaveAttribute('style', `--cover-title-scale: ${getCoverTitleScale(currentTitle)}`);
    await link.evaluate((element, { title, scale }) => {
      element.textContent = title;
      element.closest('h2')?.style.setProperty('--cover-title-scale', String(scale));
    }, { title, scale: getCoverTitleScale(title) });
    await page.evaluate(() => document.fonts.ready);
    await expect(link).toBeInViewport({ ratio: 1 });
    await expect(page.getByTestId('home-latest-action')).toBeInViewport({ ratio: 1 });
  });

  test('navigation elements exist', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Subscribe YouTube' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Lihat semua/ })).toBeVisible();
  });

  test('hero section displays correctly', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Ngobrolin WEB', exact: true })).toBeVisible();
    await expect(page.getByText('Video podcast seputar web development dalam Bahasa Indonesia.')).toBeVisible();
  });
});
