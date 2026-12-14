/**
 * @fileoverview `faostat_list_domains` — the entry-point tool. Reads the live
 * FAOSTAT bulk manifest for the full domain catalog and annotates each entry
 * with local mirror status (indexed? row count? last sync?). Every other query
 * keys on a domain code discovered here. Retrieval is bounded: `code` fetches one
 * domain outright, `topic` / `indexed_only` narrow, and `offset` + `limit` page
 * the rest with `truncated` / `nextOffset` disclosure — the catalog's ~69 entries
 * carry long descriptions and cost a small model most of its context in one go.
 * @module mcp-server/tools/definitions/list-domains
 */

import { tool, z } from '@cyanheads/mcp-ts-core';
import { getServerConfig } from '@/config/server-config.js';
import { countInput } from '@/mcp-server/tools/count-input.js';
import { indexedRelease } from '@/mcp-server/tools/indexed-release.js';
import { getFaostatMirror } from '@/services/faostat-mirror/index.js';
import { dateUpdateStamp } from '@/services/faostat-mirror/ingester.js';
import {
  fetchManifest,
  parseFileRows,
  parseFileSizeBytes,
} from '@/services/faostat-mirror/manifest.js';

/** Domains per page. The cap exceeds the ~69-domain catalog, so a caller can opt into the whole thing. */
const LIMIT = countInput({
  tool: 'faostat_list_domains',
  name: 'limit',
  default: 20,
  cap: 200,
  description: (cap) =>
    `Domains to return on this page, at most ${cap} per call — above the catalog size, so raise it to fetch everything at once. Domain descriptions are long; the default keeps a browse call small.`,
});

