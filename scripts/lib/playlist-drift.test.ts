import { describe, it, expect } from "vitest";
import {
  EPISODE_TITLE_PATTERN,
  isEpisodeTitle,
  isEpisode,
  parseIsoDuration,
  findMissingEpisodes,
  detectConventionDrift,
  durationLookupBatches,
  assertDurationsComplete,
  recentPlaylistSample,
  formatIssueBody,
  ISSUE_TITLE,
  type ChannelVideo,
} from "./playlist-drift";

const NOW = new Date("2026-08-22T00:00:00Z");

function video(over: Partial<ChannelVideo> = {}): ChannelVideo {
  return {
    videoId: "vid1",
    title: "Something - Ngobrolin WEB",
    publishedAt: "2026-08-19T02:37:44Z",
    ...over,
  };
}

describe("isEpisodeTitle", () => {
  it("matches the ` - Ngobrolin WEB` suffix convention", () => {
    expect(isEpisodeTitle("Model Context Protocol - Ngobrolin WEB")).toBe(true);
  });

  it("ignores trailing whitespace", () => {
    expect(isEpisodeTitle("State of CSS - Ngobrolin WEB  ")).toBe(true);
  });

  it("is case insensitive", () => {
    expect(isEpisodeTitle("Tailwind - ngobrolin web")).toBe(true);
  });

  // Real titles from the playlist. The convention drifted over the years, and
  // an episode this rule misses is exactly the failure the check exists to stop.
  it.each([
    "Local Development Server - Ngobrolin WEB",
    "Ngobrolin Linter - Ngobrolin WEB ep51",
    "Ngobrolin Island Architecture - Ngobrolin WEB Ep1",
    "Ngobrolin PHP - Ngobrolin WEB & @sandhikagalihWPU",
    "Optimasi Performa JS - Ngborlin WEB",
    "Ngobrolin Otomasi bersama Jecelyn - Ngobrolin WEB ep36",
    "33 Fitur CSS 2026 Pengganti JavaScript | Ngobrolin WEB",
    "Kenapa Tiap Hari Muncul Browser Baru? | Ngobrolin WEB",
  ])("matches the real playlist title %j", (title) => {
    expect(isEpisodeTitle(title)).toBe(true);
  });

  // Real non-episode uploads from the same channel.
  it.each([
    "Praktik tokenmaxxing di Meta?!",
    "Instagram ngebug gara-gara vibe coding",
    "Apa bedanya chatbot/coding assistant dengan coding agent?",
    "\u2728\ud83d\udd34  Loop Engineering - Coding dengan AI bagian 8",
    "Ngobrolin WEB bahas AI",
  ])("rejects the clip or short %j", (title) => {
    expect(isEpisodeTitle(title)).toBe(false);
  });

  it("requires the separator, so a passing mention is not an episode", () => {
    expect(isEpisodeTitle("Rekap Ngobrolin WEB sepanjang 2026")).toBe(false);
  });

  it("rejects empty titles", () => {
    expect(isEpisodeTitle("")).toBe(false);
  });

  it("exposes the rule as a single exported pattern", () => {
    expect(EPISODE_TITLE_PATTERN).toBeInstanceOf(RegExp);
  });
});

describe("parseIsoDuration", () => {
  it.each([
    ["PT37M44S", 37 * 60 + 44],
    ["PT1H49M34S", 3600 + 49 * 60 + 34],
    ["PT2H", 7200],
    ["PT45S", 45],
    ["P1DT2H", 26 * 3600],
    ["P0D", 0],
  ])("reads %s as %i seconds", (iso, seconds) => {
    expect(parseIsoDuration(iso)).toBe(seconds);
  });

  it.each(["", "1:23:45", "PT", "P", "garbage"])("returns null for %j", (iso) => {
    expect(parseIsoDuration(iso)).toBeNull();
  });
});

