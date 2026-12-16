import type { UploadOptions } from "@google-cloud/storage";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AudioVerificationError,
  checkGcsExists,
  runUploadCli,
  uploadToGcs,
  verifyPublicAudio,
  type FetchLike,
  type HeadResponseLike,
  type StorageLike,
  type UploadEpisode,
} from "./upload-gcs";

interface MockStorageRig {
  storage: StorageLike;
  existingKeys: Set<string>;
  bucketCalls: string[];
  existsCalls: Array<{ bucket: string; key: string }>;
  uploadCalls: Array<{
    bucket: string;
    filePath: string;
    options: UploadOptions | undefined;
  }>;
  uploadError?: Error;
}

function createMockStorage(initialExistingKeys: Iterable<string> = []): MockStorageRig {
  const existingKeys = new Set(initialExistingKeys);
  const bucketCalls: string[] = [];
  const existsCalls: Array<{ bucket: string; key: string }> = [];
  const uploadCalls: Array<{
    bucket: string;
    filePath: string;
    options: UploadOptions | undefined;
  }> = [];

  const rig: MockStorageRig = {
    existingKeys,
    bucketCalls,
    existsCalls,
    uploadCalls,
    storage: {
      bucket(bucketName: string) {
        bucketCalls.push(bucketName);
        return {
          file(key: string) {
            return {
              async exists(): Promise<[boolean]> {
                existsCalls.push({ bucket: bucketName, key });
                return [existingKeys.has(key)];
              },
            };
          },
          async upload(filePath: string, options?: UploadOptions): Promise<unknown> {
            uploadCalls.push({ bucket: bucketName, filePath, options });
            if (rig.uploadError) {
              throw rig.uploadError;
            }
            const dest =
              typeof options?.destination === "string" ? options.destination : filePath;
            if (options?.preconditionOpts?.ifGenerationMatch === 0 && existingKeys.has(dest)) {
              throw new Error(`412 Precondition Failed: ${dest} already exists`);
            }
            existingKeys.add(dest);
            return [{}];
          },
        };
      },
    },
  };

  return rig;
}

function mockHeadResponse(
  status: number,
  headers: Record<string, string | undefined> = {}
): HeadResponseLike {
  const normalized = new Map<string, string>();
  for (const [k, v] of Object.entries(headers)) {
    if (v !== undefined) {
      normalized.set(k.toLowerCase(), v);
    }
  }
  return {
    status,
    headers: {
      get(name: string): string | null {
        return normalized.get(name.toLowerCase()) ?? null;
      },
    },
  };
}

function episode(overrides: Partial<UploadEpisode> = {}): UploadEpisode {
  const videoId = overrides.videoId ?? "Tkh8-LleLws";
  return {
    videoId,
    title: `Episode ${videoId}`,
    publishedAt: "2026-08-01T00:00:00Z",
    audioUrl: `https://storage.googleapis.com/ngobrolinweb-podcast/audio/${videoId}.mp3`,
    audioDuration: 5100,
    audioFileSize: 81_600_000,
    ...overrides,
  };
}

describe("checkGcsExists", () => {
  it("queries the target bucket and object key via Storage.bucket().file().exists()", async () => {
    const rig = createMockStorage(["audio/existing.mp3"]);

    await expect(
      checkGcsExists(rig.storage, "ngobrolinweb-podcast", "audio/existing.mp3")
    ).resolves.toBe(true);
    await expect(
      checkGcsExists(rig.storage, "ngobrolinweb-podcast", "audio/missing.mp3")
    ).resolves.toBe(false);

    expect(rig.existsCalls).toEqual([
      { bucket: "ngobrolinweb-podcast", key: "audio/existing.mp3" },
      { bucket: "ngobrolinweb-podcast", key: "audio/missing.mp3" },
    ]);
  });
});

