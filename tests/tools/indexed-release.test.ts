/**
 * @fileoverview Stored release checkpoints across the three FAOSTAT data tools.
 * @module tests/tools/indexed-release
 */

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runToolContract } from '@cyanheads/mcp-ts-core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { commodityProfileTool } from '@/mcp-server/tools/definitions/commodity-profile.tool.js';
import { listDomainsTool } from '@/mcp-server/tools/definitions/list-domains.tool.js';
import { queryObservationsTool } from '@/mcp-server/tools/definitions/query-observations.tool.js';
import { type FaostatMirror, initFaostatMirror } from '@/services/faostat-mirror/index.js';
import {
  buildDomainZip,
  chunkedResponse,
  fixtureDataset,
  fixtureManifestResponse,
} from '../fixtures/synthetic-domain.js';

const QCL = '1970-01-01T00:00:00';
const TCL = '2025-10-10T12:30:45';

function text(wire: Awaited<ReturnType<typeof runToolContract>>) {
  return wire.content.map((block) => (block.type === 'text' ? block.text : '')).join('\n');
}

describe('stored release checkpoints', () => {
  let dir: string;
  let mirror: FaostatMirror;

  beforeEach(async () => {
    dir = mkdtempSync(join(tmpdir(), 'faostat-release-'));
    mirror = initFaostatMirror({ dir, domains: ['QCL', 'TCL'] });
    // TCL has rows but no trade quantity element for Wheat.
    for (const [code, DateUpdate] of Object.entries({ QCL, TCL })) {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => chunkedResponse(buildDomainZip(code))),
      );
      await mirror.runDomainSync(code, 'init', {
        signal: new AbortController().signal,
        dataset: { ...fixtureDataset(code), DateUpdate },
      });
    }
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json(fixtureManifestResponse())),
    );
  });

  afterEach(async () => {
    await mirror.close();
    vi.unstubAllGlobals();
    rmSync(dir, { recursive: true, force: true });
  });

  it.each(['in_progress', 'error'])('keeps prior reads during %s', async (status) => {
    const handle = await mirror.getMirror('QCL')!.raw();
    handle.prepare('UPDATE mirror_sync_state SET status = ?').run(status);
    expect(await mirror.status('QCL')).toMatchObject({ ready: true, checkpoint: QCL, status });
    const wire = await runToolContract(queryObservationsTool, { domain: 'qcl', item_codes: [] });
    expect(wire.structuredContent).toMatchObject({ observations: [], totalCount: 0 });
    expect(fetch).not.toHaveBeenCalled();
    expect(wire.structuredContent).toHaveProperty('indexed_release', QCL);
    expect(text(wire)).toContain(`Release checkpoint: ${QCL}`);
  });

  it.each([
    ['1970-01-01T00:00:01', true],
    [QCL, false],
    ['1969-12-31T23:59:59', false],
    ['2025-02-29T00:00:00', false],
  ] as const)('compares the checkpoint to manifest %s only', async (DateUpdate, newer) => {
    const catalog = fixtureManifestResponse([{ ...fixtureDataset(), DateUpdate }]);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json(catalog)),
    );
    const wire = await runToolContract(listDomainsTool, { code: 'QCL' });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(wire.structuredContent).toMatchObject({
      domains: [{ indexed_release: QCL, last_update: DateUpdate }],
    });
    expect(text(wire)).toContain(`Release checkpoint: ${QCL}`);
    if (newer) {
      expect(wire.structuredContent).toHaveProperty('domains.0.stale', true);
      expect(text(wire)).toContain('stale');
    } else {
      expect(wire.structuredContent).not.toHaveProperty('domains.0.stale');
      expect(text(wire)).not.toContain('stale');
    }
  });

  it('includes consulted trade even with no matching element or ranking', async () => {
    const wire = await runToolContract(commodityProfileTool, { item_code: 15, year_end: 1900 });
    expect(wire.structuredContent).toMatchObject({
      top_producers: [],
      top_exporters: [],
      top_importers: [],
      indexed_release: { QCL, TCL },
    });
    expect(text(wire)).toContain(`Release checkpoints: QCL ${QCL}, TCL ${TCL}`);
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([null, '2025-12-31', '2025-12-31T00:00:00Z'])(
    'omits unknown checkpoints (%s) independently',
    async (checkpoint) => {
      const handle = await mirror.getMirror('QCL')!.raw();
      handle.prepare('UPDATE mirror_sync_state SET checkpoint = ?').run(checkpoint);
      const list = await runToolContract(listDomainsTool, {});
      expect(list.structuredContent).toMatchObject({ domains: [{ index_ready: true }] });
      expect(list.structuredContent).not.toHaveProperty('domains.0.indexed_release');
      expect(list.structuredContent).not.toHaveProperty('domains.0.stale');
      expect(text(list)).not.toMatch(/checkpoint|stale/i);
      const query = await runToolContract(queryObservationsTool, { domain: 'QCL' });
      expect(query.isError).toBeFalsy();
      expect(query.structuredContent).not.toHaveProperty('indexed_release');
      expect(text(query)).not.toMatch(/checkpoint/i);
      const profile = await runToolContract(commodityProfileTool, { item_code: 15 });
      expect(profile.structuredContent).toHaveProperty('indexed_release', { TCL });
      expect(text(profile)).toContain(`Release checkpoints: TCL ${TCL}`);
      const trade = await mirror.getMirror('TCL')!.raw();
      trade.exec('UPDATE mirror_sync_state SET checkpoint = NULL');
      const neither = await runToolContract(commodityProfileTool, { item_code: 15 });
      expect(neither.isError).toBeFalsy();
      expect(neither.structuredContent).not.toHaveProperty('indexed_release');
      expect(text(neither)).not.toMatch(/checkpoint/i);
    },
  );

  it('withholds a stored checkpoint until both readiness conditions hold', async () => {
    const trade = await mirror.getMirror('TCL')!.raw();
    trade.exec('UPDATE mirror_sync_state SET completed_at = NULL');
    const profile = await runToolContract(commodityProfileTool, { item_code: 15 });
    expect(profile.structuredContent).toHaveProperty('indexed_release', { QCL });
    expect(text(profile)).not.toContain(TCL);
    const handle = await mirror.getMirror('QCL')!.raw();
    handle.exec('DELETE FROM ingest_revision');
    const list = await runToolContract(listDomainsTool, {});
    expect(list.structuredContent).toMatchObject({ domains: [{ index_ready: false }] });
    expect(list.structuredContent).not.toHaveProperty('domains.0.indexed_release');
    expect(list.structuredContent).not.toHaveProperty('domains.0.stale');
    expect(text(list)).not.toMatch(/checkpoint|stale/i);
    for (const wire of [
      await runToolContract(queryObservationsTool, { domain: 'QCL' }),
      await runToolContract(commodityProfileTool, { item_code: 15 }),
    ]) {
      expect(wire.structuredContent).toHaveProperty('error.data.reason', 'index_not_ready');
      expect(text(wire)).toContain('index_not_ready');
    }
  });
});
