import { expect, test, type Locator, type Page } from '@playwright/test';

async function firstRevealingCard(cards: Locator) {
  const index = await cards.evaluateAll(elements =>
    elements.findIndex(element => getComputedStyle(element).animationName === 'scroll-reveal')
  );
  expect(index).toBeGreaterThanOrEqual(0);
  return { card: cards.nth(index), index };
}

async function cardEntry(page: Page, card: Locator) {
  const entry = await card.evaluate(element => {
    const rect = element.getBoundingClientRect();
    return { start: scrollY + rect.top - innerHeight, length: Math.min(rect.height, innerHeight) };
  });
  const moveIntoView = (fraction: number) => page.evaluate(top => {
    window.scrollTo({ top, behavior: 'instant' });
  }, entry.start + entry.length * fraction);
  const offset = () => card.evaluate(element => {
    const translate = getComputedStyle(element).translate;
    return translate === 'none' ? 0 : Number.parseFloat(translate.split(' ')[1]);
  });
  return { moveIntoView, offset };
}

test('archive cards track scroll and settle when focused or filtered', async ({ page }) => {
  await page.goto('/episodes/');
  const cards = page.getByTestId('episode-card');
  await expect(cards.first()).toHaveCSS('animation-name', 'none');
  const { card, index } = await firstRevealingCard(cards);
  const { moveIntoView, offset } = await cardEntry(page, card);

  await moveIntoView(0.06);
  await expect.poll(offset).toBeGreaterThan(6);
  await moveIntoView(0.35);
  await expect.poll(offset).toBe(0);
  await moveIntoView(0.06);
  await expect.poll(offset).toBeGreaterThan(6);
  await card.focus();
  await expect(card).toHaveCSS('animation-name', 'none');
  await expect(card).toHaveCSS('opacity', '1');

  await page.getByRole('textbox', { name: 'Cari episode' }).fill('css');
  await expect(page.getByRole('status').filter({ hasText: /episode ditemukan/ })).toBeVisible();
  await expect(cards.filter({ visible: true }).nth(index)).toHaveCSS('animation-name', 'none');
});

test('tall topic grids keep visible cards still and reveal later cards', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 2000 });
  await page.goto('/tags/css/');
  const cards = page.getByTestId('episode-card');
  const movingCards = await cards.evaluateAll(cards =>
    cards.filter(card => {
      const style = getComputedStyle(card);
      return card.getBoundingClientRect().top < innerHeight
        && (style.opacity !== '1' || style.translate !== 'none');
    }).map(card => card.getAttribute('href'))
  );
  expect(movingCards).toEqual([]);

  const { card } = await firstRevealingCard(cards);
  const { moveIntoView, offset } = await cardEntry(page, card);
  await moveIntoView(0.06);
  await expect.poll(offset).toBeGreaterThan(6);
  await moveIntoView(0.35);
  await expect.poll(offset).toBe(0);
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
