/**
 * @fileoverview One-shot refresh behavior under sync contention and permanent failures.
 * @module tests/scripts/mirror-refresh.test
 */

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { conflict, databaseError } from '@cyanheads/mcp-ts-core/errors';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FaostatMirror } from '@/services/faostat-mirror/faostat-mirror.js';
import { runRefresh } from '../../scripts/faostat-mirror-refresh.js';
import { fixtureDataset } from '../fixtures/synthetic-domain.js';

let mirrorPath: string;

beforeEach(() => {
  mirrorPath = mkdtempSync(join(tmpdir(), 'faostat-refresh-'));
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      Response.json({
        Datasets: { Dataset: ['QCL', 'TCL', 'FS'].map((code) => fixtureDataset(code)) },
      }),
    ),
  );
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  rmSync(mirrorPath, { recursive: true, force: true });
});

function run(signal: AbortSignal = new AbortController().signal, domains = 'QCL,TCL,FS') {
  const log = {
    debug: vi.fn(),
    info: vi.fn(),
    notice: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
  };
  const status = runRefresh(
    {
      bulkBaseUrl: 'https://example.test',
      domains,
      mirrorPath,
      dataframeDropEnabled: false,
      clampLimits: true,
    },
    { signal, log },
  );
  return { status, log };
}

it('prints the completion summary, fetches the manifest once, and exits 0 when all domains succeed', async () => {
  const sync = vi.spyOn(FaostatMirror.prototype, 'runDomainSync').mockResolvedValue(emptySync);

  expect(await run().status).toBe(0);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch).toHaveBeenCalledWith('https://example.test/datasets_E.json', expect.anything());
  expect(sync.mock.calls.map(([code]) => code)).toEqual(['QCL', 'TCL', 'FS']);
  expect(console.log).toHaveBeenCalledWith(
    expect.stringMatching(/^\nRefresh complete in \d+\.\dm across 3 domain\(s\)\.$/),
  );
  expect(console.error).not.toHaveBeenCalled();
});

it('stops before syncing any domain when the manifest is unavailable', async () => {
  vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 403 }));
  const sync = vi.spyOn(FaostatMirror.prototype, 'runDomainSync');

  expect(await run().status).toBe(1);
  expect(sync).not.toHaveBeenCalled();
  expect(console.error).toHaveBeenCalledWith('\nRefresh failed:', expect.stringContaining('403'));
  expect(console.error).toHaveBeenCalledWith(expect.stringContaining('FAOSTAT_BULK_BASE_URL'));
});

it.each([
  new Error('disk full'),
  conflict('the sync lost its lease', { reason: 'sync_lease_lost' }),
])('reports a failed domain and still refreshes later domains: %s', async (error) => {
  const sync = vi
    .spyOn(FaostatMirror.prototype, 'runDomainSync')
    .mockRejectedValueOnce(error)
    .mockResolvedValue(emptySync);

  expect(await run().status).toBe(1);
  expect(sync.mock.calls.map(([code]) => code)).toEqual(['QCL', 'TCL', 'FS']);
  expect(console.error).toHaveBeenCalledWith('\nRefresh of QCL failed:', error.message);
  expect(console.error).toHaveBeenCalledWith(expect.stringMatching(/Refreshed 2 .*Failed: QCL\.$/));
});

const locked = () => conflict('The lease is held', { reason: 'sync_locked' });
const emptySync = {
  mode: 'refresh' as const,
  pagesFetched: 0,
  recordsApplied: 0,
  tombstonesApplied: 0,
  total: 0,
};

it('retries a refused claim repeatedly before refreshing later domains', async () => {
  vi.useFakeTimers();
  const sync = vi
    .spyOn(FaostatMirror.prototype, 'runDomainSync')
    .mockRejectedValueOnce(locked())
    .mockRejectedValueOnce(conflict('The store is busy', { reason: 'sync_store_busy' }))
    .mockResolvedValue(emptySync);
  const { status, log } = run();

  await vi.runAllTimersAsync();
  expect(await status).toBe(0);
  expect(sync.mock.calls.map(([code]) => code)).toEqual(['QCL', 'QCL', 'QCL', 'TCL', 'FS']);
  expect(log.warning).toHaveBeenCalledTimes(2);
  expect(log.warning.mock.calls.every(([message]) => message.includes('QCL'))).toBe(true);
});

