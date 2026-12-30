/**
 * @fileoverview Scoped element units and read-time item classification regressions.
 * @module tests/tools/resolve-elements
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createMockContext, getEnrichment, runToolContract } from '@cyanheads/mcp-ts-core/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { withStrictCountInputs } from '@/mcp-server/tools/count-input.js';
import { queryObservationsTool } from '@/mcp-server/tools/definitions/query-observations.tool.js';
import { resolveCodesTool } from '@/mcp-server/tools/definitions/resolve-codes.tool.js';
import { type FaostatMirror, initFaostatMirror } from '@/services/faostat-mirror/faostat-mirror.js';
import {
  buildExplicitDomainZip,
  chunkedResponse,
  fixtureDataset,
} from '../fixtures/synthetic-domain.js';

let dir: string;
let mirror: FaostatMirror;
beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'faostat-elements-'));
  const zip = buildExplicitDomainZip([
    {
      area: 'Afghanistan',
      areaCode: 2,
      item: 'Cattle',
      itemCode: 866,
      element: 'Stocks',
      elementCode: 5111,
      unit: 'An',
      year: 2020,
      value: 1,
    },
    {
      area: 'Afghanistan',
      areaCode: 2,
      item: 'Chickens',
      itemCode: 1057,
      element: 'Stocks',
      elementCode: 5112,
      unit: '1000 An',
      year: 2020,
      value: 2,
    },
    {
      area: 'Afghanistan',
      areaCode: 2,
      item: 'Cereals primary',
      itemCode: 1717,
      element: 'Production',
      elementCode: 5510,
      unit: 't',
      year: 2020,
      value: 3,
    },
  ]);
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => chunkedResponse(zip)),
  );
  mirror = initFaostatMirror({ dir, domains: ['QCL', 'GLE', 'TCL', 'QV'] });
  await mirror.runDomainSync('QCL', 'init', {
    signal: new AbortController().signal,
    dataset: fixtureDataset(),
  });
});
afterEach(async () => {
  await mirror.close();
  vi.unstubAllGlobals();
  rmSync(dir, { recursive: true, force: true });
});

it('characterizes shared areas and ready-domain zero matches and paging', async () => {
  const run = (args: object) =>
    resolveCodesTool.handler(
      resolveCodesTool.input.parse(args),
      createMockContext({ errors: resolveCodesTool.errors }),
    );
  expect((await run({ domain: 'GLE', dimension: 'area', code: 2 })).matches[0]?.name).toBe(
    'Afghanistan',
  );
  expect(await mirror.resolve('QCL', 'element', { code: 999, limit: 1 })).toEqual({
    matches: [],
    total: 0,
  });
  expect((await mirror.resolve('QCL', 'element', { limit: 1, offset: 1 })).matches[0]?.code).toBe(
    5112,
  );
});

it.each([
  { code: 5111 },
  { query: 'Stocks' },
  { query: 'Stocks', preferExact: true },
  { nameContains: 'tock' },
  {},
])('scopes before matching and paging: %j', async (selection) => {
  const result = await mirror.resolve('QCL', 'element', {
    ...selection,
    itemCodes: [866],
    limit: 1,
  });
  expect(result).toEqual({
    matches: [{ code: 5111, code_text: null, name: 'Stocks', kind: null, units: ['An'] }],
    total: 1,
  });
  expect(await mirror.resolve('QCL', 'element', { ...selection, itemCodes: [], limit: 1 })).toEqual(
    { matches: [], total: 0 },
  );
  expect(
    await mirror.resolve('QCL', 'element', { ...selection, itemCodes: [999], limit: 1 }),
  ).toEqual({ matches: [], total: 0 });
});

it.each([
  ['\u0007', '"\\u0007"'],
  ['\u0000', '"\\u0000"'],
])(
  'answers an element query of %j, which leaves no word, with no matches on both surfaces (#67)',
  async (query, quoted) => {
    expect(await mirror.resolve('QCL', 'element', { query, itemCodes: [866], limit: 1 })).toEqual({
      matches: [],
      total: 0,
    });
    for (const [selection, scope] of [
      [{}, ''],
      [{ item_codes: [866] }, ' for item_codes [866]'],
    ] as [{ item_codes?: number[] }, string][]) {
      const wire = await runToolContract(resolveCodesTool, {
        domain: 'QCL',
        dimension: 'element',
        query,
        ...selection,
      });
      expect(wire.isError).toBeFalsy();
      const notice = `No element matched query ${quoted}${scope} in domain QCL.`;
      expect(wire.structuredContent).toMatchObject({
        matches: [],
        totalMatches: 0,
        notice: expect.stringContaining(notice),
      });
      expect(wire.content.map((c) => (c.type === 'text' ? c.text : '')).join('\n')).toContain(
        notice,
      );
    }
  },
);

it('classifies verified QCL items at read time', async () => {
  expect((await mirror.resolve('QCL', 'item', { code: 1717, limit: 1 })).matches[0]?.kind).toBe(
    'aggregate',
  );
});

it('returns available item elements on both surfaces without claiming requested coverage', async () => {
  const output = await runToolContract(queryObservationsTool, {
    domain: 'QCL',
    item_codes: [866],
    element_codes: [5112],
    area_codes: [999],
    year_start: 1900,
  });
  expect(output.structuredContent).toMatchObject({
    available_elements: [{ code: 5111, name: 'Stocks', units: ['An'] }],
  });
  const text = JSON.stringify(output.content);
  expect(text).toContain('5111');
  expect(text).toContain('Stocks');
  expect(text).toContain('An');
  expect(text).toContain('area/year');
});

it('does not suggest source resolution for an empty source selection', async () => {
  const ctx = createMockContext({ errors: queryObservationsTool.errors });
  await queryObservationsTool.handler(
    queryObservationsTool.input.parse({ domain: 'QCL', source_codes: [] }),
    ctx,
  );
  expect(getEnrichment(ctx).notice).not.toContain('faostat_resolve_codes');
});

it.each(['item', 'element'] as const)(
  'returns retryable readiness and recovery on both surfaces for unsynced %s',
  async (dimension) => {
    const output = await runToolContract(resolveCodesTool, {
      domain: 'GLE',
      dimension,
      query: 'cattle',
    });
    expect(output.isError).toBe(true);
    expect(JSON.stringify(output.structuredContent)).toContain('index_not_ready');
    expect(JSON.stringify(output.structuredContent)).toContain('retry');
    expect(JSON.stringify(output.content)).toContain('sync');
  },
);

it.each([
  { dimension: 'item' as const, item_codes: [866] },
  { dimension: 'area' as const, item_codes_text: ['1806A'] },
  { dimension: 'element' as const, item_codes: [], item_codes_text: [] },
])('rejects invalid item scope with recovery on both surfaces: %j', async (selection) => {
  const output = await runToolContract(resolveCodesTool, { domain: 'QCL', ...selection });
  expect(output.isError).toBe(true);
  expect(JSON.stringify(output.structuredContent)).toContain('invalid_item_scope');
  expect(JSON.stringify(output.content)).toContain('dimension element');
});

it('exposes scoped units, cap pagination, and past-end guidance on both surfaces', async () => {
  const args = { domain: 'QCL', dimension: 'element' as const, item_codes: [866, 1057], limit: 1 };
  const first = await runToolContract(resolveCodesTool, args);
  expect(first.structuredContent).toMatchObject({
    matches: [{ code: 5111, units: ['An'] }],
    totalMatches: 2,
    truncated: true,
    nextOffset: 1,
  });
  expect(JSON.stringify(first.content)).toContain('units: An');
  const second = await runToolContract(resolveCodesTool, { ...args, offset: 1 });
  expect(second.structuredContent).toMatchObject({
    matches: [{ code: 5112, units: ['1000 An'] }],
    totalMatches: 2,
    truncated: false,
  });
  expect(JSON.stringify(second.content)).toContain('1000 An');
  const past = await runToolContract(resolveCodesTool, { ...args, offset: 2 });
  expect(past.structuredContent).toMatchObject({ matches: [], totalMatches: 2, truncated: false });
  expect(JSON.stringify(past.content)).toContain('Offset 2');
  // Served at the 200 cap by default; the FAOSTAT_CLAMP_LIMITS=false registration rejects it.
  expect(
    withStrictCountInputs(resolveCodesTool).input.safeParse({ ...args, limit: 201 }).success,
  ).toBe(false);
  expect(resolveCodesTool.input.safeParse({ ...args, offset: -1 }).success).toBe(false);
});

it.each([
  { code: 1717 },
  { query: 'Cereals' },
  { name_contains: 'Cereals' },
  { offset: 2, limit: 1 },
])('preserves aggregate marker across lookup paths and both surfaces: %j', async (selection) => {
  const output = await runToolContract(resolveCodesTool, {
    domain: 'QCL',
    dimension: 'item',
    ...selection,
  });
  expect(output.structuredContent).toMatchObject({ matches: [{ code: 1717, kind: 'aggregate' }] });
  expect(JSON.stringify(output.content)).toContain('[aggregate]');
  expect(
    (await mirror.resolve('QCL', 'item', { code: 866, limit: 1 })).matches[0]?.kind,
  ).toBeNull();
});

it('keeps exact text item scope, null units, and stable text pagination', async () => {
  const handle = await mirror.getMirror('QCL')!.raw();
  await mirror.dimensions.upsertItems([
    { item_code: null, item_code_text: '1806B', item: 'Text second', cpc_code: null },
    { item_code: null, item_code_text: '1806A', item: 'Text first', cpc_code: null },
  ]);
  for (const text of ['1806B', '1806A'])
    handle
      .prepare(
        'INSERT INTO obs_QCL(id,item_code,item_code_text,element_code,unit) VALUES (?,NULL,?,5111,NULL)',
      )
      .run(text, text);
  const scoped = await runToolContract(resolveCodesTool, {
    domain: 'QCL',
    dimension: 'element',
    item_codes_text: ['1806A'],
  });
  expect(scoped.structuredContent).toMatchObject({ matches: [{ code: 5111, units: [] }] });
  expect(JSON.stringify(scoped.content)).toContain('unspecified');
  const textPage = await mirror.resolve('QCL', 'item', {
    nameContains: 'Text',
    offset: 1,
    limit: 1,
  });
  expect(textPage.matches).toEqual([
    { code: null, code_text: '1806B', name: 'Text second', kind: null },
  ]);
  const miss = await runToolContract(resolveCodesTool, {
    domain: 'QCL',
    dimension: 'item',
    code_text: '1806C',
  });
  expect(JSON.stringify(miss.content)).toContain('1806C');
});

/** Seed two FS-shaped text identities into QCL: 210400F carries three elements, 210400TSUB one. */
async function seedTextIdentities() {
  const handle = await mirror.getMirror('QCL')!.raw();
  await mirror.dimensions.upsertItems([
    { item_code: null, item_code_text: '210400F', item: 'Severe, female', cpc_code: null },
    { item_code: null, item_code_text: '210400TSUB', item: 'Severe, town', cpc_code: null },
  ]);
  await mirror.dimensions.upsertElements([
    { element_code: 6121, element: 'Value' },
    { element_code: 61211, element: 'Confidence interval: Lower bound' },
    { element_code: 61212, element: 'Confidence interval: Upper bound' },
  ]);
  for (const [id, text, element] of [
    ['f-value', '210400F', 6121],
    ['f-lower', '210400F', 61211],
    ['f-upper', '210400F', 61212],
    ['t-value', '210400TSUB', 6121],
  ] as const)
    handle
      .prepare(
        "INSERT INTO obs_QCL(id,item_code,item_code_text,element_code,unit) VALUES (?,NULL,?,?,'%')",
      )
      .run(id, text, element);
}