describe("isEpisode", () => {
  it("accepts a branded title without needing a duration", () => {
    expect(isEpisode({ title: "Laracon - Ngobrolin WEB" })).toBe(true);
  });

  it("accepts a branded title even when the duration is short", () => {
    expect(isEpisode({ title: "Laracon - Ngobrolin WEB", duration: "PT5M" })).toBe(true);
  });

  // Real unbranded episodes from the playlist; the shortest in the archive is 37m44s.
  it.each([
    ["Bikin AI yang Merakit UI Sendiri secara Real-Time", "PT1H16M28S"],
    ["Ngobrolin WEB edisi Offline Surabaya", "PT37M44S"],
  ])("accepts the unbranded episode %j by its duration", (title, duration) => {
    expect(isEpisode({ title, duration })).toBe(true);
  });

  it("puts the duration threshold at exactly 30 minutes", () => {
    expect(isEpisode({ title: "Untitled", duration: "PT30M" })).toBe(true);
    expect(isEpisode({ title: "Untitled", duration: "PT29M59S" })).toBe(false);
  });

  it("rejects an unbranded title whose duration is unknown or unreadable", () => {
    expect(isEpisode({ title: "Bedah Coding Harness" })).toBe(false);
    expect(isEpisode({ title: "Bedah Coding Harness", duration: "nonsense" })).toBe(false);
  });

  it("rejects an unbranded short clip", () => {
    expect(isEpisode({ title: "Praktik tokenmaxxing di Meta?!", duration: "PT58S" })).toBe(false);
  });

  // The channel's other livestream series all open with this prefix and run long.
  it.each([
    "\u2728\ud83d\udd34 Latihan Validasi Ide - Vibe Streaming",
    "\u2728\ud83d\udd34  Loop Engineering - Coding dengan AI bagian 8",
  ])("keeps the adjacent livestream series %j out of the duration fallback", (title) => {
    expect(isEpisode({ title, duration: "PT2H" })).toBe(false);
  });
});

describe("findMissingEpisodes", () => {
  it("flags an episode published to the channel but absent from the playlist", () => {
    const missing = findMissingEpisodes(
      [video({ videoId: "qei6_h3wwPY", title: "Model Context Protocol - Ngobrolin WEB" })],
      new Set(["-TwyNC_SSFY"]),
      { now: NOW },
    );

    expect(missing).toHaveLength(1);
    expect(missing[0].videoId).toBe("qei6_h3wwPY");
  });

  it("stays quiet when every published episode is in the playlist", () => {
    const missing = findMissingEpisodes(
      [video({ videoId: "-TwyNC_SSFY", title: "Local Development Server - Ngobrolin WEB" })],
      new Set(["-TwyNC_SSFY"]),
      { now: NOW },
    );

    expect(missing).toEqual([]);
  });

  it("ignores channel uploads that are not episodes", () => {
    const missing = findMissingEpisodes(
      [video({ videoId: "sV581caU4og", title: "Instagram ngebug gara-gara vibe coding" })],
      new Set(),
      { now: NOW },
    );

    expect(missing).toEqual([]);
  });

  it("flags an unbranded upload that runs episode length", () => {
    const missing = findMissingEpisodes(
      [video({ videoId: "unbranded", title: "Bedah Coding Harness", duration: "PT1H56M29S" })],
      new Set(),
      { now: NOW },
    );

    expect(missing.map((v) => v.videoId)).toEqual(["unbranded"]);
  });

  it("ignores long uploads from the adjacent livestream series", () => {
    const missing = findMissingEpisodes(
      [video({ title: "\u2728\ud83d\udd34 Latihan Validasi Ide - Vibe Streaming", duration: "PT2H" })],
      new Set(),
      { now: NOW },
    );

    expect(missing).toEqual([]);
  });

  it("ignores episodes published before the lookback window", () => {
    const missing = findMissingEpisodes(
      [video({ videoId: "old", publishedAt: "2026-01-01T00:00:00Z" })],
      new Set(),
      { now: NOW },
    );

    expect(missing).toEqual([]);
  });

  it("honours a custom window", () => {
    const args = [
      [video({ videoId: "x", publishedAt: "2026-08-01T00:00:00Z" })],
      new Set<string>(),
    ] as const;

    expect(findMissingEpisodes(...args, { now: NOW, windowDays: 60 })).toHaveLength(1);
    expect(findMissingEpisodes(...args, { now: NOW, windowDays: 7 })).toEqual([]);
  });

  it("returns newest first", () => {
    const missing = findMissingEpisodes(
      [
        video({ videoId: "older", publishedAt: "2026-08-10T00:00:00Z" }),
        video({ videoId: "newer", publishedAt: "2026-08-19T00:00:00Z" }),
      ],
      new Set(),
      { now: NOW },
    );

    expect(missing.map((v) => v.videoId)).toEqual(["newer", "older"]);
  });

  it("does not flag videos published in the future", () => {
    const missing = findMissingEpisodes(
      [video({ videoId: "scheduled", publishedAt: "2026-09-01T00:00:00Z" })],
      new Set(),
      { now: NOW },
    );

    expect(missing).toEqual([]);
  });
});

