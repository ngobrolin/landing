export const DEFAULT_ROW_HEADER = 'Aspek';

export interface EpisodeComparison {
  caption: string;
  rowHeader?: string;
  columns: [string, string];
  rows: { label: string; values: [string, string] }[];
}

export interface EpisodeArticle {
  heading: string;
  seoTitle: string;
  metaDescription: string;
  intro: string;
  publishedAt: string;
  updatedAt?: string;
  companion?: boolean;
  comparison?: EpisodeComparison;
}

const metadata = import.meta.glob<EpisodeArticle>('../data/articles/*.json', {
  eager: true,
  import: 'default',
});

export function getEpisodeArticle(videoId: string) {
  return metadata[`../data/articles/${videoId}.json`];
}

export function transcriptPath(slug: string) {
  return `/episodes/${slug}/transcript/`;
}

export function companionPath(slug: string) {
  return `/episodes/${slug}/panduan/`;
}

interface SummaryNoteFrontmatter {
  deck?: string;
}

const summaryNotes = import.meta.glob<{ frontmatter: SummaryNoteFrontmatter }>(
  '../data/episode-notes/*.md',
  { eager: true },
);

export function getEpisodeSummaryNoteDeck(videoId: string): string | undefined {
  return summaryNotes[`../data/episode-notes/${videoId}.md`]?.frontmatter?.deck;
}

const markdown = import.meta.glob<string>('../data/articles/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
});

export function getEpisodeArticleText(videoId: string, article: EpisodeArticle): string {
  const body = markdown[`../data/articles/${videoId}.md`].trim();
  if (!article.comparison) return [article.intro, body].join('\n\n');

  const { caption, rowHeader = DEFAULT_ROW_HEADER, columns, rows } = article.comparison;
  const row = (cells: string[]) =>
    `| ${cells.map((cell) => cell.replaceAll('|', '\\|')).join(' | ')} |`;
  const table = [
    `**${caption}**`,
    '',
    row([rowHeader, ...columns]),
    row(['---', '---', '---']),
    ...rows.map(({ label, values }) => row([label, ...values])),
  ].join('\n');
  return [article.intro, table, body].join('\n\n');
}