it('continues after exhausting the contention budget and names every skipped domain', async () => {
  vi.useFakeTimers();
  const sync = vi
    .spyOn(FaostatMirror.prototype, 'runDomainSync')
    .mockImplementation(async (code) => {
      if (code !== 'FS') throw locked();
      return emptySync;
    });
  const { status } = run();

  await vi.runAllTimersAsync();
  expect(await status).toBe(1);
  expect(sync.mock.calls.filter(([code]) => code === 'QCL').length).toBeGreaterThan(2);
  expect(sync.mock.calls.filter(([code]) => code === 'TCL').length).toBeGreaterThan(2);
  expect(sync.mock.calls.at(-1)?.[0]).toBe('FS');
  expect(console.error).toHaveBeenCalledWith(expect.stringMatching(/skipped.*QCL, TCL/i));
});

it('distinguishes multiple failed downloads from a contended store', async () => {
  vi.useFakeTimers();
  vi.spyOn(FaostatMirror.prototype, 'runDomainSync').mockImplementation(async (code) => {
    if (code === 'TCL') throw locked();
    throw new Error(`Cannot download ${code}`);
  });
  const { status } = run();
  await vi.runAllTimersAsync();
  expect(await status).toBe(1);
  expect(console.error).toHaveBeenCalledWith('\nRefresh of QCL failed:', 'Cannot download QCL');
  expect(console.error).toHaveBeenCalledWith('\nRefresh of FS failed:', 'Cannot download FS');
  expect(console.error).toHaveBeenCalledWith(
    expect.stringMatching(/Refreshed 0 .*Failed: QCL, FS\. Skipped due to sync contention: TCL\.$/),
  );
});

it.each(['SIGINT', 'SIGTERM'])('stops on %s after an earlier domain failed', async (signal) => {
  const shutdown = new AbortController();
  const sync = vi
    .spyOn(FaostatMirror.prototype, 'runDomainSync')
    .mockRejectedValueOnce(new Error('download failed'))
    .mockImplementationOnce(async () => {
      shutdown.abort(new Error(`Aborted by ${signal}`));
      throw new Error('closed socket');
    });
  expect(await run(shutdown.signal).status).toBe(1);
  expect(sync.mock.calls.map(([code]) => code)).toEqual(['QCL', 'TCL']);
  expect(console.error).toHaveBeenCalledWith('\nRefresh failed:', `Aborted by ${signal}`);
  expect(console.error).not.toHaveBeenCalledWith('\nRefresh of TCL failed:', expect.anything());
});

it('cancels during backoff without retrying or skipping the contended domain', async () => {
  vi.useFakeTimers();
  const sync = vi.spyOn(FaostatMirror.prototype, 'runDomainSync').mockRejectedValue(locked());
  const shutdown = new AbortController();
  const { status, log } = run(shutdown.signal);

  await vi.advanceTimersByTimeAsync(1);
  expect(log.warning).toHaveBeenCalledOnce();
  shutdown.abort(new Error('operator interrupted refresh'));
  await vi.runAllTimersAsync();
  expect(await status).toBe(1);
  expect(sync.mock.calls.map(([code]) => code)).toEqual(['QCL']);
  expect(console.error).toHaveBeenCalledWith('\nRefresh failed:', 'operator interrupted refresh');
});

it('continues refreshing valid domains, reports missing manifest domains distinctly, and exits 1 (#85)', async () => {
  const sync = vi.spyOn(FaostatMirror.prototype, 'runDomainSync').mockResolvedValue(emptySync);
  const { status, log } = run(new AbortController().signal, 'QCL,XYZ,FS');

  expect(await status).toBe(1);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(sync.mock.calls.map(([code]) => code)).toEqual(['QCL', 'FS']);
  expect(log.warning).toHaveBeenCalledWith('Domain XYZ not found in manifest — skipping');
  expect(console.error).toHaveBeenCalledWith(
    expect.stringMatching(/^\nRefreshed 2 domain\(s\) in \d+\.\dm\. Not found in manifest: XYZ\.$/),
  );
  expect(console.log).not.toHaveBeenCalledWith(expect.stringContaining('Refresh complete'));
});