it.each([
  ['210400F', '210400F'],
  ['210400f', '210400F'],
  ['210400Tsub', '210400TSUB'],
  ['210400tsub', '210400TSUB'],
])('reads code_text %s as the stored identity %s on both surfaces (#68)', async (input, stored) => {
  await seedTextIdentities();
  const wire = await runToolContract(resolveCodesTool, {
    domain: 'QCL',
    dimension: 'item',
    code_text: input,
  });
  expect(wire.isError).toBeFalsy();
  expect(wire.structuredContent).toMatchObject({
    matches: [{ code: null, code_text: stored }],
    totalMatches: 1,
  });
  expect(JSON.stringify(wire.content)).toContain(`**${stored}**`);
});

it.each([['210400F'], ['210400f']])(
  'scopes elements by item_codes_text %s to the stored identity on both surfaces (#68)',
  async (input) => {
    await seedTextIdentities();
    const wire = await runToolContract(resolveCodesTool, {
      domain: 'QCL',
      dimension: 'element',
      item_codes_text: [input],
    });
    expect(wire.isError).toBeFalsy();
    const { matches } = wire.structuredContent as { matches: { code: number; units: string[] }[] };
    expect(matches.map((m) => [m.code, m.units])).toEqual([
      [6121, ['%']],
      [61211, ['%']],
      [61212, ['%']],
    ]);
    for (const code of ['6121', '61211', '61212'])
      expect(JSON.stringify(wire.content)).toContain(`**${code}**`);
  },
);

