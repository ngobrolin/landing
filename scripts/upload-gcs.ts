#!/usr/bin/env pnpm exec tsx

import { Storage } from "@google-cloud/storage";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { formatDuration, formatFileSize } from "./lib/utils";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = join(__dirname, "..");
const AUDIO_DIR = join(ROOT_DIR, ".audio");
const EPISODES_FILE = join(ROOT_DIR, "src/data/episodes.json");

// Google Cloud Storage Configuration
const GCS_PROJECT = process.env.GCS_PROJECT || "ngobrolin-web";
const GCS_BUCKET = process.env.GCS_BUCKET || "ngobrolinweb-podcast";
const GCS_BASE_URL = (
  process.env.GCS_BASE_URL || `https://storage.googleapis.com/${GCS_BUCKET}`
).replace(/\/+$/, "");

interface Episode {
  videoId: string;
  title: string;
  description: string;
  publishedAt: string;
  thumbnail: string;
  position: number;
  audioUrl?: string;
  audioDuration?: number;
  audioFileSize?: number;
  [key: string]: unknown;
}

function getEpisodes(): Episode[] {
  return JSON.parse(readFileSync(EPISODES_FILE, "utf-8"));
}

function saveEpisodes(episodes: Episode[]): void {
  writeFileSync(EPISODES_FILE, JSON.stringify(episodes, null, 2) + "\n");
}

function getLocalAudioFiles(): Set<string> {
  if (!existsSync(AUDIO_DIR)) {
    return new Set();
  }
  return new Set(
    readdirSync(AUDIO_DIR)
      .filter((f) => f.endsWith(".mp3"))
      .map((f) => f.slice(0, -4))
  );
}

function getAudioDuration(filePath: string): number {
  try {
    const result = execFileSync(
      "ffprobe",
      ["-v", "quiet", "-show_entries", "format=duration", "-of", "csv=p=0", filePath],
      { encoding: "utf-8" }
    ).trim();
    return Math.round(parseFloat(result));
  } catch {
    return 0;
  }
}

async function checkGcsExists(storage: Storage, key: string): Promise<boolean> {
  const [exists] = await storage.bucket(GCS_BUCKET).file(key).exists();
  return exists;
}

async function uploadToGcs(
  storage: Storage,
  videoId: string,
  filePath: string,
  force: boolean
): Promise<{ url: string; duration: number; fileSize: number }> {
  const key = `audio/${videoId}.mp3`;
  const stats = statSync(filePath);
  const duration = getAudioDuration(filePath);

  if (!duration) {
    throw new Error(`ffprobe could not read audio duration from ${filePath}`);
  }

  if (!force && (await checkGcsExists(storage, key))) {
    throw new Error(
      `gs://${GCS_BUCKET}/${key} already exists. Pass --force to overwrite.`
    );
  }

  console.log(`  Uploading to gs://${GCS_BUCKET}/${key}...`);

  await storage.bucket(GCS_BUCKET).upload(filePath, {
    destination: key,
    ...(force ? {} : { preconditionOpts: { ifGenerationMatch: 0 } }),
    metadata: {
      contentType: "audio/mpeg",
      cacheControl: "public, max-age=31536000",
    },
  });

  const url = `${GCS_BASE_URL}/${key}`;
  return { url, duration, fileSize: stats.size };
}

