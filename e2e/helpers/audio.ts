import type { Page } from '@playwright/test';

const AUDIO_HOST = 'https://storage.googleapis.com/ngobrolinweb-podcast/**';

function silentWav(seconds: number): Buffer {
  const rate = 8000;
  const pcm = 1;
  const mono = 1;
  const dataLength = rate * seconds;
  const buf = Buffer.alloc(44 + dataLength, 128);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataLength, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(pcm, 20);
  buf.writeUInt16LE(mono, 22);
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate, 28);
  buf.writeUInt16LE(1, 32);
  buf.writeUInt16LE(8, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataLength, 40);
  return buf;
}

export async function stubAudio(page: Page, mode: 'ok' | 'fail' = 'ok', seconds = 120): Promise<string[]> {
  const wav = silentWav(seconds);
  const requested: string[] = [];
  await page.route(AUDIO_HOST, (route) => {
    requested.push(route.request().url());
    if (mode === 'fail') return route.abort('failed');

    const range = /bytes=(\d+)-(\d*)/.exec(route.request().headers()['range'] ?? '');
    if (!range) {
      return route.fulfill({
        status: 200,
        headers: { 'Accept-Ranges': 'bytes', 'Content-Type': 'audio/wav' },
        body: wav,
      });
    }
    const start = Number(range[1]);
    const end = range[2] ? Math.min(Number(range[2]), wav.length - 1) : wav.length - 1;
    return route.fulfill({
      status: 206,
      headers: {
        'Accept-Ranges': 'bytes',
        'Content-Type': 'audio/wav',
        'Content-Range': `bytes ${start}-${end}/${wav.length}`,
      },
      body: wav.subarray(start, end + 1),
    });
  });
  return requested;
}
