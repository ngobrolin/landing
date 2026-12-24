import { expect, test } from '@playwright/test';

test('archive cards settle when focused or filtered', async ({ page }) => {
  await page.goto('/episodes/');
  const cards = page.getByTestId('episode-card');
  await expect(cards.first()).toHaveCSS('animation-name', 'none');
  const card = cards.nth(8);
  await expect(card).toHaveCSS('animation-name', 'scroll-reveal');
  await card.focus();
  await expect(card).toHaveCSS('animation-name', 'none');
  await expect(card).toHaveCSS('opacity', '1');

  await page.getByRole('textbox', { name: 'Cari episode' }).fill('css');
  await expect(page.getByRole('status').filter({ hasText: /episode ditemukan/ })).toBeVisible();
  await expect(cards.filter({ visible: true }).nth(8)).toHaveCSS('animation-name', 'none');
});

test('episode progress follows the page and drops out for reduced motion', async ({ page }) => {
  await page.goto('/episodes/');
  await page.getByTestId('episode-card').first().click();
  const progress = page.locator('.reading-progress');
  await expect(progress).toHaveCSS('scale', '0 1');
  await page.evaluate(() => {
    const distance = document.documentElement.scrollHeight - innerHeight;
    window.scrollTo({ top: distance / 2, behavior: 'instant' });
  });
  await expect.poll(() => progress.evaluate(el => Number.parseFloat(getComputedStyle(el).scale)))
    .toBeCloseTo(0.5, 1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(progress).toHaveCSS('animation-name', 'none');
  await expect(progress).toHaveCSS('height', '0px');
});
