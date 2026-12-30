/**
 * @fileoverview One-shot mirror init behavior for manifest misses, errors, and aborts.
 * @module tests/scripts/mirror-init.test
 */

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FaostatMirror } from '@/services/faostat-mirror/faostat-mirror.js';
import { runInit } from '../../scripts/faostat-mirror-init.js';
import { fixtureDataset } from '../fixtures/synthetic-domain.js';

let mirrorPath: string;

const syncedResult = {
  mode: 'init' as const,
  pagesFetched: 2,
  recordsApplied: 12,
  tombstonesApplied: 0,
  total: 12,
};

beforeEach(() => {
  mirrorPath = mkdtempSync(join(tmpdir(), 'faostat-init-'));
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
  const status = runInit(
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
  const sync = vi.spyOn(FaostatMirror.prototype, 'runDomainSync').mockResolvedValue(syncedResult);

  expect(await run().status).toBe(0);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch).toHaveBeenCalledWith('https://example.test/datasets_E.json', expect.anything());
  expect(sync.mock.calls.map(([code, mode]) => [code, mode])).toEqual([
    ['QCL', 'init'],
    ['TCL', 'init'],
    ['FS', 'init'],
  ]);
  expect(console.log).toHaveBeenCalledWith(
    expect.stringMatching(/^\nInit complete in \d+\.\dm across 3 domain\(s\)\.$/),
  );
  expect(console.error).not.toHaveBeenCalled();
});

it('stops before syncing any domain when the manifest is unavailable', async () => {
  vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 403 }));
  const sync = vi.spyOn(FaostatMirror.prototype, 'runDomainSync');

  expect(await run().status).toBe(1);
  expect(sync).not.toHaveBeenCalled();
  expect(console.error).toHaveBeenCalledWith('\nInit failed:', expect.stringContaining('403'));
  expect(console.error).toHaveBeenCalledWith(expect.stringContaining('FAOSTAT_BULK_BASE_URL'));
});

it('continues initializing valid domains, reports missing manifest domains, and exits 1', async () => {
  const sync = vi.spyOn(FaostatMirror.prototype, 'runDomainSync').mockResolvedValue(syncedResult);
  const { status, log } = run(new AbortController().signal, 'QCL,XYZ,FS');

  expect(await status).toBe(1);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(sync.mock.calls.map(([code]) => code)).toEqual(['QCL', 'FS']);
  expect(log.warning).toHaveBeenCalledWith('Domain XYZ not found in manifest — skipping');
  expect(console.error).toHaveBeenCalledWith(
    expect.stringMatching(
      /^\nInitialized 2 domain\(s\) in \d+\.\dm\. Not found in manifest: XYZ\.$/,
    ),
  );
  expect(console.log).not.toHaveBeenCalledWith(expect.stringContaining('Init complete'));
});

it('reports 0 initialized domains and exits 1 when all selected domains are absent from the manifest', async () => {
  const sync = vi.spyOn(FaostatMirror.prototype, 'runDomainSync').mockResolvedValue(syncedResult);
  const { status, log } = run(new AbortController().signal, 'XYZ,ABC');

  expect(await status).toBe(1);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(sync).not.toHaveBeenCalled();
  expect(log.warning).toHaveBeenCalledWith('Domain XYZ not found in manifest — skipping');
  expect(log.warning).toHaveBeenCalledWith('Domain ABC not found in manifest — skipping');
  expect(console.error).toHaveBeenCalledWith(
    expect.stringMatching(
      /^\nInitialized 0 domain\(s\) in \d+\.\dm\. Not found in manifest: XYZ, ABC\.$/,
    ),
  );
  expect(console.log).not.toHaveBeenCalledWith(expect.stringContaining('Init complete'));
});

it('stops and exits 1 when a domain sync fails', async () => {
  const sync = vi
    .spyOn(FaostatMirror.prototype, 'runDomainSync')
    .mockRejectedValueOnce(new Error('disk full'))
    .mockResolvedValue(syncedResult);

  expect(await run().status).toBe(1);
  expect(sync.mock.calls.map(([code]) => code)).toEqual(['QCL']);
  expect(console.error).toHaveBeenCalledWith('\nInit failed:', 'disk full');
});

it.each(['SIGINT', 'SIGTERM'])(
  'stops on %s during a sync and prints the abort reason',
  async (signal) => {
    const shutdown = new AbortController();
    const sync = vi
      .spyOn(FaostatMirror.prototype, 'runDomainSync')
      .mockImplementationOnce(async () => {
        shutdown.abort(new Error(`Aborted by ${signal}`));
        throw new Error('closed socket');
      });

    expect(await run(shutdown.signal, 'XYZ,QCL,FS').status).toBe(1);
    expect(sync.mock.calls.map(([code]) => code)).toEqual(['QCL']);
    expect(console.error).toHaveBeenCalledWith('\nInit failed:', `Aborted by ${signal}`);
    expect(console.error).not.toHaveBeenCalledWith(
      expect.stringContaining('Not found in manifest:'),
    );
  },
);

it('throttles progress logs to 10-second intervals during domain sync', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-30T00:00:00.000Z'));
  vi.spyOn(FaostatMirror.prototype, 'runDomainSync').mockImplementationOnce(
    async (_code, _mode, opts) => {
      opts.onProgress?.({ pages: 1, records: 5000, tombstones: 0 });
      vi.advanceTimersByTime(5_000);
      opts.onProgress?.({ pages: 2, records: 10000, tombstones: 0 });
      vi.advanceTimersByTime(6_000);
      opts.onProgress?.({ pages: 3, records: 15000, tombstones: 0 });
      return syncedResult;
    },
  );

  expect(await run(new AbortController().signal, 'QCL').status).toBe(0);
  expect(console.log).toHaveBeenCalledWith('  [QCL] pages=3 records=15000 elapsed=0.2m');
  expect(console.log).not.toHaveBeenCalledWith(expect.stringContaining('pages=1'));
  expect(console.log).not.toHaveBeenCalledWith(expect.stringContaining('pages=2'));
});