describe("durationLookupBatches", () => {
  it("asks for nothing when every candidate title already matches", () => {
    expect(
      durationLookupBatches([video({ videoId: "a" })], new Set(), [video({ videoId: "b" })], { now: NOW }),
    ).toEqual([]);
  });

  it("asks only for unbranded uploads that could be missing episodes", () => {
    const uploads = [
      video({ videoId: "eligible", title: "Bedah Coding Harness" }),
      video({ videoId: "branded", title: "Laracon - Ngobrolin WEB" }),
      video({ videoId: "listed", title: "Unbranded but listed" }),
      video({ videoId: "old", title: "Unbranded but old", publishedAt: "2026-01-01T00:00:00Z" }),
      video({ videoId: "future", title: "Unbranded premiere", publishedAt: "2026-09-01T00:00:00Z" }),
      video({ videoId: "undated", title: "Unbranded, no date", publishedAt: "" }),
      video({ videoId: "series", title: "\u2728\ud83d\udd34 Latihan Validasi Ide - Vibe Streaming" }),
    ];

    expect(durationLookupBatches(uploads, new Set(["listed"]), [], { now: NOW })).toEqual([["eligible"]]);
  });

  it("asks for unbranded playlist sample entries and dedupes across both sources", () => {
    const sample = [
      video({ videoId: "shared", title: "Bedah Coding Harness" }),
      video({ videoId: "shared", title: "Bedah Coding Harness" }),
      video({ videoId: "sampleOnly", title: "Deno Diakuisisi Cloudflare" }),
      video({ videoId: "branded", title: "Laracon - Ngobrolin WEB" }),
    ];
    const uploads = [video({ videoId: "shared", title: "Bedah Coding Harness" })];

    expect(durationLookupBatches(uploads, new Set(), sample, { now: NOW })).toEqual([["shared", "sampleOnly"]]);
  });

  it("splits the IDs into batches of at most 50", () => {
    const uploads = Array.from({ length: 101 }, (_, i) => video({ videoId: `v${i}`, title: `Unbranded ${i}` }));
    const batches = durationLookupBatches(uploads, new Set(), [], { now: NOW });

    expect(batches.map((batch) => batch.length)).toEqual([50, 50, 1]);
    expect(batches.flat()).toHaveLength(101);
  });
});

describe("assertDurationsComplete", () => {
  it("passes when every requested ID came back with a readable duration", () => {
    expect(() => assertDurationsComplete(["a", "b"], new Map([["a", "PT1H"], ["b", "P0D"]]))).not.toThrow();
  });

  it("passes when nothing was requested", () => {
    expect(() => assertDurationsComplete([], new Map())).not.toThrow();
  });

  it("throws naming an ID the API did not return, so a partial result cannot close the alert", () => {
    expect(() => assertDurationsComplete(["a", "gone"], new Map([["a", "PT1H"]]))).toThrow(/gone/);
  });

  it("throws naming an ID whose duration cannot be read", () => {
    expect(() => assertDurationsComplete(["bad"], new Map([["bad", "1:23"]]))).toThrow(/bad/);
  });
});

describe("recentPlaylistSample", () => {
  it("returns the newest entries first, up to the sample size", () => {
    const sample = recentPlaylistSample(
      [
        video({ videoId: "old", publishedAt: "2026-01-01T00:00:00Z" }),
        video({ videoId: "new", publishedAt: "2026-08-01T00:00:00Z" }),
        video({ videoId: "mid", publishedAt: "2026-05-01T00:00:00Z" }),
      ],
      2,
    );

    expect(sample.map((v) => v.videoId)).toEqual(["new", "mid"]);
  });

  it("skips private or deleted placeholders that carry no air date", () => {
    const sample = recentPlaylistSample(
      [
        video({ videoId: "private", title: "Private video", publishedAt: "" }),
        video({ videoId: "real", publishedAt: "2026-08-01T00:00:00Z" }),
      ],
      10,
    );

    expect(sample.map((v) => v.videoId)).toEqual(["real"]);
  });
});

