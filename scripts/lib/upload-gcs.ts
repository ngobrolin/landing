import type { UploadOptions } from "@google-cloud/storage";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { formatDuration, formatFileSize } from "./utils";

export const DEFAULT_GCS_PROJECT = "ngobrolin-web";
export const DEFAULT_GCS_BUCKET = "ngobrolinweb-podcast";

export interface UploadEpisode {
  videoId: string;
  title: string;
  description?: string;
  publishedAt: string;
  thumbnail?: string;
  position?: number;
  audioUrl?: string;
  audioDuration?: number;
  audioFileSize?: number;
  [key: string]: unknown;
}

export interface GcsFileLike {
  exists(): Promise<[boolean]>;
}

export interface GcsBucketLike {
  file(name: string): GcsFileLike;
  upload(pathString: string, options?: UploadOptions): Promise<unknown>;
}

export interface StorageLike {
  bucket(name: string): GcsBucketLike;
}

export interface HeadResponseLike {
  status: number;
  headers: {
    get(name: string): string | null;
  };
}

export type FetchLike = (
  input: string,
  init?: RequestInit
) => Promise<HeadResponseLike>;

export function defaultBaseUrl(bucket: string): string {
  return `https://storage.googleapis.com/${bucket}`;
}

export function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, "");
}

export function getAudioDurationWithFfprobe(filePath: string): number {
  try {
    const result = execFileSync(
      "ffprobe",
      ["-v", "quiet", "-show_entries", "format=duration", "-of", "csv=p=0", filePath],
      { encoding: "utf-8" }
    ).trim();
    const parsed = parseFloat(result);
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0;
  } catch {
    return 0;
  }
}

export async function checkGcsExists(
  storage: StorageLike,
  bucket: string,
  key: string
): Promise<boolean> {
  const [exists] = await storage.bucket(bucket).file(key).exists();
  return exists;
}

export interface UploadToGcsOptions {
  storage: StorageLike;
  videoId: string;
  filePath: string;
  force: boolean;
  bucket?: string;
  baseUrl?: string;
  getFileSize?: (filePath: string) => number;
  getAudioDuration?: (filePath: string) => number;
  log?: (line: string) => void;
}

export interface UploadToGcsResult {
  url: string;
  duration: number;
  fileSize: number;
}

export async function uploadToGcs({
  storage,
  videoId,
  filePath,
  force,
  bucket = DEFAULT_GCS_BUCKET,
  baseUrl,
  getFileSize = (p) => statSync(p).size,
  getAudioDuration = getAudioDurationWithFfprobe,
  log = console.log,
}: UploadToGcsOptions): Promise<UploadToGcsResult> {
  const key = `audio/${videoId}.mp3`;
  const fileSize = getFileSize(filePath);
  const duration = getAudioDuration(filePath);

  if (!duration) {
    throw new Error(`ffprobe could not read audio duration from ${filePath}`);
  }

  if (!force && (await checkGcsExists(storage, bucket, key))) {
    throw new Error(
      `gs://${bucket}/${key} already exists. Pass --force to overwrite.`
    );
  }

  log(`  Uploading to gs://${bucket}/${key}...`);

  await storage.bucket(bucket).upload(filePath, {
    destination: key,
    ...(force ? {} : { preconditionOpts: { ifGenerationMatch: 0 } }),
    metadata: {
      contentType: "audio/mpeg",
      cacheControl: "public, max-age=31536000",
    },
  });

  const resolvedBaseUrl = normalizeBaseUrl(baseUrl ?? defaultBaseUrl(bucket));
  const url = `${resolvedBaseUrl}/${key}`;
  return { url, duration, fileSize };
}

function acceptsByteRanges(headerValue: string | null): boolean {
  if (!headerValue) return false;
  return headerValue
    .split(",")
    .some((token) => token.trim().toLowerCase() === "bytes");
}

export class AudioVerificationError extends Error {
  readonly checked: number;
  readonly failures: string[];

  constructor(checked: number, failures: string[]) {
    super(
      [
        `Verification failed (${failures.length}/${checked}):`,
        ...failures.map((f) => `  ✗ ${f}`),
      ].join("\n")
    );
    this.name = "AudioVerificationError";
    this.checked = checked;
    this.failures = failures;
  }
}

export interface VerifyPublicAudioOptions {
  fetch?: FetchLike;
  concurrency?: number;
  log?: (line: string) => void;
}

