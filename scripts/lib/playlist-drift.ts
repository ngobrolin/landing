/**
 * Pure logic for the playlist drift check.
 *
 * The site builds from a single YouTube playlist. If an episode is published to
 * the channel but never added to that playlist, the site and the podcast RSS
 * feed silently stop updating — nothing downstream reports a problem. This
 * module decides what counts as an episode, what counts as missing, and how the
 * resulting alert reads. I/O lives in `scripts/check-playlist-drift.ts`.
 */

/**
 * The single place the episode naming rule lives.
 *
 * Episodes carry the show name after a separator: `<topic> - Ngobrolin WEB`
 * until late 2026, `<topic> | Ngobrolin WEB` since December 2026. Real
 * playlist titles show the convention is looser than that in practice, so the
 * rule is deliberately tolerant of what actually occurs:
 *
 *   - trailing episode numbers: `Ngobrolin Linter - Ngobrolin WEB ep51`
 *   - trailing guest handles: `Ngobrolin PHP - Ngobrolin WEB & @sandhikagalihWPU`
 *   - typos in the show name: `Optimasi Performa JS - Ngborlin WEB`
 *
 * Requiring the separator is what keeps clips and shorts out, since they
 * mention the show without one. Erring loose is deliberate: a false alert costs
 * a glance, and the miss this check exists for cost eleven days. Titles with no
 * credit at all fall back to duration (`isEpisode`), and `detectConventionDrift`
 * watches for both rules going stale.
 */
export const EPISODE_TITLE_PATTERN = /[-\u2013\u2014|]\s*ng[a-z]*lin\s+web\b/i;

export const DEFAULT_WINDOW_DAYS = 60;

/** Stable title so re-runs update one issue instead of opening duplicates. */
export const ISSUE_TITLE = "Episodes published but missing from the YouTube playlist";

export interface ChannelVideo {
  videoId: string;
  title: string;
  /** ISO 8601 timestamp of when the video was published to the channel. */
  publishedAt: string;
  /** ISO 8601 duration from `videos.list`, fetched only for titles the rule does not match. */
  duration?: string;
}

export interface ConventionDrift {
  matched: number;
  sampled: number;
}

export interface FindMissingOptions {
  now?: Date;
  windowDays?: number;
}

export function isEpisodeTitle(title: string): boolean {
  return EPISODE_TITLE_PATTERN.test(title);
}

/** The shortest unbranded episode in the archive runs 37m44s; clips and shorts run a few minutes. */
export const MIN_UNBRANDED_EPISODE_SECONDS = 30 * 60;

/** The channel's other livestream series (Vibe Streaming, Coding dengan AI) open with ✨🔴 and run long. */
const ADJACENT_SERIES_PREFIX = /^\s*\u2728\uFE0F?\s*\u{1F534}/u;

/** Branded title first; an unbranded title counts only on a known duration of 30 minutes or more. */
export function isEpisode(video: { title: string; duration?: string }): boolean {
  if (isEpisodeTitle(video.title)) return true;
  if (!needsDuration(video.title) || !video.duration) return false;

  const seconds = parseIsoDuration(video.duration);
  return seconds !== null && seconds >= MIN_UNBRANDED_EPISODE_SECONDS;
}

function needsDuration(title: string): boolean {
  return !isEpisodeTitle(title) && !ADJACENT_SERIES_PREFIX.test(title);
}

/** `videos.list` accepts at most this many IDs per call. */
export const VIDEOS_LIST_BATCH_SIZE = 50;

/**
 * IDs whose duration decides whether they are episodes, deduped, in `videos.list`-sized batches.
 * Empty when every candidate is already settled by its title, so the caller makes no call.
 */
export function durationLookupBatches(
  uploads: readonly ChannelVideo[],
  playlistVideoIds: ReadonlySet<string>,
  recentPlaylistVideos: readonly ChannelVideo[],
  options: FindMissingOptions = {},
): string[][] {
  const ids = new Set([
    ...uploads
      .filter((video) => needsDuration(video.title) && isUnlistedInWindow(video, playlistVideoIds, options))
      .map((video) => video.videoId),
    ...recentPlaylistVideos.filter((video) => needsDuration(video.title)).map((video) => video.videoId),
  ]);

  const unique = [...ids];
  const batches: string[][] = [];
  for (let i = 0; i < unique.length; i += VIDEOS_LIST_BATCH_SIZE) {
    batches.push(unique.slice(i, i + VIDEOS_LIST_BATCH_SIZE));
  }
  return batches;
}

/** Seconds in a YouTube ISO 8601 duration (`PT1H49M34S`, `P0D`), or null if unreadable. */
export function parseIsoDuration(iso: string): number | null {
  const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(iso);
  // The regex alone accepts `P` and `PT`, which carry no value at all.
  if (!match || !/\d/.test(iso) || iso.endsWith("T")) return null;

  const [days, hours, minutes, seconds] = match.slice(1).map((part) => Number(part ?? 0));
  return ((days * 24 + hours) * 60 + minutes) * 60 + seconds;
}

