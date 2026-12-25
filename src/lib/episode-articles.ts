export interface EpisodeComparison {
  caption: string;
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