it('keeps an unknown text code an empty answer and rejects padded identities (#68)', async () => {
  await seedTextIdentities();
  const miss = await runToolContract(resolveCodesTool, {
    domain: 'QCL',
    dimension: 'item',
    code_text: '210400X',
  });
  expect(miss.structuredContent).toMatchObject({
    matches: [],
    totalMatches: 0,
    notice: expect.stringContaining('No item matched code_text "210400X" in domain QCL.'),
  });
  for (const padded of [' 210400F', '210400F '])
    for (const args of [
      { domain: 'QCL', dimension: 'item', code_text: padded },
      { domain: 'QCL', dimension: 'element', item_codes_text: [padded] },
    ])
      expect(resolveCodesTool.input.safeParse(args).success).toBe(false);
});

it.each([
  { item_codes_text: ['210400x'], scope: 'item_codes_text [210400X]' },
  { item_codes: [999], scope: 'item_codes [999]' },
])(
  'names the applied item scope when element resolution finds nothing: %j',
  async ({ scope, ...selection }) => {
    await seedTextIdentities();
    for (const filter of [{}, { query: 'value' }, { code: 6121 }]) {
      const wire = await runToolContract(resolveCodesTool, {
        domain: 'QCL',
        dimension: 'element',
        ...selection,
        ...filter,
      });
      expect(wire.isError).toBeFalsy();
      const { notice } = wire.structuredContent as { notice: string };
      expect(wire.structuredContent).toMatchObject({ matches: [], totalMatches: 0 });
      expect(notice).toContain(`for ${scope} in domain QCL`);
      expect(JSON.stringify(wire.content)).toContain(`for ${scope} in domain QCL`);
    }
  },
);