describe("uploadToGcs", () => {
  it("refuses to overwrite an existing GCS object when force is false and never calls upload", async () => {
    const rig = createMockStorage(["audio/Tkh8-LleLws.mp3"]);

    await expect(
      uploadToGcs({
        storage: rig.storage,
        videoId: "Tkh8-LleLws",
        filePath: "/tmp/Tkh8-LleLws.mp3",
        force: false,
        getFileSize: () => 81_600_000,
        getAudioDuration: () => 5100,
        log: () => {},
      })
    ).rejects.toThrow(
      "gs://ngobrolinweb-podcast/audio/Tkh8-LleLws.mp3 already exists. Pass --force to overwrite."
    );

    expect(rig.existsCalls).toEqual([
      { bucket: "ngobrolinweb-podcast", key: "audio/Tkh8-LleLws.mp3" },
    ]);
    expect(rig.uploadCalls).toHaveLength(0);
  });

  it("sets preconditionOpts.ifGenerationMatch = 0 when force is false on a new object", async () => {
    const rig = createMockStorage();

    const result = await uploadToGcs({
      storage: rig.storage,
      videoId: "Tkh8-LleLws",
      filePath: "/tmp/Tkh8-LleLws.mp3",
      force: false,
      bucket: "custom-bucket",
      baseUrl: "https://storage.googleapis.com/custom-bucket///",
      getFileSize: () => 81_600_000,
      getAudioDuration: () => 5100,
      log: () => {},
    });

    expect(result).toEqual({
      url: "https://storage.googleapis.com/custom-bucket/audio/Tkh8-LleLws.mp3",
      duration: 5100,
      fileSize: 81_600_000,
    });
    expect(rig.uploadCalls).toHaveLength(1);
    expect(rig.uploadCalls[0]).toEqual({
      bucket: "custom-bucket",
      filePath: "/tmp/Tkh8-LleLws.mp3",
      options: {
        destination: "audio/Tkh8-LleLws.mp3",
        preconditionOpts: { ifGenerationMatch: 0 },
        metadata: {
          contentType: "audio/mpeg",
          cacheControl: "public, max-age=31536000",
        },
      },
    });
  });

  it("propagates a server-side 412 precondition failure if the object is created concurrently when force is false", async () => {
    const rig = createMockStorage();
    rig.uploadError = new Error("Precondition Failed (ifGenerationMatch: 0)");

    await expect(
      uploadToGcs({
        storage: rig.storage,
        videoId: "raceVid",
        filePath: "/tmp/raceVid.mp3",
        force: false,
        getFileSize: () => 1_600_000,
        getAudioDuration: () => 100,
        log: () => {},
      })
    ).rejects.toThrow("Precondition Failed (ifGenerationMatch: 0)");

    expect(rig.uploadCalls[0]?.options?.preconditionOpts).toEqual({
      ifGenerationMatch: 0,
    });
  });

  it("overwrites an existing object and omits preconditionOpts when force is true", async () => {
    const rig = createMockStorage(["audio/Tkh8-LleLws.mp3"]);

    const result = await uploadToGcs({
      storage: rig.storage,
      videoId: "Tkh8-LleLws",
      filePath: "/tmp/Tkh8-LleLws.mp3",
      force: true,
      getFileSize: () => 82_000_000,
      getAudioDuration: () => 5125,
      log: () => {},
    });

    expect(result).toEqual({
      url: "https://storage.googleapis.com/ngobrolinweb-podcast/audio/Tkh8-LleLws.mp3",
      duration: 5125,
      fileSize: 82_000_000,
    });
    expect(rig.existsCalls).toHaveLength(0);
    expect(rig.uploadCalls).toHaveLength(1);
    const uploadOptions = rig.uploadCalls[0]!.options!;
    expect(uploadOptions).toEqual({
      destination: "audio/Tkh8-LleLws.mp3",
      metadata: {
        contentType: "audio/mpeg",
        cacheControl: "public, max-age=31536000",
      },
    });
    expect("preconditionOpts" in uploadOptions).toBe(false);
  });

  it("aborts before checking or uploading to GCS when audio duration cannot be read", async () => {
    const rig = createMockStorage();

    await expect(
      uploadToGcs({
        storage: rig.storage,
        videoId: "badAudio",
        filePath: "/tmp/badAudio.mp3",
        force: true,
        getFileSize: () => 1024,
        getAudioDuration: () => 0,
        log: () => {},
      })
    ).rejects.toThrow("ffprobe could not read audio duration from /tmp/badAudio.mp3");

    expect(rig.existsCalls).toHaveLength(0);
    expect(rig.uploadCalls).toHaveLength(0);
  });
});

