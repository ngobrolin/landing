import type { APIContext } from 'astro';
import { getEpisodes } from '../lib/episodes';
import { episodeUrl, getSummary, getTranscript } from '../lib/seo';
import {
  companionPath,
  getEpisodeArticle,
  getEpisodeArticleText,
  transcriptPath,
} from '../lib/episode-articles';

export async function GET(context: APIContext) {
  const episodes = getEpisodes();
  const siteUrl = context.site?.origin ?? 'https://ngobrol.in';

  const lines: string[] = [];

  lines.push('# Ngobrolin WEB');
  lines.push('');
  lines.push('> Video podcast mingguan seputar web development dalam Bahasa Indonesia. Hadir setiap Selasa malam jam 20:00 WIB.');
  lines.push('');
  lines.push('- Hosts: Eka (Google Developer Expert - Web), Ivan (Senior Web Engineer - Human Made), Riza Fahmi (Co-founder Hacktiv8)');
  lines.push('- Language: Indonesian (Bahasa Indonesia)');
  lines.push('- Format: Video podcast on YouTube');
  lines.push(`- Website: ${siteUrl}`);
  lines.push(`- RSS: ${siteUrl}/rss.xml`);
  lines.push('');

  for (const episode of episodes) {
    const article = getEpisodeArticle(episode.videoId);
    const primaryArticle = article && !article.companion ? article : undefined;
    const companionArticle = article?.companion ? article : undefined;
    lines.push(`## EP ${episode.episodeNumber}: ${primaryArticle?.heading ?? episode.title}`);
    lines.push('');
    lines.push(`- Published: ${new Date(episode.publishedAt).toISOString().split('T')[0]}`);
    lines.push(`- URL: ${episodeUrl(siteUrl, episode.slug)}`);
    lines.push(`- YouTube: https://www.youtube.com/watch?v=${episode.videoId}`);

    if (primaryArticle) {
      const text = getEpisodeArticleText(episode.videoId, primaryArticle);
      const nested = text.replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$|^#{2,5}(?= )/gm,
        (match, fence) => fence ? match : `#${match}`);
      lines.push('', nested);
      if (getTranscript(episode.videoId)) {
        lines.push('', `[Baca dan cari transkrip](${new URL(transcriptPath(episode.slug), siteUrl)})`);
      }
      lines.push('');
      continue;
    }

    const summary = getSummary(episode.videoId);

    const brief = summary?.brief ?? episode.brief;
    if (brief) {
      lines.push('');
      lines.push(brief);
    }

    if (summary?.keyPoints?.length) {
      lines.push('');
      lines.push('Key points:');
      for (const point of summary.keyPoints) {
        lines.push(`- ${point}`);
      }
    }

    if (companionArticle) {
      lines.push('');
      lines.push(`Companion article: [${companionArticle.heading}](${new URL(companionPath(episode.slug), siteUrl)})`);
    }

    lines.push('');
    lines.push('Full transcript available on the episode page.');
    lines.push('');
  }

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
}
