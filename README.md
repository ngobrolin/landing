# Ngobrolin WEB

Website untuk video podcast Ngobrolin WEB - hadir setiap Selasa malam jam 20:00 WIB.

## Tech Stack

- **Astro** - Static Site Generator
- **Tailwind CSS** - Styling
- **YouTube Data API** - Fetch playlist data

## Development

```bash
# Install dependencies
pnpm install

# Start dev server
pnpm run dev

# Build for production
pnpm run build

# Preview production build
pnpm run preview
```

## Weekly ops

For a status report of the whole pipeline, ask a skill-aware agent to run the `episode-pipeline`
skill at `.claude/skills/episode-pipeline/SKILL.md` (symlinked from `.agents/skills/`). It is
read-only by default and prepares new transcripts and summaries only when asked. It never fetches,
uploads, merges or deploys. A read-only per-video inventory on its own:
`pnpm exec tsx scripts/pipeline-status.ts`.

Priority order for podcast distribution and content enrichment:

### High priority (podcast distribution)

1. **Fetch YouTube playlist** → merge into `src/data/episodes.json`
   ```bash
   YOUTUBE_API_KEY=your_api_key pnpm exec tsx scripts/fetch-playlist.ts
   ```
   - Automated: `.github/workflows/fetch-playlist.yml` every Wednesday 08:00 WIB
   - See [Fetch YouTube Playlist Data](#fetch-youtube-playlist-data) for sync guards and retention rules

2. **Extract audio** from YouTube
   ```bash
   # Check status
   pnpm exec tsx scripts/extract-audio.ts --status
   
   # Extract next episode or all missing
   pnpm exec tsx scripts/extract-audio.ts --missing
   ```
   - Requires: `yt-dlp`, `ffmpeg`
   - See [Audio Podcast](#audio-podcast) for details

3. **Upload to Google Cloud Storage**
   ```bash
   # Check status
   pnpm exec tsx scripts/upload-gcs.ts --status

   # Upload (--missing checks local episodes.json; refuses to overwrite existing GCS objects unless --force)
   pnpm exec tsx scripts/upload-gcs.ts --missing

   # Verify live public audio URLs and byte sizes
   pnpm exec tsx scripts/upload-gcs.ts --verify
   ```
   - Requires: Google Cloud ADC via `gcloud auth application-default login` (project `ngobrolin-web`)
   - See [Audio Podcast](#audio-podcast) for details

4. **Commit audio metadata** — `upload-gcs.ts` writes `audioUrl`/`audioDuration`/`audioFileSize` into `src/data/episodes.json`; commit that edit or the episode silently disappears from `/podcast-rss.xml`

5. **Publish RSS** — `pnpm run build` generates `/podcast-rss.xml` from committed audio metadata

### Lower priority (content enrichment)

1. **Transcription** — prefer YouTube auto-captions (free, no API key):
   ```bash
   pnpm run transcribe:youtube --missing
   ```
   - See [Transcription](#transcription) for Whisper and OpenAI alternatives

2. **Summarize** — use an AI tool with the `summarizing-episodes` skill:
   - Skill-aware agents (Claude Code, Codex, Cursor, Copilot) load it from the repo; otherwise reference `@SUMMARIZE.md`, which points to it
   - Saves to `src/data/summaries/`
   - See [Summarization](#summarization) for workflow
   - After editing an existing summary (including `seoTitle` or `metaDescription`), stamp it so the sitemap `lastmod` moves:
     `pnpm exec tsx scripts/stamp-updated.ts src/data/summaries/<videoId>.json`. When to run it, and when not to, is under "Recording an edit" in the skill

3. **Extract tags** — after summaries change, regenerate `src/data/tags.json` (fully derived/replaced):
   ```bash
   pnpm exec tsx scripts/extract-tags.ts
   ```

4. **Update episode/site data** — comes from playlist sync + summaries/tags as already documented

5. **Verify on the web** — check episode listing + detail visibility:
   ```bash
   # Build first (preview does not rebuild)
   pnpm run build && pnpm run preview
   
   # Or run e2e tests (builds automatically)
   pnpm run test:e2e
   ```

## Fetch YouTube Playlist Data

To fetch all episodes from the YouTube playlist:

```bash
# Get a YouTube Data API key from Google Cloud Console
# https://console.cloud.google.com/apis/library/youtube.googleapis.com

# Run the fetch script
YOUTUBE_API_KEY=your_api_key pnpm exec tsx scripts/fetch-playlist.ts
```

This merges the playlist into `src/data/episodes.json`. It never deletes a record: an
episode the playlist stops returning (private, deleted, or simply removed) keeps its
entry — slug, audio metadata and all — and is marked `absentFromPlaylistSince`, so it
stays on the site and in the podcast feed. Every retention, reappearance and
private/deleted video is logged.

The script refuses to write and exits non-zero when the result would be untrustworthy —
an unreadable or empty `episodes.json`, a sync returning nothing, or a shrink beyond its
floor. Where an override exists it is printed with the refusal, already filled in and
copy-pasteable (`ALLOW_SYNC_SHRINK=<count>`, `ALLOW_EMPTY_BASELINE=1`); both are per-run
only, and a sync returning zero entries takes no override at all.
Use the printed command rather than deleting `episodes.json`, which would re-derive every
slug from its current YouTube title and move published URLs. The weekly workflow takes the
shrink override through its `allow_shrink` `workflow_dispatch` input.

The same run also refreshes `src/data/channel-subscribers.json` — the channel subscriber
count `/partners` publishes — from public `channels.list` data using that same read-only
key. It never fails the run and only rewrites the file when the count moves, so most runs
log it and leave it alone. See "`/partners` figures" in `AGENTS.md` for the rules.

## Transcription

Three transcription backends write the same transcript JSON shape. Prefer YouTube
auto-captions for new/missing episodes (free, no cookies, no media download). Use
local Whisper or the OpenAI API when you want higher quality and accept their
setup or cost. Existing Whisper transcripts should not be overwritten with
YouTube captions — pass `--force` only when you intentionally want that.

### Option A: YouTube auto-captions (default for new episodes)

Uses `yt-dlp` to fetch Indonesian auto-generated subtitles only — no API key,
browser cookies, or media download. Writes `source: "youtube-auto"` for
provenance; older Whisper transcripts omit that field and stay unlabeled.

```bash
# Transcribe next episode without transcript
pnpm run transcribe:youtube

# Transcribe all missing episodes
pnpm run transcribe:youtube --missing

# Transcribe specific episode(s)
pnpm run transcribe:youtube <videoId> [...]

# Re-transcribe everything (overwrites existing files)
pnpm run transcribe:youtube --all --force
```

#### Options

| Flag            | Description                                         | Default |
| --------------- | --------------------------------------------------- | ------- |
| `--limit <n>`   | Max number of episodes to process                   | None    |
| `--lang <code>` | Subtitle language to request                        | `id`    |
| `--force`       | Overwrite transcripts that already exist            | Off     |
| `--delay <s>`   | Seconds to wait between episodes (avoids HTTP 429)  | `3`     |
| `--missing`     | Process episodes without transcripts                | -       |
| `--all`         | Process all episodes (use with `--force` to overwrite) | -    |

#### Requirements

- **yt-dlp**: Install via `brew install yt-dlp` ([GitHub](https://github.com/yt-dlp/yt-dlp))

Rolling-caption reconstruction lives in `scripts/lib/vtt.ts` (module comment).

---

### Option B: Local Whisper (whisper.cpp)

Runs entirely offline. Requires a local model file and `whisper-cli` installed.

```bash
# Transcribe next episode without transcript
pnpm run transcribe

# Transcribe specific episode
pnpm run transcribe <videoId>

# Transcribe all missing episodes
pnpm run transcribe --missing

# Re-transcribe all episodes
pnpm run transcribe --all
```

#### Options

| Flag                 | Description                                                            | Default                       |
| -------------------- | ---------------------------------------------------------------------- | ----------------------------- |
| `--model <path>`     | Path to Whisper model (.bin)                                           | `~/Downloads/ggml-medium.bin` |
| `--browser <name>`   | Browser for cookies (chrome, brave, firefox, etc.)                     | `brave`                       |
| `--limit <number>`   | Max number of episodes to process                                      | None (all)                    |
| `--suppress-nst`     | Use Whisper's `-sns` flag to suppress non-speech tokens (music, etc.)  | Off (uses post-filter)        |
| `--missing`          | Process episodes without transcripts                                   | -                             |
| `--all`              | Process all episodes                                                   | -                             |

#### Examples

```bash
# Transcribe 5 missing episodes with custom model
pnpm run transcribe --missing --limit 5 --model ~/Downloads/ggml-medium.bin

# Transcribe all missing using Chrome cookies
pnpm run transcribe --missing --browser chrome

# Transcribe specific episode with all options
pnpm run transcribe abc123xyz --model ~/models/ggml-large.bin --browser firefox --limit 1

# Transcribe with Whisper's native non-speech suppression (faster, no post-filter)
pnpm run transcribe --missing --suppress-nst
```

#### Requirements

- **whisper-cli**: Install via `brew install whisper-cpp` ([GitHub](https://github.com/ggml-org/whisper.cpp)) - Metal GPU acceleration enabled on Apple Silicon
- **yt-dlp**: Install via `brew install yt-dlp` ([GitHub](https://github.com/yt-dlp/yt-dlp))
- **Whisper model**: Download from [huggingface.co/ggerganov/whisper.cpp](https://huggingface.co/ggerganov/whisper.cpp/tree/main)

  Available models (size → speed vs accuracy):

  - `ggml-tiny.bin` (~39MB) - Fastest, lowest accuracy
  - `ggml-base.bin` (~74MB) - Fast, good accuracy
  - `ggml-small.bin` (~244MB) - Balanced
  - `ggml-medium.bin` (~769MB) - Slower, better accuracy
  - `ggml-large-v3.bin` (~3.1GB) - Slowest, best accuracy

  ```bash
  # Example: download medium model
  wget https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-medium.bin -P ~/Downloads
  ```

---

### Option C: OpenAI Whisper API (cloud)

Uses the OpenAI Whisper API (or any OpenAI-compatible endpoint, e.g. Groq). No local model needed — requires an API key and internet access. Downloads audio as mp3.

#### Prerequisites

- **OPENAI_API_KEY**: Get from [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
- **yt-dlp**: Install via `brew install yt-dlp` ([GitHub](https://github.com/yt-dlp/yt-dlp))
- **ffmpeg** (includes ffprobe): Install via `brew install ffmpeg` — required for splitting audio files larger than 24MB

#### Basic usage

```bash
# Transcribe next missing episode
OPENAI_API_KEY=sk-... pnpm run transcribe:openai

# Transcribe specific episode
OPENAI_API_KEY=sk-... pnpm run transcribe:openai <videoId>

# Transcribe all missing episodes
OPENAI_API_KEY=sk-... pnpm run transcribe:openai --missing

# Re-transcribe all episodes
OPENAI_API_KEY=sk-... pnpm run transcribe:openai --all
```

#### Options

| Flag                  | Description                                          | Default      |
| --------------------- | ---------------------------------------------------- | ------------ |
| `--model <name>`      | API model name                                       | `whisper-1`  |
| `--base-url <url>`    | Custom OpenAI-compatible endpoint base URL           | OpenAI default |
| `--browser <name>`    | Browser for cookies (chrome, brave, firefox, etc.)   | `brave`      |
| `--limit <number>`    | Max number of episodes to process                    | None (all)   |
| `--missing`           | Process episodes without transcripts                 | -            |
| `--all`               | Process all episodes                                 | -            |

#### Examples

```bash
# Transcribe 3 missing episodes
OPENAI_API_KEY=sk-... pnpm run transcribe:openai --missing --limit 3

# Use a different browser for cookies
OPENAI_API_KEY=sk-... pnpm run transcribe:openai --missing --browser chrome

# Use Groq's OpenAI-compatible endpoint (whisper-large-v3)
OPENAI_API_KEY=gsk_... pnpm run transcribe:openai \
  --base-url https://api.groq.com/openai/v1 \
  --model whisper-large-v3 \
  --missing

# Smoke test: re-transcribe one known episode to verify output
OPENAI_API_KEY=sk-... pnpm run transcribe:openai 0o-PcX6pR2E
```

#### Verifying output

After running, check that the transcript was saved correctly:

```bash
node -e "
const t = JSON.parse(require('fs').readFileSync('src/data/transcripts/<videoId>.json', 'utf-8'));
console.log('videoId:', t.videoId);
console.log('language:', t.language);
console.log('segments:', t.segments.length);
console.log('first segment:', JSON.stringify(t.segments[0]));
console.log('fullText length:', t.fullText.length);
"
```

#### Notes

- Audio is downloaded as mp3 (not wav) — much smaller than wav
- Files over 24MB are automatically split into chunks using `ffmpeg`/`ffprobe` and transcribed sequentially with timestamp offsets merged into a single transcript
- The same non-conversation filter (`[Musik]`, `[tertawa]`, etc.) is applied as in the local script
- Per-episode errors are caught and logged — processing continues to the next episode on failure
- The script checks all requirements (API key, yt-dlp, ffmpeg, ffprobe) before starting and reports any missing ones

---

### Filtering Non-Conversation Elements

The Whisper backends (Options B and C) automatically filter out non-conversation
segments like `[Musik]`, `[Music]`, `[tertawa]`, etc. from the final transcript.
YouTube auto-captions (Option A) keep caption text as emitted after rolling-cue
reconstruction — they do not apply that post-filter.

The local Whisper script additionally supports `--suppress-nst` to use Whisper's
native `-sns` flag during transcription instead of post-filtering.

Each script finds executables in your PATH, with fallback to hardcoded paths if needed.

## Audio Podcast

Extract audio from YouTube and upload to Google Cloud Storage (`gs://ngobrolinweb-podcast`) for Apple Podcasts/Spotify distribution:

```bash
# Check status
pnpm exec tsx scripts/extract-audio.ts --status
pnpm exec tsx scripts/upload-gcs.ts --status

# Extract next episode (oldest first)
pnpm exec tsx scripts/extract-audio.ts

# Extract all missing
pnpm exec tsx scripts/extract-audio.ts --missing

# Upload to GCS (requires gcloud ADC; refuses to overwrite unless --force)
pnpm exec tsx scripts/upload-gcs.ts

# Upload all extracted
pnpm exec tsx scripts/upload-gcs.ts --missing

# Verify published audio enclosures
pnpm exec tsx scripts/upload-gcs.ts --verify
```

Requires `yt-dlp` and `ffmpeg` installed locally, plus Google Cloud Application Default Credentials (`gcloud auth application-default login`).

Podcast RSS feed available at `/podcast-rss.xml`.

## Summarization

Summaries are written by an AI tool following the `summarizing-episodes` skill at
`.claude/skills/summarizing-episodes/SKILL.md` (symlinked from `.agents/skills/` for other
agents). The skill is the contract: Bahasa Indonesia, the JSON shape, grounding rules, and the
check, tag and test steps.

1. Open the repo in a skill-aware agent (Claude Code, Codex, Cursor, Copilot) and ask it to
   summarize the next episode. In other tools, reference `@SUMMARIZE.md`, which points to the skill.
2. The agent finds episodes with transcripts but no summaries, writes one in Indonesian to
   `src/data/summaries/`, and checks it.

Useful commands on their own:

```bash
# Episodes with a transcript but no summary
pnpm exec tsx scripts/check-summary.ts --missing

# Check a summary (or a draft anywhere named <videoId>.json) against the contract
pnpm exec tsx scripts/check-summary.ts src/data/summaries/<videoId>.json
```

Example:

```
> @SUMMARIZE.md please summarize the next episode
```

## Project Structure

```
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── EpisodeCard.astro
│   │   └── YouTubeEmbed.astro
│   ├── data/
│   │   └── episodes.json       # Episode data from YouTube
│   ├── layouts/
│   │   └── Layout.astro
│   ├── lib/
│   │   └── episodes.ts         # Episode utilities
│   ├── pages/
│   │   ├── about.astro
│   │   ├── episodes/
│   │   │   ├── index.astro
│   │   │   └── [slug].astro
│   │   └── index.astro
│   └── styles/
│       └── global.css
├── scripts/
│   └── fetch-playlist.ts       # YouTube playlist fetcher
└── astro.config.mjs
```

## Deployment

Deploy to any static hosting:

- **Cloudflare Pages**: Connect repo, build command `pnpm run build`, output `dist`
- **Netlify**: Same settings
- **Vercel**: Auto-detected

## Analytics (Optional)

This site supports optional [Umami](https://umami.is) analytics (pageviews + custom events).

Configure at build time (e.g. Cloudflare Pages env vars):

- `PUBLIC_UMAMI_WEBSITE_ID` (required to enable)
- `PUBLIC_UMAMI_SCRIPT_URL` (optional; default `https://cloud.umami.is/script.js`)
- `PUBLIC_UMAMI_DOMAINS` (optional; e.g. `ngobrol.in`)

Tracked events include: `outbound_click`, `subscribe_click`, `cta_click`, `share_click`, `video_play`.

## License

MIT