it('enumerates empty-query guidance beyond the first element page using the same deadline', async () => {
  const handle = await mirror.getMirror('QCL')!.raw();
  const insert = handle.prepare(
    'INSERT INTO obs_QCL(id,item_code,element_code,unit) VALUES (?,866,?,?)',
  );
  const records = Array.from({ length: 205 }, (_, i) => ({
    element_code: 6000 + i,
    element: `Metric ${i}`,
  }));
  await mirror.dimensions.upsertElements(records);
  for (const record of records)
    insert.run(`metric-${record.element_code}`, record.element_code, 'kg');
  const readSignal = vi.spyOn(mirror, 'readSignal');
  const resolve = vi.spyOn(mirror, 'resolve');
  const output = await runToolContract(queryObservationsTool, {
    domain: 'QCL',
    item_codes: [866],
    element_codes: [9999],
  });
  const data = output.structuredContent as {
    available_elements: { code: number; name: string; units: string[] }[];
  };
  expect(data.available_elements).toHaveLength(206);
  expect(data.available_elements[205]).toEqual({ code: 6204, name: 'Metric 204', units: ['kg'] });
  expect(JSON.stringify(output.content)).toContain('6204');
  expect(readSignal).toHaveBeenCalledTimes(1);
  expect(resolve).toHaveBeenCalledTimes(2);
  expect(resolve.mock.calls[0]![2].signal).toBe(resolve.mock.calls[1]![2].signal);
});

