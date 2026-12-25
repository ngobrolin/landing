import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, parse } from 'node:path';
import { findSeoProblems } from '../../scripts/lib/summary-contract';
import { findUpdatedAtProblems, parseContentTimestamp } from '../lib/episode-lastmod';
import { resolveSlug } from '../lib/slug';

const DATA_DIR = join(process.cwd(), 'src/data');
const ARTICLES_DIR = join(DATA_DIR, 'articles');
const REQUIRED_FIELDS = ['heading', 'seoTitle', 'metaDescription', 'intro', 'publishedAt'];
const INTRO_WORDS = [40, 60] as const;
const BODY_WORDS = [600, 950] as const;
const SECTIONS = [3, 6] as const;
const LIVE_EXCEPTIONS: Record<string, string> = {
  'KPZ-BgtX1kk': 'https://www.youtube.com/watch?v=KPZ-BgtX1kk&t=1800s has no caption at that second',
  cjqz5C0eWgc: 'links to no other episode',
};

interface Cue {
  start: number;
  end: number;
}

interface ArticleFiles {
  metadata?: Record<string, unknown>;
  body?: string;
}

const readData = (path: string) => readFileSync(join(DATA_DIR, path), 'utf8');
const readJson = (path: string) => JSON.parse(readData(path));
const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

const episodes: { videoId: string; title: string; slug?: string; publishedAt: string }[] = readJson('episodes.json');
const slugs = new Map(episodes.map((episode) => [episode.videoId, resolveSlug(episode)]));
const articleIds = [...new Set(readdirSync(ARTICLES_DIR).map((file) => parse(file).name))];
const episodeRoutes = new Set([
  '',
  ...episodes.map(({ publishedAt }) => `/${publishedAt.slice(0, 4)}`),
  ...[...slugs.values()].flatMap((slug) => [`/${slug}`, `/${slug}.md`]),
  ...articleIds.map((videoId) => `/${slugs.get(videoId)}/transcript`),
]);

const withoutCode = (markdown: string) => markdown.replace(/^```[^]*?^```/gm, ' ');

function countWords(markdown: string): number {
  return withoutCode(markdown)
    .replace(/\]\([^)]*\)|https?:\/\/\S+/g, ' ')
    .split(/\s+/)
    .filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

function findRangeProblems(name: string, count: number, [min, max]: readonly [number, number]): string[] {
  return count < min || count > max ? [`${name}: ${count}, must be ${min} to ${max}`] : [];
}

function findComparisonProblems(comparison: unknown): string[] {
  if (comparison === undefined) return [];
  const { caption, rowHeader, columns, rows } = Object(comparison);
  const problems: string[] = [];
  if (!isText(caption)) problems.push('comparison needs a caption');
  if (rowHeader !== undefined && !isText(rowHeader)) problems.push('comparison rowHeader is empty');
  if (!Array.isArray(columns) || columns.length !== 2 || !columns.every(isText)) {
    problems.push('comparison needs two named columns');
  }
  if (!Array.isArray(rows) || rows.length === 0) return [...problems, 'comparison needs rows'];
  for (const [index, row] of rows.entries()) {
    const { label, values } = Object(row);
    if (!isText(label)) problems.push(`comparison row ${index + 1} needs a label`);
    if (!Array.isArray(values) || values.length !== columns?.length || !values.every(isText)) {
      problems.push(`comparison row ${index + 1} does not match the columns`);
    }
  }
  return problems;
}

function findTimestampProblems(videoId: string, body: string, cues: Cue[]): string[] {
  const problems: string[] = [];
  for (const [link] of body.matchAll(/https?:\/\/(?:[\w-]+\.)*(?:youtube(?:-nocookie)?\.com|youtu\.be)\/[^\s)>\]"]*/g)) {
    const url = new URL(link);
    if (url.searchParams.get('v') !== videoId && !url.pathname.split('/').includes(videoId)) continue;
    const time = url.searchParams.get('t')?.match(/^(\d+)s$/)?.[1];
    if (`${url.origin}${url.pathname}` !== 'https://www.youtube.com/watch' || time === undefined) {
      problems.push(`${link} is not https://www.youtube.com/watch?v=${videoId}&t=<seconds>s`);
    } else if (!cues.some(({ start, end }) => start < Number(time) + 1 && end > Number(time))) {
      problems.push(`${link} has no caption at that second`);
    }
  }
  return problems;
}