describe("verifyPublicAudio", () => {
  it("HEAD-checks every published audioUrl across batches and skips episodes without audioUrl", async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const fetchMock: FetchLike = vi.fn(async (url, init) => {
      calls.push({ url, init });
      return mockHeadResponse(200, {
        "content-length": "81600000",
        "accept-ranges": "bytes",
      });
    });

    const episodes: UploadEpisode[] = [
      episode({ videoId: "ep1" }),
      episode({ videoId: "epNoAudio", audioUrl: undefined, audioFileSize: undefined }),
      episode({ videoId: "ep2" }),
      episode({ videoId: "ep3" }),
    ];

    const result = await verifyPublicAudio(episodes, {
      fetch: fetchMock,
      concurrency: 2,
      log: () => {},
    });

    expect(result).toEqual({ checked: 3 });
    expect(calls).toHaveLength(3);
    expect(calls.every((c) => c.init?.method === "HEAD")).toBe(true);
    expect(calls.map((c) => c.url)).toEqual([
      "https://storage.googleapis.com/ngobrolinweb-podcast/audio/ep1.mp3",
      "https://storage.googleapis.com/ngobrolinweb-podcast/audio/ep2.mp3",
      "https://storage.googleapis.com/ngobrolinweb-podcast/audio/ep3.mp3",
    ]);
  });

  it("accepts case-insensitive Accept-Ranges: Bytes token", async () => {
    const fetchMock: FetchLike = async () =>
      mockHeadResponse(200, {
        "Content-Length": "81600000",
        "Accept-Ranges": "Bytes",
      });

    await expect(
      verifyPublicAudio([episode({ videoId: "ep1" })], {
        fetch: fetchMock,
        log: () => {},
      })
    ).resolves.toEqual({ checked: 1 });
  });

  it.each([404, 403, 500, 206, 302])(
    "rejects non-200 HTTP status (%i)",
    async (status) => {
      const ep = episode({ videoId: "badHttp" });
      const fetchMock: FetchLike = async () =>
        mockHeadResponse(status, {
          "content-length": String(ep.audioFileSize),
          "accept-ranges": "bytes",
        });

      await expect(
        verifyPublicAudio([ep], { fetch: fetchMock, log: () => {} })
      ).rejects.toThrow(`badHttp: HTTP ${status} (${ep.audioUrl})`);
    }
  );

  it.each([
    ["truncated Content-Length", "81599999", "expected 81600000, got 81599999"],
    ["oversized Content-Length", "90000000", "expected 81600000, got 90000000"],
    ["missing Content-Length header", undefined, "expected 81600000, got missing Content-Length"],
    ["non-numeric Content-Length header", "invalid", "expected 81600000, got invalid"],
  ])("rejects failed size check: %s", async (_label, contentLength, expectedDetail) => {
    const ep = episode({ videoId: "badSize", audioFileSize: 81_600_000 });
    const fetchMock: FetchLike = async () =>
      mockHeadResponse(200, {
        "content-length": contentLength,
        "accept-ranges": "bytes",
      });

    await expect(
      verifyPublicAudio([ep], { fetch: fetchMock, log: () => {} })
    ).rejects.toThrow(`badSize: size mismatch (${expectedDetail})`);
  });

  it("rejects zero or missing Content-Length even when audioFileSize is absent", async () => {
    const ep = episode({ videoId: "noRecordedSize", audioFileSize: undefined });
    const fetchMock: FetchLike = async () =>
      mockHeadResponse(200, {
        "content-length": "0",
        "accept-ranges": "bytes",
      });

    await expect(
      verifyPublicAudio([ep], { fetch: fetchMock, log: () => {} })
    ).rejects.toThrow("noRecordedSize: invalid Content-Length (0)");
  });

  it.each([
    ["missing Accept-Ranges header", undefined, "missing Accept-Ranges: bytes (missing)"],
    ["Accept-Ranges: none", "none", "missing Accept-Ranges: bytes (none)"],
    ["unsupported range unit", "items", "missing Accept-Ranges: bytes (items)"],
    ["substring lookalike unit", "kilobytes", "missing Accept-Ranges: bytes (kilobytes)"],
  ])("rejects failed range check: %s", async (_label, acceptRanges, expectedDetail) => {
    const ep = episode({ videoId: "badRange", audioFileSize: 81_600_000 });
    const fetchMock: FetchLike = async () =>
      mockHeadResponse(200, {
        "content-length": "81600000",
        "accept-ranges": acceptRanges,
      });

    await expect(
      verifyPublicAudio([ep], { fetch: fetchMock, log: () => {} })
    ).rejects.toThrow(`badRange: ${expectedDetail}`);
  });

  it("collects HTTP, size, range, and network failures across multiple episodes", async () => {
    const episodes: UploadEpisode[] = [
      episode({ videoId: "okEp", audioFileSize: 1000 }),
      episode({ videoId: "httpEp", audioFileSize: 1000 }),
      episode({ videoId: "sizeEp", audioFileSize: 1000 }),
      episode({ videoId: "rangeEp", audioFileSize: 1000 }),
      episode({ videoId: "netEp", audioFileSize: 1000 }),
    ];

    const fetchMock: FetchLike = async (url) => {
      if (url.endsWith("/okEp.mp3")) {
        return mockHeadResponse(200, {
          "content-length": "1000",
          "accept-ranges": "bytes",
        });
      }
      if (url.endsWith("/httpEp.mp3")) {
        return mockHeadResponse(404);
      }
      if (url.endsWith("/sizeEp.mp3")) {
        return mockHeadResponse(200, {
          "content-length": "500",
          "accept-ranges": "bytes",
        });
      }
      if (url.endsWith("/rangeEp.mp3")) {
        return mockHeadResponse(200, {
          "content-length": "1000",
          "accept-ranges": "none",
        });
      }
      throw new Error("socket hang up");
    };

    let caught: unknown;
    try {
      await verifyPublicAudio(episodes, { fetch: fetchMock, log: () => {} });
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(AudioVerificationError);
    const verificationError = caught as AudioVerificationError;
    expect(verificationError.checked).toBe(5);
    expect(verificationError.failures).toHaveLength(4);
    expect(verificationError.message).toContain("Verification failed (4/5):");
    expect(verificationError.failures).toEqual(
      expect.arrayContaining([
        expect.stringContaining("httpEp: HTTP 404"),
        "sizeEp: size mismatch (expected 1000, got 500)",
        "rangeEp: missing Accept-Ranges: bytes (none)",
        "netEp: socket hang up",
      ])
    );
  });
});