it('classifies only verified per-domain positives and keeps ordinary/unknown items unclassified', async () => {
  const positives = [1717, 1720, 1723, 1730, 1735, 1738, 1780];
  const records = [...positives, 1739, 9999].map((code) => ({
    item_code: code,
    item_code_text: null,
    item: `Group ${code}`,
    cpc_code: `F${code}`,
  }));
  await mirror.dimensions.upsertItems(records);
  const handle = await mirror.getMirror('QCL')!.raw();
  for (const code of [...positives, 1739, 9999])
    handle
      .prepare('INSERT INTO obs_QCL(id,item_code,element_code) VALUES (?,?,5510)')
      .run(`group-${code}`, code);
  const classified = await mirror.resolve('QCL', 'item', { nameContains: 'Group', limit: 200 });
  expect(classified.matches.map(({ code, kind }) => [code, kind])).toEqual([
    [1717, 'aggregate'],
    [1720, 'aggregate'],
    [1723, 'aggregate'],
    [1730, 'aggregate'],
    [1735, 'aggregate'],
    [1738, 'aggregate'],
    [1739, null],
    [1780, 'aggregate'],
    [9999, null],
  ]);
  for (const domain of ['GLE', 'TCL']) {
    const zip = buildExplicitDomainZip(
      [
        {
          area: 'Afghanistan',
          areaCode: 2,
          item: 'Cereals primary',
          itemCode: 1717,
          element: 'Production',
          elementCode: 5510,
          unit: 't',
          year: 2020,
          value: 1,
        },
        {
          area: 'Afghanistan',
          areaCode: 2,
          item: 'Sugar crops',
          itemCode: 1723,
          element: 'Production',
          elementCode: 5510,
          unit: 't',
          year: 2020,
          value: 1,
        },
      ],
      domain,
    );
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => chunkedResponse(zip)),
    );
    await mirror.runDomainSync(domain, 'init', {
      signal: new AbortController().signal,
      dataset: fixtureDataset(domain),
    });
  }
  expect((await mirror.resolve('GLE', 'item', { limit: 10 })).matches.map((m) => m.kind)).toEqual([
    null,
    null,
  ]);
  expect(
    (await mirror.resolve('TCL', 'item', { limit: 10 })).matches.map((m) => [m.code, m.kind]),
  ).toEqual([
    [1717, null],
    [1723, 'aggregate'],
  ]);
});

