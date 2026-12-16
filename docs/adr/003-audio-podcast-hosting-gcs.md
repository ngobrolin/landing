# ADR-003: Migrate Podcast Audio Hosting from AWS S3 to Google Cloud Storage

## Status

Accepted (supersedes storage choice in [ADR-001](001-audio-podcast-hosting.md))

## Date

2026-12-16

## Context

[ADR-001](001-audio-podcast-hosting.md) placed podcast MP3 enclosures on AWS S3 (`ngobrolinweb-podcast` in `ap-southeast-1`) while initial AWS promotional credits were active. Consolidating podcast storage onto Google Cloud Storage in a dedicated GCP project improves billing and operational clarity while keeping Singapore regional latency (`asia-southeast1`) and direct HTTPS delivery without fixed load-balancer fees.

At migration time, the archive holds 185 MP3 enclosures (~15.3 GB) under `audio/<videoId>.mp3`.

## Decision

### Project & Bucket

- **GCP Project**: `ngobrolin-web` (dedicated project for context and billing isolation).
- **Bucket**: `gs://ngobrolinweb-podcast` in `asia-southeast1` (Singapore), `STANDARD` storage class, Uniform Bucket-Level Access enabled, 7-day soft delete policy, `GET`/`HEAD` CORS enabled, and `allUsers` granted `roles/storage.objectViewer`.
- **Public URL**: `https://storage.googleapis.com/ngobrolinweb-podcast/audio/<videoId>.mp3` (\$0 fixed monthly cost, native TLS and `Accept-Ranges: bytes` support for `<audio>` seeking and podcast clients).

### Migration & Feed Continuity

- **Data transfer**: Google Cloud Storage Transfer Service (`s3://ngobrolinweb-podcast/` -> `gs://ngobrolinweb-podcast/`) copies all 185 objects directly cloud-to-cloud while preserving exact bytes, `Content-Type: audio/mpeg`, and `Cache-Control: public, max-age=31536000`.
- **Subscriber stability**: `/podcast-rss.xml` keys `<guid isPermaLink="false">` on `videoId`, not `<enclosure url>`, so changing `audioUrl` to `storage.googleapis.com` does not cause Apple Podcasts or Spotify to re-download or duplicate episodes.
- **Tooling**: Replace `scripts/upload-s3.ts` (`@aws-sdk/client-s3`) with `scripts/upload-gcs.ts` (`@google-cloud/storage`), authenticating via Application Default Credentials (`gcloud auth application-default login`), enforcing non-overwrite preconditions unless `--force` is passed, and adding `--verify` to `HEAD`-check every published `audioUrl` against `audioFileSize` and `Accept-Ranges: bytes`.

## Consequences

### Positive

- Dedicated `ngobrolin-web` GCP project isolates storage billing and IAM from unrelated workloads.
- No static access keys required locally; uploads use `gcloud` Application Default Credentials.
- Atomic `ifGenerationMatch: 0` precondition prevents accidental object overwrites.

### Negative

- Direct GCS egress remains metered by download volume; if traffic grows substantially, a Cloudflare-proxied custom domain or CDN can be placed in front of GCS later without re-encoding objects.