function findEpisodeLinkProblems(videoId: string, body: string): string[] {
  const routes = [...body.matchAll(/\]\((?:https:\/\/ngobrol\.in)?\/episodes([^)\s#?]*)/g)]
    .map(([, route]) => route.replace(/(?<!\.md)\/$/, ''));
  const otherSlugs = new Set([...slugs].filter(([id]) => id !== videoId).map(([, slug]) => `/${slug}`));
  return [
    ...routes.filter((route) => !episodeRoutes.has(route)).map((route) => `/episodes${route} is not a page on this site`),
    ...(routes.some((route) => otherSlugs.has(route)) ? [] : ['links to no other episode']),
  ];
}

function findArticleProblems(videoId: string, { metadata, body }: ArticleFiles, cues: Cue[]): string[] {
  if (!metadata || body === undefined) return ['needs both the .json and the .md file'];
  const { publishedAt, updatedAt, seoTitle, metaDescription, intro, comparison } = metadata;
  const published = parseContentTimestamp(publishedAt);
  return [
    ...(slugs.has(videoId) ? [] : ['is not an episode in episodes.json']),
    ...REQUIRED_FIELDS.filter((field) => !isText(metadata[field])).map((field) => `${field} is missing`),
    ...(published === undefined || published > Date.now() ? ['publishedAt is not a past UTC timestamp'] : []),
    ...findUpdatedAtProblems({ generatedAt: publishedAt, updatedAt }),
    ...findSeoProblems({ seoTitle, metaDescription }),
    ...findComparisonProblems(comparison),
    ...(/[\u2013\u2014]/.test(JSON.stringify(metadata) + body) ? ['contains an en or em dash'] : []),
    ...findTimestampProblems(videoId, body, cues),
    ...findEpisodeLinkProblems(videoId, withoutCode(body)),
    ...(/^ {0,3}\[[^\]]+\]:|\]\(\s*</m.test(withoutCode(body)) ? ['has a link not written as [text](url)'] : []),
    ...findRangeProblems('intro words', countWords(String(intro ?? '')), INTRO_WORDS),
    ...findRangeProblems('body words', countWords(body), BODY_WORDS),
    ...findRangeProblems('## headings', withoutCode(body).match(/^## /gm)?.length ?? 0, SECTIONS),
  ];
}

function loadArticle(videoId: string): ArticleFiles {
  const [json, markdown] = ['json', 'md'].map((extension) => join(ARTICLES_DIR, `${videoId}.${extension}`));
  return {
    metadata: existsSync(json) ? JSON.parse(readFileSync(json, 'utf8')) : undefined,
    body: existsSync(markdown) ? readFileSync(markdown, 'utf8') : undefined,
  };
}

describe('article files', () => {
  it.each(articleIds)('%s follows the article contract', (videoId) => {
    const { segments } = readJson(`transcripts/${videoId}.json`);
    const problems = findArticleProblems(videoId, loadArticle(videoId), segments);
    expect(problems.filter((problem) => problem !== LIVE_EXCEPTIONS[videoId])).toEqual([]);
  });
});

describe('article contract', () => {
  const [[videoId, slug], [, otherSlug]] = slugs;
  const cues = [{ start: 10, end: 14 }];
  const metadata = {
    heading: 'Kapan perlu dipakai?',
    seoTitle: `${'Judul contoh '.repeat(3).trim()} | Ngobrolin WEB`,
    metaDescription: `${'Deskripsi contoh '.repeat(8).trim()}.`,
    intro: 'kata '.repeat(50),
    publishedAt: '2026-01-02T03:04:05Z',
    comparison: { caption: 'Pilih mana?', columns: ['A', 'B'], rows: [{ label: 'Biaya', values: ['1', '2'] }] },
  };
  const body = [
    `[kutipan](https://www.youtube.com/watch?v=${videoId}&t=12s) dan [terkait](/episodes/${otherSlug}/)`,
    ...['Satu', 'Dua', 'Tiga'].map((title) => `## ${title}\n\n${'kata '.repeat(230)}`),
  ].join('\n\n');
  const withMetadata = (change: object) => ({ metadata: { ...metadata, ...change }, body });
  const withComparison = (change: object) => withMetadata({ comparison: { ...metadata.comparison, ...change } });
  const withText = (text: string) => ({ metadata, body: `${body}\n\n${text}` });

  it('accepts a complete article', () => {
    expect(findArticleProblems(videoId, { metadata, body }, cues)).toEqual([]);
  });

  it('rejects an ID that is not an episode', () => {
    expect(findArticleProblems('notAnEpisode', { metadata, body }, cues)).toEqual(['is not an episode in episodes.json']);
  });

  it.each<[string, ArticleFiles, string]>([
    ['no Markdown file', { metadata }, 'needs both'],
    ['no metadata file', { body }, 'needs both'],
    ...REQUIRED_FIELDS.map((field): [string, ArticleFiles, string] => [
      `no ${field}`, withMetadata({ [field]: undefined }), `${field} is missing`,
    ]),
    ['an impossible date', withMetadata({ publishedAt: '2026-02-30T00:00:00Z' }), 'publishedAt is not'],
    ['a future date', withMetadata({ publishedAt: '2999-01-01T00:00:00Z' }), 'publishedAt is not'],
    ['an edit before publication', withMetadata({ updatedAt: '2025-01-01T00:00:00Z' }), '`updatedAt` is earlier'],
    ['a short seoTitle', withMetadata({ seoTitle: 'Judul | Ngobrolin WEB' }), '`seoTitle` is'],
    ['a short metaDescription', withMetadata({ metaDescription: 'Pendek.' }), '`metaDescription` is'],
    ['no table caption', withComparison({ caption: '' }), 'needs a caption'],
    ['an empty rowHeader', withComparison({ rowHeader: '' }), 'rowHeader is empty'],
    ['three columns', withComparison({ columns: ['A', 'B', 'C'] }), 'two named columns'],
    ['no rows', withComparison({ rows: [] }), 'needs rows'],
    ['a row without a label', withComparison({ rows: [{ values: ['1', '2'] }] }), 'needs a label'],
    ['a short row', withComparison({ rows: [{ label: 'Biaya', values: ['1'] }] }), 'does not match the columns'],
    ['a dash in the metadata', withMetadata({ heading: 'Satu \u2014 dua' }), 'en or em dash'],
    ['a dash in the body', withText('satu \u2013 dua'), 'en or em dash'],
    ['an episode link without a time', withText(`[x](https://www.youtube.com/watch?v=${videoId})`), 'is not https'],
    ['a short episode link', withText(`[x](https://youtu.be/${videoId}?t=12s)`), 'is not https'],
    ['a time with no caption', withText(`[x](https://www.youtube.com/watch?v=${videoId}&t=14s)`), 'no caption'],
    ['an unknown slug', withText('[x](/episodes/tidak-ada/)'), 'not a page'],
    ['an unknown page under a real slug', withText(`[x](/episodes/${otherSlug}/tidak-ada/)`), 'not a page'],
    ['a link only to itself', { metadata, body: body.replace(otherSlug, slug) }, 'links to no other episode'],
    [
      'a link to another episode only inside code',
      { metadata, body: `${body.replace(otherSlug, slug)}\n\n\`\`\`md\n[x](/episodes/${otherSlug}/)\n\`\`\`` },
      'links to no other episode',
    ],
    ['a reference-style link', withText(`[x][y]\n\n[y]: /episodes/${otherSlug}/`), 'not written as [text](url)'],
    ['an angle-bracket link', withText(`[x](</episodes/${otherSlug}/>)`), 'not written as [text](url)'],
    ['a path that only starts like /episodes', withText('[x](/episodes-typo/)'), '/episodes-typo is not a page'],
    ['a short intro', withMetadata({ intro: 'Pendek.' }), 'intro words: 1,'],
    ['a short body', { metadata, body: '## Satu\n\n## Dua\n\n## Tiga' }, 'body words: 3,'],
    ['two sections', { metadata, body: body.replace('## Tiga', 'Tiga') }, '## headings: 2,'],
  ])('rejects %s', (_, files, problem) => {
    expect(findArticleProblems(videoId, files, cues).join('\n')).toContain(problem);
  });

  it('accepts every kind of episode page', () => {
    const paths = ['', `${slug}/`, `${slug}.md`, `${slugs.get(articleIds[0])}/transcript/`, `${episodes[0].publishedAt.slice(0, 4)}/`];
    const links = paths.map((path) => `[x](/episodes/${path})`).join(' ');
    expect(findArticleProblems(videoId, withText(links), cues)).toEqual([]);
  });

  it('does not count a heading inside a code sample as a section', () => {
    const sample = '```md\n## Empat\n## Lima\n## Enam\n## Tujuh\n```';
    expect(findArticleProblems(videoId, withText(sample), cues)).toEqual([]);
  });

  it('counts link labels but not URLs or code as words', () => {
    expect(countWords('satu [dua tiga](https://a.b/c) https://a.b\n\n```ts\nconst x = 1\n```\n\n- empat')).toBe(4);
  });
});