it('reports 0 refreshed domains and exits 1 when all selected domains are absent from the manifest (#85)', async () => {
  const sync = vi.spyOn(FaostatMirror.prototype, 'runDomainSync').mockResolvedValue(emptySync);
  const { status, log } = run(new AbortController().signal, 'XYZ,ABC');

  expect(await status).toBe(1);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(sync).not.toHaveBeenCalled();
  expect(log.warning).toHaveBeenCalledWith('Domain XYZ not found in manifest — skipping');
  expect(log.warning).toHaveBeenCalledWith('Domain ABC not found in manifest — skipping');
  expect(console.error).toHaveBeenCalledWith(
    expect.stringMatching(
      /^\nRefreshed 0 domain\(s\) in \d+\.\dm\. Not found in manifest: XYZ, ABC\.$/,
    ),
  );
  expect(console.log).not.toHaveBeenCalledWith(expect.stringContaining('Refresh complete'));
});

it('reports failed, contended, and missing manifest domains distinctly in one summary (#85)', async () => {
  vi.useFakeTimers();
  const sync = vi
    .spyOn(FaostatMirror.prototype, 'runDomainSync')
    .mockImplementation(async (code) => {
      if (code === 'QCL') throw new Error('Cannot download QCL');
      if (code === 'TCL') throw locked();
      return emptySync;
    });
  const { status, log } = run(new AbortController().signal, 'QCL,TCL,FS,XYZ');

  await vi.runAllTimersAsync();
  expect(await status).toBe(1);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(sync.mock.calls.some(([code]) => code === 'FS')).toBe(true);
  expect(sync.mock.calls.some(([code]) => code === 'XYZ')).toBe(false);
  expect(log.warning).toHaveBeenCalledWith('Domain XYZ not found in manifest — skipping');
  expect(console.error).toHaveBeenCalledWith(
    expect.stringMatching(
      /^\nRefreshed 1 domain\(s\) in \d+\.\dm\. Failed: QCL\. Skipped due to sync contention: TCL\. Not found in manifest: XYZ\.$/,
    ),
  );
});

it('stops on SIGINT after a missing manifest domain without printing the partial summary (#85)', async () => {
  const shutdown = new AbortController();
  vi.spyOn(FaostatMirror.prototype, 'runDomainSync').mockImplementationOnce(async () => {
    shutdown.abort(new Error('Aborted by SIGINT'));
    throw new Error('closed socket');
  });

  expect(await run(shutdown.signal, 'XYZ,QCL').status).toBe(1);
  expect(console.error).toHaveBeenCalledWith('\nRefresh failed:', 'Aborted by SIGINT');
  expect(console.error).not.toHaveBeenCalledWith(expect.stringContaining('Not found in manifest:'));
});

it.each(['SQLITE_BUSY', 'SQLITE_BUSY_RECOVERY', 'SQLITE_READONLY'])(
  'only classifies a retryable pre-claim SQLite open error (%s)',
  async (code) => {
    const mirror = new FaostatMirror({ dir: mirrorPath, domains: ['QCL'] });
    const nativeFailure = Object.assign(new Error('database error'), { code });
    const failure = databaseError('Store initialization failed', undefined, {
      cause: nativeFailure,
    });

    try {
      vi.spyOn(mirror.getMirror('QCL')!, 'raw').mockRejectedValue(failure);
      const sync = mirror.runDomainSync('QCL', 'refresh', {
        signal: new AbortController().signal,
        dataset: fixtureDataset('QCL'),
      });
      if (code === 'SQLITE_READONLY') {
        await expect(sync).rejects.toBe(failure);
      } else {
        await expect(sync).rejects.toMatchObject({
          data: { reason: 'sync_store_busy' },
          cause: failure,
        });
      }
    } finally {
      await mirror.close();
    }
  },
);
