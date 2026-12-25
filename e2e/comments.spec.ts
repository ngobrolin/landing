import { test, expect } from '@playwright/test';

test.describe('Comments Section', () => {
  test('comments section is displayed on episode page', async ({ page }) => {
    await page.goto('/');
    const firstEpisode = page.locator('[data-testid="episode-card"]').first();
    await firstEpisode.click();

    await expect(page.getByRole('heading', { name: 'Komentar' })).toBeVisible();
  });

  for (const { colorScheme, theme } of [
    { colorScheme: 'light', theme: 'github-light' },
    { colorScheme: 'dark', theme: 'github-dark' },
  ] as const) {
    test(`utterances widget is loaded with the ${colorScheme} theme`, async ({ page }) => {
      await page.route('https://utteranc.es/client.js', (route) =>
        route.fulfill({
          contentType: 'text/javascript',
          headers: { 'Access-Control-Allow-Origin': '*' },
          body: `document.currentScript.insertAdjacentHTML('afterend', '<iframe title="Comments"></iframe>');`,
        })
      );
      await page.emulateMedia({ colorScheme });
      await page.goto('/episodes/ZcYNuHirHOA-agentic-ai-ngobrolin-web');

      await expect(page.getByRole('heading', { name: 'Komentar' })).toBeVisible();

      const widget = page.locator('#comments-wrapper script[src="https://utteranc.es/client.js"]');
      await expect(widget).toHaveCount(1);
      await expect(widget).toHaveAttribute('repo', 'ngobrolin/landing');
      await expect(widget).toHaveAttribute('issue-term', 'title');
      await expect(widget).toHaveAttribute('label', 'comment');
      await expect(widget).toHaveAttribute('theme', theme);

      await expect(page.locator('#comments-wrapper iframe')).toBeVisible();
      const loadingMessage = page.locator('#comments-fallback');
      await expect(loadingMessage).toHaveCount(1);
      await expect(loadingMessage).toBeHidden();
    });
  }

  test('comments section appears before navigation', async ({ page }) => {
    await page.goto('/');
    const firstEpisode = page.locator('[data-testid="episode-card"]').first();
    await firstEpisode.click();

    // Comments section should be visible
    const commentsSection = page.getByRole('heading', { name: 'Komentar' });
    await expect(commentsSection).toBeVisible();

    // Navigation should appear after comments (use "Episode Sebelumnya" since first episode doesn't have "Episode Selanjutnya")
    const navText = page.getByText('Episode Sebelumnya');
    const commentsBox = await commentsSection.boundingBox();
    const navBox = await navText.boundingBox();
    expect(commentsBox).not.toBeNull();
    expect(navBox).not.toBeNull();
    expect(commentsBox!.y).toBeLessThan(navBox!.y);
  });
});