it('classifies all verified QV (13) and TCL (50) aggregate groups across selectors, pages, and both surfaces (#84)', async () => {
  const qvAggregates = [
    1717, 1720, 1723, 1735, 1738, 1739, 1770, 1780, 2041, 2044, 2051, 2054, 2057,
  ];
  const qvIndigenousMeats = [
    944, 972, 1012, 1032, 1055, 1070, 1077, 1084, 1087, 1094, 1120, 1122, 1124, 1137, 1144, 1154,
    1161,
  ];
  const qvNegatives = [15, 27, ...qvIndigenousMeats];

  const tclAggregates = [
    10, 30, 1719, 1723, 1734, 1745, 1756, 1773, 1782, 1788, 1802, 1806, 1807, 1808, 1809, 1811,
    1816, 1844, 1845, 1846, 1847, 1848, 1849, 1881, 1882, 1885, 1886, 1887, 1888, 1889, 1890, 1892,
    1895, 1896, 1898, 1899, 1900, 1901, 1902, 1907, 1908, 1941, 1944, 1954, 1975, 1982, 2071, 2073,
    2074, 2076,
  ];
  const tclFPrefixedLeaves = [
    20, 22, 235, 262, 472, 473, 475, 623, 665, 666, 769, 875, 994, 1009, 1042, 1061, 1172, 1217,
    1232, 1243, 1275, 1293,
  ];
  const tclNegatives = [15, 465, 654, 1717, ...tclFPrefixedLeaves];

  for (const { domain, positives, negatives } of [
    { domain: 'QV', positives: qvAggregates, negatives: qvNegatives },
    { domain: 'TCL', positives: tclAggregates, negatives: tclNegatives },
  ]) {
    const codes = [...positives, ...negatives].sort((a, b) => a - b);
    const positiveSet = new Set(positives);
    const zip = buildExplicitDomainZip(
      codes.map((itemCode) => ({
        area: 'Afghanistan',
        areaCode: 2,
        item: `FixtureItem ${itemCode}`,
        itemCode,
        element: 'Value',
        elementCode: 5510,
        unit: '1000 USD',
        year: 2020,
        value: itemCode,
      })),
      domain,
    );
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => chunkedResponse(zip)),
    );
    await mirror.runDomainSync(domain, 'init', {
      signal: new AbortController().signal,
      dataset: fixtureDataset(domain),
    });

    const base = { domain: domain.toLowerCase(), dimension: 'item' as const };
    // Paged listings and query/name_contains selectors across multiple pages on both surfaces.
    for (const selector of [{ query: 'FixtureItem' }, { name_contains: 'FixtureItem' }, {}]) {
      const seen = new Map<number, string | null>();
      for (let offset = 0; offset < codes.length; offset += 20) {
        const wire = await runToolContract(resolveCodesTool, {
          ...base,
          ...selector,
          limit: 20,
          offset,
        });
        expect(wire.isError).toBeFalsy();
        const sc = wire.structuredContent as {
          totalMatches: number;
          truncated: boolean;
          nextOffset?: number;
          matches: { code: number; kind: string | null }[];
        };
        const expectedSlice = codes.slice(offset, offset + 20);
        expect(sc.totalMatches).toBe(codes.length);
        expect(sc.truncated).toBe(offset + 20 < codes.length);
        expect(sc.matches).toHaveLength(expectedSlice.length);
        const rendered = wire.content.map((c) => (c.type === 'text' ? c.text : '')).join('\n');
        for (const match of sc.matches) {
          seen.set(match.code, match.kind);
          const expectedKind = positiveSet.has(match.code) ? 'aggregate' : null;
          expect(match.kind).toBe(expectedKind);
          const marker = expectedKind ? ' [aggregate]' : '';
          expect(rendered).toContain(`**${match.code}** — FixtureItem ${match.code}${marker}`);
          if (!expectedKind) {
            expect(rendered).not.toContain(
              `**${match.code}** — FixtureItem ${match.code} [aggregate]`,
            );
          }
        }
      }
      expect(seen.size).toBe(codes.length);
    }

    // Exact code lookups for every positive and negative on both surfaces.
    for (const code of codes) {
      const expectedKind = positiveSet.has(code) ? 'aggregate' : null;
      const wire = await runToolContract(resolveCodesTool, { ...base, code });
      expect(wire.isError).toBeFalsy();
      expect(wire.structuredContent).toMatchObject({
        totalMatches: 1,
        matches: [{ code, kind: expectedKind }],
      });
      const rendered = wire.content.map((c) => (c.type === 'text' ? c.text : '')).join('\n');
      expect(rendered.includes('[aggregate]')).toBe(expectedKind === 'aggregate');
    }

    // Boundaries: empty result and offset past the end on both surfaces.
    const miss = await runToolContract(resolveCodesTool, { ...base, code: 99999 });
    expect(miss.isError).toBeFalsy();
    expect(miss.structuredContent).toMatchObject({ matches: [], totalMatches: 0 });
    expect(JSON.stringify(miss.content)).toContain('99999');

    const past = await runToolContract(resolveCodesTool, { ...base, offset: codes.length });
    expect(past.isError).toBeFalsy();
    expect(past.structuredContent).toMatchObject({
      matches: [],
      totalMatches: codes.length,
      truncated: false,
    });
    expect(JSON.stringify(past.content)).toContain(`Offset ${codes.length}`);

    // Observation queries stay unchanged: aggregate item codes are never filtered out.
    const sampleAgg = positives[positives.length - 1]!;
    const obs = await runToolContract(queryObservationsTool, {
      domain,
      item_codes: [sampleAgg],
    });
    expect(obs.isError).toBeFalsy();
    expect(obs.structuredContent).toMatchObject({
      observations: [{ item_code: sampleAgg, value: sampleAgg }],
    });
  }

  // Domain isolation: QV/TCL aggregates do not bleed into QCL, and 1717 stays null in TCL.
  const qclHandle = await mirror.getMirror('QCL')!.raw();
  for (const code of [1739, 1882, 2051]) {
    qclHandle
      .prepare('INSERT INTO obs_QCL(id,item_code,element_code) VALUES (?,?,5510)')
      .run(`iso-${code}`, code);
  }
  for (const code of [1739, 1882, 2051]) {
    const wire = await runToolContract(resolveCodesTool, {
      domain: 'QCL',
      dimension: 'item',
      code,
    });
    expect(wire.structuredContent).toMatchObject({ matches: [{ code, kind: null }] });
    expect(JSON.stringify(wire.content)).not.toContain('[aggregate]');
  }
  expect(
    (await mirror.resolve('TCL', 'item', { code: 1717, limit: 1 })).matches[0]?.kind,
  ).toBeNull();
});

it('deduplicates non-null units within precisely the selected item union', async () => {
  const handle = await mirror.getMirror('QCL')!.raw();
  for (const [id, item, unit] of [
    ['a', 866, 'An'],
    ['b', 866, 'head'],
    ['c', 866, null],
    ['d', 1057, 'other'],
  ] as const)
    handle
      .prepare('INSERT INTO obs_QCL(id,item_code,element_code,unit) VALUES (?,?,5111,?)')
      .run(id, item, unit);
  expect(
    (await mirror.resolve('QCL', 'element', { itemCodes: [866], limit: 10 })).matches[0]?.units,
  ).toEqual(['An', 'head']);
  expect(
    (await mirror.resolve('QCL', 'element', { itemCodes: [866, 1057], code: 5111, limit: 10 }))
      .matches[0]?.units,
  ).toEqual(['An', 'head', 'other']);
});