export async function verifyPublicAudio(
  episodes: ReadonlyArray<Pick<UploadEpisode, "videoId" | "audioUrl" | "audioFileSize">>,
  {
    fetch: fetchFn = globalThis.fetch,
    concurrency = 16,
    log = console.log,
  }: VerifyPublicAudioOptions = {}
): Promise<{ checked: number }> {
  const withAudio = episodes.filter((e) => Boolean(e.audioUrl));
  log(`Verifying ${withAudio.length} published audio URLs (HEAD)...\n`);

  const batchSize = Math.max(1, concurrency);
  const failures: string[] = [];
  let checked = 0;

  for (let i = 0; i < withAudio.length; i += batchSize) {
    const batch = withAudio.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (ep) => {
        const url = ep.audioUrl!;
        try {
          const res = await fetchFn(url, { method: "HEAD" });
          const rawLength = res.headers.get("content-length");
          const trimmedLength = rawLength?.trim() ?? "";
          const hasValidLength = /^\d+$/.test(trimmedLength);
          const length = hasValidLength ? Number(trimmedLength) : NaN;
          const ranges = res.headers.get("accept-ranges") || "";

          if (res.status !== 200) {
            failures.push(`${ep.videoId}: HTTP ${res.status} (${url})`);
          } else if (typeof ep.audioFileSize === "number") {
            if (ep.audioFileSize <= 0 || !hasValidLength || length !== ep.audioFileSize) {
              const actual = hasValidLength
                ? String(length)
                : trimmedLength || "missing Content-Length";
              failures.push(
                `${ep.videoId}: size mismatch (expected ${ep.audioFileSize}, got ${actual})`
              );
            } else if (!acceptsByteRanges(ranges)) {
              failures.push(
                `${ep.videoId}: missing Accept-Ranges: bytes (${ranges || "missing"})`
              );
            }
          } else if (!hasValidLength || length <= 0) {
            failures.push(
              `${ep.videoId}: invalid Content-Length (${trimmedLength || "missing"})`
            );
          } else if (!acceptsByteRanges(ranges)) {
            failures.push(
              `${ep.videoId}: missing Accept-Ranges: bytes (${ranges || "missing"})`
            );
          }
        } catch (err) {
          failures.push(
            `${ep.videoId}: ${err instanceof Error ? err.message : String(err)}`
          );
        } finally {
          checked++;
        }
      })
    );
  }

  if (failures.length > 0) {
    throw new AudioVerificationError(checked, failures);
  }

  log(
    `✓ Verified all ${checked} audio URLs (HTTP 200, exact byte size, Accept-Ranges: bytes).`
  );
  return { checked };
}

export function parseUploadCliArgs(rawArgs: readonly string[]): {
  force: boolean;
  args: string[];
} {
  return {
    force: rawArgs.includes("--force"),
    args: rawArgs.filter((a) => a !== "--force"),
  };
}

export function formatHelpText(): string {
  return `
Usage: pnpm exec tsx scripts/upload-gcs.ts [options] [videoId...]

Options:
  --missing   Upload all local audio files not yet recorded in episodes.json
  --all       Upload all local audio files (requires --force for existing objects)
  --force     Overwrite existing objects in GCS
  --status    Show local vs. uploaded audio status
  --verify    HEAD-check every audioUrl in episodes.json for HTTP 200, byte size & Range support
  --help      Show this help message

Environment:
  GCS_PROJECT   GCP project ID (default: ngobrolin-web)
  GCS_BUCKET    GCS bucket name (default: ngobrolinweb-podcast)
  GCS_BASE_URL  Public base URL (default: https://storage.googleapis.com/<GCS_BUCKET>)
  Application Default Credentials via: gcloud auth application-default login

Examples:
  pnpm exec tsx scripts/upload-gcs.ts              # Upload next missing
  pnpm exec tsx scripts/upload-gcs.ts --missing    # Upload all missing
  pnpm exec tsx scripts/upload-gcs.ts Tkh8-LleLws  # Upload specific episode
  pnpm exec tsx scripts/upload-gcs.ts --verify     # Verify live GCS URLs
`;
}

export interface UploadCliDependencies {
  audioDir: string;
  episodesFile: string;
  project?: string;
  bucket?: string;
  baseUrl?: string;
  createStorage: (projectId: string) => StorageLike;
  fetch?: FetchLike;
  getFileSize?: (filePath: string) => number;
  getAudioDuration?: (filePath: string) => number;
  log?: (line: string) => void;
  error?: (line: string) => void;
}

function getLocalAudioFiles(audioDir: string): Set<string> {
  if (!existsSync(audioDir)) {
    return new Set();
  }
  return new Set(
    readdirSync(audioDir)
      .filter((f) => f.endsWith(".mp3"))
      .map((f) => f.slice(0, -4))
  );
}