describe("detectConventionDrift", () => {
  const titled = (...titles: string[]) => titles.map((title) => ({ title }));

  it("reports no drift while recent playlist entries follow the convention", () => {
    expect(
      detectConventionDrift(
        titled("Local Development Server - Ngobrolin WEB", "State of CSS - Ngobrolin WEB", "Tailwind - Ngobrolin WEB"),
      ),
    ).toBeNull();
  });

  it("reports drift when known-good playlist entries stop matching the rule", () => {
    const drift = detectConventionDrift(
      titled("Episode 178: Local Development Server", "Episode 177: State of CSS", "Episode 176: Tailwind"),
    );

    expect(drift).not.toBeNull();
    expect(drift!.matched).toBe(0);
    expect(drift!.sampled).toBe(3);
  });

  it("tolerates a single off-convention title without crying drift", () => {
    expect(
      detectConventionDrift(
        titled("Local Development Server - Ngobrolin WEB", "Liputan langsung Google I/O", "Tailwind - Ngobrolin WEB"),
      ),
    ).toBeNull();
  });

  // The ten newest playlist entries when issue 169 fired: only 3 matched the old title rule.
  it("accepts the December 2026 sample that raised issue 169", () => {
    expect(
      detectConventionDrift([
        { title: "33 Fitur CSS 2026 Pengganti JavaScript | Ngobrolin WEB", duration: "PT1H49M34S" },
        { title: "Kenapa Tiap Hari Muncul Browser Baru? | Ngobrolin WEB", duration: "PT1H45M30S" },
        { title: "Bikin AI yang Merakit UI Sendiri secara Real-Time", duration: "PT1H16M28S" },
        { title: "Kenapa Aplikasi AI-mu Tidak Dipakai Orang? Bedah Buku The Mom Test", duration: "PT1H33M30S" },
        { title: "Deno Diakuisisi Cloudflare: Awal Kejayaan atau Tamat?", duration: "PT1H29M34S" },
        { title: "Bedah Coding Harness", duration: "PT1H56M29S" },
        { title: "Celah Keamanan Minggu Ini yang Bikin Banyak Web Dev Kecolongan", duration: "PT1H21M44S" },
        { title: "State of Devs - Ngobrolin WEB" },
        { title: "Laracon - Ngobrolin WEB" },
        { title: "EffectTS 4.0: Over-Engineering atau Masa Depan TypeScript?", duration: "PT1H26M33S" },
      ]),
    ).toBeNull();
  });

  it("still reports drift when unbranded entries have no known duration", () => {
    const drift = detectConventionDrift([
      ...titled("Bikin AI yang Merakit UI Sendiri secara Real-Time", "Bedah Coding Harness"),
      { title: "Laracon - Ngobrolin WEB" },
    ]);

    expect(drift).toEqual({ matched: 1, sampled: 3 });
  });

  it("returns null when there is nothing to sample", () => {
    expect(detectConventionDrift([])).toBeNull();
  });
});

describe("issue rendering", () => {
  it("uses a stable title so re-runs update instead of duplicating", () => {
    expect(ISSUE_TITLE).toMatch(/playlist/i);
  });

  it("lists each missing episode with a watch link and the manual fix", () => {
    const body = formatIssueBody(
      [video({ videoId: "qei6_h3wwPY", title: "Model Context Protocol - Ngobrolin WEB" })],
      null,
      { playlistId: "PLTY", windowDays: 60 },
    );

    expect(body).toContain("Model Context Protocol - Ngobrolin WEB");
    expect(body).toContain("https://www.youtube.com/watch?v=qei6_h3wwPY");
    expect(body).toContain("PLTY");
    expect(body).toMatch(/cannot add|manually|by hand/i);
  });

  it("marks an episode matched by duration alone as a candidate for review", () => {
    const body = formatIssueBody(
      [
        video({ videoId: "branded", title: "Laracon - Ngobrolin WEB" }),
        video({ videoId: "unbranded", title: "Bedah Coding Harness", duration: "PT1H56M29S" }),
      ],
      null,
      { playlistId: "PLTY", windowDays: 60 },
    );
    const lineFor = (id: string) => body.split("\n").find((line) => line.includes(id))!;

    expect(lineFor("unbranded")).toMatch(/candidate for review/i);
    expect(lineFor("branded")).not.toMatch(/candidate for review/i);
  });

  it("mentions convention drift when the title rule looks stale", () => {
    const body = formatIssueBody([], { matched: 0, sampled: 5 }, { playlistId: "PLTY", windowDays: 60 });
    expect(body).toMatch(/convention/i);
  });

  it("describes both halves of the episode rule in the drift alert", () => {
    const body = formatIssueBody([], { matched: 3, sampled: 10 }, { playlistId: "PLTY", windowDays: 60 });

    expect(body).toContain("Only 3 of the 10 most recent playlist entries");
    expect(body).toContain("30 minutes");
    expect(body).toContain("isEpisode");
  });
});