/**
 * Channel videos that look like episodes, were published inside the window, and
 * are not in the playlist. Newest first.
 */
export function findMissingEpisodes(
  channelVideos: readonly ChannelVideo[],
  playlistVideoIds: ReadonlySet<string>,
  options: FindMissingOptions = {},
): ChannelVideo[] {
  return channelVideos
    .filter((video) => isEpisode(video) && isUnlistedInWindow(video, playlistVideoIds, options))
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
}

/** Every missing-episode condition except the episode test itself. */
function isUnlistedInWindow(
  video: ChannelVideo,
  playlistVideoIds: ReadonlySet<string>,
  options: FindMissingOptions,
): boolean {
  const now = options.now ?? new Date();
  const windowDays = options.windowDays ?? DEFAULT_WINDOW_DAYS;
  const cutoff = now.getTime() - windowDays * 24 * 60 * 60 * 1000;

  if (playlistVideoIds.has(video.videoId)) return false;

  const publishedAt = new Date(video.publishedAt).getTime();
  if (Number.isNaN(publishedAt)) return false;
  // Scheduled/premiering uploads are not late yet.
  if (publishedAt > now.getTime()) return false;

  return publishedAt >= cutoff;
}

/** Throws unless every requested ID has a readable duration: a gap could hide an episode and close the alert. */
export function assertDurationsComplete(requested: readonly string[], durations: ReadonlyMap<string, string>): void {
  const unresolved = requested.filter((id) => {
    const duration = durations.get(id);
    return duration === undefined || parseIsoDuration(duration) === null;
  });

  if (unresolved.length > 0) {
    throw new Error(`videos.list returned no readable duration for ${unresolved.join(", ")}`);
  }
}

/** The newest dated playlist entries; private or deleted placeholders have no air date and are skipped. */
export function recentPlaylistSample(playlistVideos: readonly ChannelVideo[], size: number): ChannelVideo[] {
  return playlistVideos
    .filter((video) => !Number.isNaN(new Date(video.publishedAt).getTime()))
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, size);
}

/**
 * Guards the episode rule against silent drift.
 *
 * Entries already in the playlist are known-good episodes. If most of the
 * recent ones stop passing `isEpisode`, the convention has changed and this
 * check would quietly match nothing, which looks exactly like "all good".
 * Returns null while the rule still holds.
 */
export function detectConventionDrift(
  recentPlaylistVideos: ReadonlyArray<{ title: string; duration?: string }>,
): ConventionDrift | null {
  if (recentPlaylistVideos.length === 0) return null;

  const matched = recentPlaylistVideos.filter(isEpisode).length;
  // A majority still matching means the odd one-off title, not a renamed show.
  if (matched * 2 > recentPlaylistVideos.length) return null;

  return { matched, sampled: recentPlaylistVideos.length };
}

export function watchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function playlistUrl(playlistId: string): string {
  return `https://www.youtube.com/playlist?list=${playlistId}`;
}

export function formatIssueBody(
  missing: readonly ChannelVideo[],
  drift: ConventionDrift | null,
  context: { playlistId: string; windowDays: number },
): string {
  const lines: string[] = [];

  if (missing.length > 0) {
    lines.push(
      `${missing.length} episode(s) published to the channel in the last ${context.windowDays} days are **not in the playlist the site builds from**.`,
      "",
      "Until they are added, they will not appear on ngobrol.in and will not show up in the podcast RSS feed.",
      "",
    );

    for (const video of missing) {
      const published = video.publishedAt.slice(0, 10);
      const review = isEpisodeTitle(video.title)
        ? ""
        : " (no show name in the title, matched on length alone: candidate for review)";
      lines.push(`- **${video.title}** — published ${published} — ${watchUrl(video.videoId)}${review}`);
    }

    lines.push(
      "",
      "### How to fix",
      "",
      `This check is read-only: the API key it uses cannot add videos to a playlist, so it **cannot** fix this for you. Add each video above to [the playlist](${playlistUrl(context.playlistId)}) manually in the YouTube UI, then re-run the \`Fetch YouTube Playlist\` workflow (or wait for its next scheduled run) to pull it into \`src/data/episodes.json\`.`,
      "",
      "This issue closes itself on the next run once the playlist is complete.",
    );
  }

  if (drift) {
    if (lines.length > 0) lines.push("", "---", "");
    lines.push(
      "### Episode title convention may have drifted",
      "",
      `Only ${drift.matched} of the ${drift.sampled} most recent playlist entries are recognised as episodes. An entry counts if its title matches \`${EPISODE_TITLE_PATTERN}\`, or, without the show name, if it runs at least ${MIN_UNBRANDED_EPISODE_SECONDS / 60} minutes.`,
      "",
      "Those entries are known-good episodes, so the rule is probably stale, not the data. While it is stale this check can silently match nothing and report all-clear. Update `isEpisode` in `scripts/lib/playlist-drift.ts`: the title pattern if the show credit changed shape, the duration fallback if episodes got shorter.",
    );
  }

  return lines.join("\n");
}
