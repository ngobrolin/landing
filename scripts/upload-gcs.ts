#!/usr/bin/env pnpm exec tsx

import { Storage } from "@google-cloud/storage";
import { realpathSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_GCS_BUCKET,
  DEFAULT_GCS_PROJECT,
  defaultBaseUrl,
  normalizeBaseUrl,
  runUploadCli,
} from "./lib/upload-gcs";

export * from "./lib/upload-gcs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT_DIR = join(__dirname, "..");
const AUDIO_DIR = join(ROOT_DIR, ".audio");
const EPISODES_FILE = join(ROOT_DIR, "src/data/episodes.json");

const GCS_PROJECT = process.env.GCS_PROJECT || DEFAULT_GCS_PROJECT;
const GCS_BUCKET = process.env.GCS_BUCKET || DEFAULT_GCS_BUCKET;
const GCS_BASE_URL = normalizeBaseUrl(
  process.env.GCS_BASE_URL || defaultBaseUrl(GCS_BUCKET)
);

function isMainModule(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return realpathSync(resolve(entry)) === realpathSync(__filename);
  } catch {
    return false;
  }
}

if (isMainModule()) {
  runUploadCli(process.argv.slice(2), {
    audioDir: AUDIO_DIR,
    episodesFile: EPISODES_FILE,
    project: GCS_PROJECT,
    bucket: GCS_BUCKET,
    baseUrl: GCS_BASE_URL,
    createStorage: (projectId) => new Storage({ projectId }),
  })
    .then((exitCode) => {
      if (exitCode !== 0) {
        process.exit(exitCode);
      }
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