describe("runUploadCli", () => {
  const tempDirs: string[] = [];

  function setupFixture(episodes: UploadEpisode[], localAudioIds: string[]) {
    const dir = mkdtempSync(path.join(tmpdir(), "upload-gcs-test-"));
    tempDirs.push(dir);
    const audioDir = path.join(dir, ".audio");
    const episodesFile = path.join(dir, "episodes.json");
    mkdirSync(audioDir, { recursive: true });
    for (const id of localAudioIds) {
      writeFileSync(path.join(audioDir, `${id}.mp3`), "fake-mp3-bytes");
    }
    const initialJson = JSON.stringify(episodes, null, 2) + "\n";
    writeFileSync(episodesFile, initialJson);
    return { dir, audioDir, episodesFile, initialJson };
  }

  afterEach(() => {
    while (tempDirs.length > 0) {
      rmSync(tempDirs.pop()!, { recursive: true, force: true });
    }
  });

  it("fails with exit code 1 and leaves episodes.json untouched when uploading an existing object without --force", async () => {
    const existing = episode({ videoId: "vid1" });
    const { audioDir, episodesFile, initialJson } = setupFixture([existing], ["vid1"]);
    const rig = createMockStorage(["audio/vid1.mp3"]);
    const errors: string[] = [];

    const exitCode = await runUploadCli(["vid1"], {
      audioDir,
      episodesFile,
      createStorage: () => rig.storage,
      getFileSize: () => 99_000_000,
      getAudioDuration: () => 6000,
      log: () => {},
      error: (line) => errors.push(line),
    });

    expect(exitCode).toBe(1);
    expect(rig.uploadCalls).toHaveLength(0);
    expect(errors.join("\n")).toContain("already exists. Pass --force to overwrite.");
    expect(readFileSync(episodesFile, "utf-8")).toBe(initialJson);
  });

  it("uploads a new object with ifGenerationMatch: 0 and updates episodes.json when --force is omitted", async () => {
    const pending = episode({
      videoId: "newVid",
      audioUrl: undefined,
      audioDuration: undefined,
      audioFileSize: undefined,
    });
    const { audioDir, episodesFile } = setupFixture([pending], ["newVid"]);
    const rig = createMockStorage();

    const exitCode = await runUploadCli(["newVid"], {
      audioDir,
      episodesFile,
      createStorage: () => rig.storage,
      getFileSize: () => 64_000_000,
      getAudioDuration: () => 4000,
      log: () => {},
      error: () => {},
    });

    expect(exitCode).toBe(0);
    expect(rig.uploadCalls).toHaveLength(1);
    expect(rig.uploadCalls[0]?.options?.preconditionOpts).toEqual({
      ifGenerationMatch: 0,
    });

    const saved = JSON.parse(readFileSync(episodesFile, "utf-8")) as UploadEpisode[];
    expect(saved[0]).toMatchObject({
      videoId: "newVid",
      audioUrl: "https://storage.googleapis.com/ngobrolinweb-podcast/audio/newVid.mp3",
      audioDuration: 4000,
      audioFileSize: 64_000_000,
    });
  });

  it("overwrites an existing object without preconditionOpts and updates episodes.json when --force is passed", async () => {
    const existing = episode({
      videoId: "vid1",
      audioDuration: 5100,
      audioFileSize: 81_600_000,
    });
    const { audioDir, episodesFile } = setupFixture([existing], ["vid1"]);
    const rig = createMockStorage(["audio/vid1.mp3"]);

    const exitCode = await runUploadCli(["--force", "vid1"], {
      audioDir,
      episodesFile,
      createStorage: () => rig.storage,
      getFileSize: () => 83_200_000,
      getAudioDuration: () => 5200,
      log: () => {},
      error: () => {},
    });

    expect(exitCode).toBe(0);
    expect(rig.uploadCalls).toHaveLength(1);
    expect("preconditionOpts" in rig.uploadCalls[0]!.options!).toBe(false);

    const saved = JSON.parse(readFileSync(episodesFile, "utf-8")) as UploadEpisode[];
    expect(saved[0]).toMatchObject({
      videoId: "vid1",
      audioDuration: 5200,
      audioFileSize: 83_200_000,
    });
  });

  it("returns exit code 0 on --verify when all published audio URLs pass HEAD checks", async () => {
    const { audioDir, episodesFile } = setupFixture(
      [episode({ videoId: "vid1", audioFileSize: 16_000_000 })],
      []
    );
    const logs: string[] = [];

    const exitCode = await runUploadCli(["--verify"], {
      audioDir,
      episodesFile,
      createStorage: () => {
        throw new Error("Storage should not be instantiated for --verify");
      },
      fetch: async () =>
        mockHeadResponse(200, {
          "content-length": "16000000",
          "accept-ranges": "bytes",
        }),
      log: (line) => logs.push(line),
      error: () => {},
    });

    expect(exitCode).toBe(0);
    expect(logs.join("\n")).toContain("✓ Verified all 1 audio URLs");
  });

  it("returns exit code 1 on --verify and logs failures when HEAD checks fail", async () => {
    const { audioDir, episodesFile } = setupFixture(
      [
        episode({ videoId: "vid404", audioFileSize: 16_000_000 }),
        episode({ videoId: "vidSize", audioFileSize: 16_000_000 }),
        episode({ videoId: "vidRange", audioFileSize: 16_000_000 }),
      ],
      []
    );
    const errors: string[] = [];

    const exitCode = await runUploadCli(["--verify"], {
      audioDir,
      episodesFile,
      createStorage: () => {
        throw new Error("Storage should not be instantiated for --verify");
      },
      fetch: async (url) => {
        if (url.endsWith("/vid404.mp3")) return mockHeadResponse(404);
        if (url.endsWith("/vidSize.mp3")) {
          return mockHeadResponse(200, {
            "content-length": "123",
            "accept-ranges": "bytes",
          });
        }
        return mockHeadResponse(200, {
          "content-length": "16000000",
          "accept-ranges": "none",
        });
      },
      log: () => {},
      error: (line) => errors.push(line),
    });

    expect(exitCode).toBe(1);
    const stderr = errors.join("\n");
    expect(stderr).toContain("Verification failed (3/3):");
    expect(stderr).toContain("vid404: HTTP 404");
    expect(stderr).toContain("vidSize: size mismatch (expected 16000000, got 123)");
    expect(stderr).toContain("vidRange: missing Accept-Ranges: bytes (none)");
  });
});