export async function runUploadCli(
  rawArgs: readonly string[],
  deps: UploadCliDependencies
): Promise<number> {
  const {
    audioDir,
    episodesFile,
    project = DEFAULT_GCS_PROJECT,
    bucket = DEFAULT_GCS_BUCKET,
    baseUrl,
    createStorage,
    fetch: fetchFn = globalThis.fetch,
    getFileSize,
    getAudioDuration,
    log = console.log,
    error = console.error,
  } = deps;

  const { force, args } = parseUploadCliArgs(rawArgs);

  if (args[0] === "--help") {
    log(formatHelpText());
    return 0;
  }

  const episodes: UploadEpisode[] = JSON.parse(readFileSync(episodesFile, "utf-8"));
  const localAudio = getLocalAudioFiles(audioDir);

  // Episodes with local audio but no audioUrl in JSON (oldest first)
  const notUploaded = episodes
    .filter((e) => localAudio.has(e.videoId) && !e.audioUrl)
    .sort((a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime());

  if (args[0] === "--status") {
    const withAudioUrl = episodes.filter((e) => e.audioUrl).length;
    log(`Total episodes: ${episodes.length}`);
    log(`Local audio files: ${localAudio.size}`);
    log(`Uploaded (has audioUrl): ${withAudioUrl}`);
    log(`Ready to upload: ${notUploaded.length}`);
    return 0;
  }

  if (args[0] === "--verify") {
    try {
      await verifyPublicAudio(episodes, { fetch: fetchFn, log });
      return 0;
    } catch (err) {
      if (err instanceof AudioVerificationError) {
        error(err.message);
        return 1;
      }
      throw err;
    }
  }

  let toProcess: string[] = [];

  if (args.length > 0) {
    if (args[0] === "--all") {
      toProcess = [...localAudio];
    } else if (args[0] === "--missing") {
      toProcess = notUploaded.map((e) => e.videoId);
    } else {
      toProcess = args.filter((id) => localAudio.has(id));
      if (toProcess.length !== args.length) {
        const missing = args.filter((id) => !localAudio.has(id));
        error(`Audio files not found for: ${missing.join(", ")}`);
        error(`Run extract-audio.ts first.`);
      }
    }
  } else {
    // Default: upload next one not uploaded
    toProcess = notUploaded.slice(0, 1).map((e) => e.videoId);
  }

  if (toProcess.length === 0) {
    log("No audio files to upload!");
    log("Run extract-audio.ts first to create audio files.");
    return 0;
  }

  const storage = createStorage(project);

  log(`Uploading ${toProcess.length} file(s) to Google Cloud Storage...\n`);
  log(`Project: ${project}`);
  log(`Bucket:  gs://${bucket}`);
  log(`Force:   ${force}\n`);

  let successCount = 0;
  let errorCount = 0;
  const updatedEpisodes = episodes.map((e) => ({ ...e }));

  for (const videoId of toProcess) {
    const episode = updatedEpisodes.find((e) => e.videoId === videoId);
    const filePath = join(audioDir, `${videoId}.mp3`);

    log(`\n[${videoId}] ${episode?.title || "Unknown"}`);

    try {
      const { url, duration, fileSize } = await uploadToGcs({
        storage,
        videoId,
        filePath,
        force,
        bucket,
        baseUrl,
        getFileSize,
        getAudioDuration,
        log,
      });

      if (episode) {
        episode.audioUrl = url;
        episode.audioDuration = duration;
        episode.audioFileSize = fileSize;
      }

      log(`  URL: ${url}`);
      log(`  Duration: ${formatDuration(duration)}`);
      log(`  Size: ${formatFileSize(fileSize)}`);
      log(`  ✓ Done!`);
      successCount++;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      error(`  ✗ Error: ${message}`);
      if (message.includes("Could not load the default credentials")) {
        error(
          `    Run \`gcloud auth application-default login\` to authenticate local uploads.`
        );
      }
      errorCount++;
    }
  }

  if (successCount > 0) {
    writeFileSync(episodesFile, JSON.stringify(updatedEpisodes, null, 2) + "\n");
    log(`\nUpdated episodes.json with ${successCount} audio URLs.`);
  }

  log(`\n${"=".repeat(40)}`);
  log(`Upload complete!`);
  log(`  Success: ${successCount}`);
  log(`  Errors: ${errorCount}`);

  return errorCount > 0 ? 1 : 0;
}