async function verifyPublicAudio(episodes: Episode[]): Promise<void> {
  const withAudio = episodes.filter((e) => e.audioUrl);
  console.log(`Verifying ${withAudio.length} published audio URLs (HEAD)...\n`);

  const concurrency = 16;
  const failures: string[] = [];
  let checked = 0;

  for (let i = 0; i < withAudio.length; i += concurrency) {
    const batch = withAudio.slice(i, i + concurrency);
    await Promise.all(
      batch.map(async (ep) => {
        const url = ep.audioUrl!;
        try {
          const res = await fetch(url, { method: "HEAD" });
          const length = Number(res.headers.get("content-length") || 0);
          const ranges = res.headers.get("accept-ranges") || "";
          if (res.status !== 200) {
            failures.push(`${ep.videoId}: HTTP ${res.status} (${url})`);
          } else if (ep.audioFileSize && length !== ep.audioFileSize) {
            failures.push(
              `${ep.videoId}: size mismatch (expected ${ep.audioFileSize}, got ${length})`
            );
          } else if (!ranges.includes("bytes")) {
            failures.push(`${ep.videoId}: missing Accept-Ranges: bytes (${ranges})`);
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
    console.error(`Verification failed (${failures.length}/${checked}):`);
    for (const f of failures) console.error(`  ✗ ${f}`);
    process.exit(1);
  }

  console.log(`✓ Verified all ${checked} audio URLs (HTTP 200, exact byte size, Accept-Ranges: bytes).`);
}

function printHelp(): void {
  console.log(`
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
`);
}

async function main() {
  const rawArgs = process.argv.slice(2);
  const force = rawArgs.includes("--force");
  const args = rawArgs.filter((a) => a !== "--force");

  const episodes = getEpisodes();
  const localAudio = getLocalAudioFiles();

  // Episodes with local audio but no audioUrl in JSON (oldest first)
  const notUploaded = episodes
    .filter((e) => localAudio.has(e.videoId) && !e.audioUrl)
    .sort((a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime());

  if (args[0] === "--help") {
    printHelp();
    return;
  }

  if (args[0] === "--status") {
    const withAudioUrl = episodes.filter((e) => e.audioUrl).length;
    console.log(`Total episodes: ${episodes.length}`);
    console.log(`Local audio files: ${localAudio.size}`);
    console.log(`Uploaded (has audioUrl): ${withAudioUrl}`);
    console.log(`Ready to upload: ${notUploaded.length}`);
    return;
  }

  if (args[0] === "--verify") {
    await verifyPublicAudio(episodes);
    return;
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
        console.error(`Audio files not found for: ${missing.join(", ")}`);
        console.error(`Run extract-audio.ts first.`);
      }
    }
  } else {
    // Default: upload next one not uploaded
    toProcess = notUploaded.slice(0, 1).map((e) => e.videoId);
  }

  if (toProcess.length === 0) {
    console.log("No audio files to upload!");
    console.log("Run extract-audio.ts first to create audio files.");
    return;
  }

  const storage = new Storage({ projectId: GCS_PROJECT });

  console.log(`Uploading ${toProcess.length} file(s) to Google Cloud Storage...\n`);
  console.log(`Project: ${GCS_PROJECT}`);
  console.log(`Bucket:  gs://${GCS_BUCKET}`);
  console.log(`Force:   ${force}\n`);

  let successCount = 0;
  let errorCount = 0;
  const updatedEpisodes = [...episodes];

  for (const videoId of toProcess) {
    const episode = updatedEpisodes.find((e) => e.videoId === videoId);
    const filePath = join(AUDIO_DIR, `${videoId}.mp3`);

    console.log(`\n[${videoId}] ${episode?.title || "Unknown"}`);

    try {
      const { url, duration, fileSize } = await uploadToGcs(
        storage,
        videoId,
        filePath,
        force
      );

      if (episode) {
        episode.audioUrl = url;
        episode.audioDuration = duration;
        episode.audioFileSize = fileSize;
      }

      console.log(`  URL: ${url}`);
      console.log(`  Duration: ${formatDuration(duration)}`);
      console.log(`  Size: ${formatFileSize(fileSize)}`);
      console.log(`  ✓ Done!`);
      successCount++;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`  ✗ Error: ${message}`);
      if (message.includes("Could not load the default credentials")) {
        console.error(
          `    Run \`gcloud auth application-default login\` to authenticate local uploads.`
        );
      }
      errorCount++;
    }
  }

  // Save updated episodes
  if (successCount > 0) {
    saveEpisodes(updatedEpisodes);
    console.log(`\nUpdated episodes.json with ${successCount} audio URLs.`);
  }

  console.log(`\n${"=".repeat(40)}`);
  console.log(`Upload complete!`);
  console.log(`  Success: ${successCount}`);
  console.log(`  Errors: ${errorCount}`);

  if (errorCount > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
