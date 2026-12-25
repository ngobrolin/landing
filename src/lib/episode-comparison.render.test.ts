import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { expect, it } from 'vitest';
import EpisodeComparison from '../components/EpisodeComparison.astro';
import { getEpisodeArticle, getEpisodeArticleText } from './episode-articles';

it.each([
  ['Aspek', undefined],
  ['Metode', 'Metode'],
])('heads the first comparison column with %s in HTML and Markdown', async (expected, rowHeader) => {
  const videoId = 'WC230bL6YnY';
  const article = getEpisodeArticle(videoId);
  const comparison = { ...article.comparison!, rowHeader };
  const container = await AstroContainer.create();
  const html = await container.renderToString(EpisodeComparison, { props: { comparison } });

  expect(html.match(/<th scope="col"[^>]*>([^<]*)<\/th>/)?.[1]).toBe(expected);
  expect(getEpisodeArticleText(videoId, { ...article, comparison })).toContain(
    `| ${expected} | ${comparison.columns.join(' | ')} |`,
  );
});