export const listDomainsTool = tool('faostat_list_domains', {
  title: 'faostat-mcp-server: list domains',
  description:
    'Discover FAOSTAT statistical domains (production, trade, food balances, food security, land use, agri-emissions, prices, value) with their codes, descriptions, last-update date, upstream row count, and local index status. Every query keys on a domain code from here. `indexed` marks domains selected in FAOSTAT_DOMAINS. Add unselected domains to FAOSTAT_DOMAINS and re-sync before querying them with faostat_query_observations. Check `index_ready` before querying and `indexed_release` for the stored FAO release checkpoint. A `stale` flag means the manifest lists a newer release. The catalog covers ~69 domains with long descriptions, so responses are paged. Narrow with `topic` or `indexed_only`, pass `code` to fetch one domain, or page with `offset` and `limit`. When `truncated` is true, pass the returned `nextOffset` as `offset`.',
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },

  enrichment: {
    totalCount: z
      .number()
      .describe('Total domains in the FAOSTAT catalog, independent of any filter.'),
    totalMatches: z
      .number()
      .describe('Domains matching the current filters, before the page limit is applied.'),
    truncated: z
      .boolean()
      .describe(
        'True when more matches remain beyond the returned page — fetch them with nextOffset.',
      ),
    nextOffset: z
      .number()
      .int()
      .optional()
      .describe(
        'Offset to pass on the next call to fetch the following page. Present only when truncated is true; absent on the last page and for exact-code lookups.',
      ),
    indexedCount: z.number().describe('Number of domains selected in FAOSTAT_DOMAINS.'),
    ...LIMIT.enrichment,
    notice: z
      .string()
      .optional()
      .describe(
        'Guidance when limit was above its cap, a filter matched nothing, more pages remain, or no domains are indexed yet.',
      ),
  },

  input: z.object({
    code: z
      .string()
      .optional()
      .describe(
        'Exact domain code lookup (e.g. "RL"), case-insensitive. Returns that one domain\'s full record on a single page. Takes precedence over `topic` / `indexed_only` when provided.',
      ),
    topic: z
      .string()
      .optional()
      .describe(
        'Case-insensitive substring filter over domain code, name, and topic (e.g. "trade", "emissions", "QCL"). Omit to list the full catalog.',
      ),
    indexed_only: z
      .boolean()
      .default(false)
      .describe(
        'When true, return only domains selected in FAOSTAT_DOMAINS, including those still indexing.',
      ),
    limit: LIMIT.schema,
    offset: z
      .number()
      .int()
      .min(0)
      .default(0)
      .describe(
        'Zero-based pagination offset into the matching domains (code-sorted). When the response reports truncated, pass the returned nextOffset here to fetch the next page. Ignored for exact-code lookups (always single-page).',
      ),
  }),

  output: z.object({
    domains: z
      .array(
        z
          .object({
            code: z.string().describe('Domain code — the key for every query (e.g. "QCL").'),
            name: z.string().describe('Human-readable domain name.'),
            topic: z.string().optional().describe('FAOSTAT topic grouping, when provided.'),
            description: z.string().optional().describe('Domain description, when provided.'),
            last_update: z
              .string()
              .describe('Upstream last-update date (ISO 8601) from the manifest.'),
            upstream_row_count: z
              .number()
              .optional()
              .describe('Row count reported by the manifest for the full domain.'),
            file_size_in_bytes: z
              .number()
              .optional()
              .describe('Compressed ZIP size in bytes, parsed from the manifest size string.'),
            indexed: z
              .boolean()
              .describe(
                'True when this domain is in the local mirror selection (FAOSTAT_DOMAINS).',
              ),
            index_ready: z
              .boolean()
              .describe(
                'True when the local mirror for this domain has completed an initial sync.',
              ),
            indexed_row_count: z
              .number()
              .optional()
              .describe(
                'Rows in the local mirror for this domain (present when indexed and synced).',
              ),
            indexed_last_sync: z
              .string()
              .optional()
              .describe('ISO 8601 timestamp of the last completed local sync (when synced).'),
            indexed_release: z
              .string()
              .optional()
              .describe(
                'Stored FAO DateUpdate checkpoint for the ready domain. Individual rows can come from other releases.',
              ),
            stale: z
              .literal(true)
              .optional()
              .describe(
                'Present only when the manifest last_update is newer than the stored release checkpoint.',
              ),
          })
          .describe('One FAOSTAT domain with catalog metadata and local mirror status.'),
      )
      .describe('Matching domains, sorted by code.'),
  }),

  async handler(input, ctx) {
    const mirror = getFaostatMirror();
    const datasets = await fetchManifest(getServerConfig().bulkBaseUrl, ctx.signal);
    ctx.log.info('Fetched FAOSTAT manifest', { datasetCount: datasets.length });

    const topic = input.topic?.trim().toLowerCase();
    const exactCode = input.code?.trim().toUpperCase();
    const selected = new Set(mirror.selectedDomains());

    // An exact code is a lookup, not a filter — it bypasses topic/indexed_only so
    // "does RL exist, and is it queryable?" is answerable in one call.
    const matched = datasets.filter((d) => {
      if (exactCode) return d.DatasetCode.toUpperCase() === exactCode;
      if (topic) {
        const hay = `${d.DatasetCode} ${d.DatasetName} ${d.Topic ?? ''}`.toLowerCase();
        if (!hay.includes(topic)) return false;
      }
      if (input.indexed_only && !selected.has(d.DatasetCode.toUpperCase())) return false;
      return true;
    });

    const sorted = matched.slice().sort((a, b) => a.DatasetCode.localeCompare(b.DatasetCode));
    const total = sorted.length;
    // An exact-code lookup is single-page, so limit never binds there and is not clamped.
    const limit = exactCode ? undefined : LIMIT.clamp(ctx, input.limit);
    // Page before the per-domain mirror status reads so a page costs one status
    // lookup per returned domain, not one per match.
    const page = limit ? sorted.slice(input.offset, input.offset + limit.effective) : sorted;

    const domains = await Promise.all(
      page.map(async (d) => {
        const code = d.DatasetCode.toUpperCase();
        const indexed = selected.has(code);
        const status = indexed ? await mirror.status(code) : undefined;
        const release = indexedRelease(status);
        const upstream = release && dateUpdateStamp(d.DateUpdate);
        const upstreamRows = parseFileRows(d.FileRows);
        const sizeBytes = parseFileSizeBytes(d.FileSize);
        return {
          code,
          name: d.DatasetName,
          ...(d.Topic ? { topic: d.Topic } : {}),
          ...(d.DatasetDescription ? { description: d.DatasetDescription } : {}),
          last_update: d.DateUpdate,
          ...(upstreamRows !== null ? { upstream_row_count: upstreamRows } : {}),
          ...(sizeBytes !== null ? { file_size_in_bytes: sizeBytes } : {}),
          indexed,
          index_ready: status?.ready ?? false,
          ...(status?.total !== undefined ? { indexed_row_count: status.total } : {}),
          ...(status?.completedAt ? { indexed_last_sync: status.completedAt } : {}),
          ...(release ? { indexed_release: release.date } : {}),
          ...(release && upstream !== undefined && upstream > release.stamp
            ? { stale: true as const }
            : {}),
        };
      }),
    );

    // Pagination window: this page covers [offset, offset + domains.length). More
    // remain when that end is short of the matched total — then nextOffset is where
    // the caller resumes. `totalCount` stays the whole catalog (filter-independent);
    // `totalMatches` is the filtered set this page was cut from.
    const nextOffset = input.offset + domains.length;
    const truncated = nextOffset < total;
    ctx.enrich.total(datasets.length);
    ctx.enrich({
      totalMatches: total,
      truncated,
      ...(truncated ? { nextOffset } : {}),
      indexedCount: selected.size,
    });

    // Retrieval guidance and index-state guidance are independent — an empty page
    // on an unconfigured mirror needs both, so collect rather than branch past one.
    // A clamped limit leads; the paging sentence after it names the next offset.
    const notices: string[] = limit?.clamped ? [limit.notice] : [];
    if (domains.length === 0) {
      notices.push(
        exactCode
          ? `No domain matched code "${input.code}". Call faostat_list_domains without code to browse the catalog.`
          : total > 0
            ? `Offset ${input.offset} is past the ${total} matching domain(s). Lower offset (0-based) to page back through the results.`
            : topic
              ? `No domains matched topic "${input.topic}". Omit the topic filter to see the full catalog.`
              : 'No domains matched. Omit indexed_only to see the full catalog.',
      );
    } else if (truncated) {
      notices.push(
        `Showing domains ${input.offset + 1}–${nextOffset} of ${total}. Call again with offset ${nextOffset} to fetch the next page.`,
      );
    }
    if (selected.size === 0) {
      notices.push(
        'No domains are indexed yet. Set FAOSTAT_DOMAINS and run the mirror init script before querying observations.',
      );
    }
    if (notices.length > 0) ctx.enrich.notice(notices.join(' '));

    return { domains };
  },

  format: (result) => {
    if (result.domains.length === 0) {
      return [{ type: 'text', text: '_No matching domains._' }];
    }
    const lines: string[] = [`**${result.domains.length} domain(s):**\n`];
    for (const d of result.domains) {
      lines.push(`### ${d.code} — ${d.name}`);
      if (d.topic) lines.push(`- Topic: ${d.topic}`);
      if (d.description) lines.push(`- ${d.description}`);
      lines.push(`- Last update: ${d.last_update}`);
      if (d.upstream_row_count !== undefined)
        lines.push(`- Upstream rows: ${d.upstream_row_count.toLocaleString()}`);
      lines.push(
        `- ZIP size: ${d.file_size_in_bytes !== undefined ? `${d.file_size_in_bytes} bytes (${(d.file_size_in_bytes / 1e6).toFixed(1)} MB)` : 'unknown'}`,
      );
      lines.push(
        `- Indexed: ${d.indexed ? 'yes' : 'no'} | Index ready: ${d.index_ready ? 'yes' : 'no'}`,
      );
      if (d.indexed && d.index_ready) {
        lines.push(
          `- Local rows: ${d.indexed_row_count?.toLocaleString() ?? '?'} (synced ${d.indexed_last_sync ?? 'unknown'})`,
        );
      } else if (!d.indexed) {
        lines.push('- Add to FAOSTAT_DOMAINS and re-sync to query this domain.');
      }
      if (d.indexed_release)
        lines.push(
          `- Release checkpoint: ${d.indexed_release}${d.stale ? ' (stale — newer manifest date)' : ''}`,
        );
      lines.push('');
    }
    return [{ type: 'text', text: lines.join('\n').trimEnd() }];
  },
});
