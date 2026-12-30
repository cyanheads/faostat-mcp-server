<div align="center">
  <h1>@cyanheads/faostat-mcp-server</h1>
  <p><b>Global food & agriculture statistics from the UN FAOSTAT bulk-download corpus, served from a local SQLite mirror with a DataCanvas SQL surface, via MCP. STDIO or Streamable HTTP.</b>
  <div>7 Tools • 1 Skill Resource • 0 Prompts</div>
  </p>
</div>

<div align="center">

[![Version](https://img.shields.io/badge/Version-0.8.0-blue.svg?style=flat-square)](./CHANGELOG.md) [![License](https://img.shields.io/badge/License-Apache%202.0-orange.svg?style=flat-square)](./LICENSE) [![MCP SDK](https://img.shields.io/badge/MCP%20SDK-^2.6.0-green.svg?style=flat-square)](https://modelcontextprotocol.io/) [![npm](https://img.shields.io/npm/v/@cyanheads/faostat-mcp-server?style=flat-square&logo=npm&logoColor=white)](https://www.npmjs.com/package/@cyanheads/faostat-mcp-server) [![TypeScript](https://img.shields.io/badge/TypeScript-^7.1.2-3178C6.svg?style=flat-square)](https://www.typescriptlang.org/) [![Bun](https://img.shields.io/badge/Bun-v1.5.0-blueviolet.svg?style=flat-square)](https://bun.sh/)

[![Install in Claude Desktop](https://img.shields.io/badge/Install_in-Claude_Desktop-D97757?style=for-the-badge&logo=anthropic&logoColor=white)](https://github.com/cyanheads/faostat-mcp-server/releases/latest/download/faostat-mcp-server.mcpb) [![Install in Codex](https://img.shields.io/badge/Install_in-Codex-000000?style=for-the-badge&logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU%2BT3BlbkFJPC90aXRsZT48cGF0aCBmaWxsPSJ3aGl0ZSIgZD0iTTIyLjI4MTkgOS44MjExYTUuOTg0NyA1Ljk4NDcgMCAwIDAtLjUxNTctNC45MTA4IDYuMDQ2MiA2LjA0NjIgMCAwIDAtNi41MDk4LTIuOUE2LjA2NTEgNi4wNjUxIDAgMCAwIDQuOTgwNyA0LjE4MThhNS45ODQ3IDUuOTg0NyAwIDAgMC0zLjk5NzcgMi45IDYuMDQ2MiA2LjA0NjIgMCAwIDAgLjc0MjcgNy4wOTY2IDUuOTggNS45OCAwIDAgMCAuNTExIDQuOTEwNyA2LjA1MSA2LjA1MSAwIDAgMCA2LjUxNDYgMi45MDAxQTUuOTg0NyA1Ljk4NDcgMCAwIDAgMTMuMjU5OSAyNGE2LjA1NTcgNi4wNTU3IDAgMCAwIDUuNzcxOC00LjIwNTggNS45ODk0IDUuOTg5NCAwIDAgMCAzLjk5NzctMi45MDAxIDYuMDU1NyA2LjA1NTcgMCAwIDAtLjc0NzUtNy4wNzI5em0tOS4wMjIgMTIuNjA4MWE0LjQ3NTUgNC40NzU1IDAgMCAxLTIuODc2NC0xLjA0MDhsLjE0MTktLjA4MDQgNC43NzgzLTIuNzU4MmEuNzk0OC43OTQ4IDAgMCAwIC4zOTI3LS42ODEzdi02LjczNjlsMi4wMiAxLjE2ODZhLjA3MS4wNzEgMCAwIDEgLjAzOC4wNTJ2NS41ODI2YTQuNTA0IDQuNTA0IDAgMCAxLTQuNDk0NSA0LjQ5NDR6bS05LjY2MDctNC4xMjU0YTQuNDcwOCA0LjQ3MDggMCAwIDEtLjUzNDYtMy4wMTM3bC4xNDIuMDg1MiA0Ljc4MyAyLjc1ODJhLjc3MTIuNzcxMiAwIDAgMCAuNzgwNiAwbDUuODQyOC0zLjM2ODV2Mi4zMzI0YS4wODA0LjA4MDQgMCAwIDEtLjAzMzIuMDYxNUw5Ljc0IDE5Ljk1MDJhNC40OTkyIDQuNDk5MiAwIDAgMS02LjE0MDgtMS42NDY0ek0yLjM0MDggNy44OTU2YTQuNDg1IDQuNDg1IDAgMCAxIDIuMzY1NS0xLjk3MjhWMTEuNmEuNzY2NC43NjY0IDAgMCAwIC4zODc5LjY3NjVsNS44MTQ0IDMuMzU0My0yLjAyMDEgMS4xNjg1YS4wNzU3LjA3NTcgMCAwIDEtLjA3MSAwbC00LjgzMDMtMi43ODY1QTQuNTA0IDQuNTA0IDAgMCAxIDIuMzQwOCA3Ljg3MnptMTYuNTk2MyAzLjg1NThMMTMuMTAzOCA4LjM2NCAxNS4xMTkyIDcuMmEuMDc1Ny4wNzU3IDAgMCAxIC4wNzEgMGw0LjgzMDMgMi43OTEzYTQuNDk0NCA0LjQ5NDQgMCAwIDEtLjY3NjUgOC4xMDQydi01LjY3NzJhLjc5Ljc5IDAgMCAwLS40MDctLjY2N3ptMi4wMTA3LTMuMDIzMWwtLjE0Mi0uMDg1Mi00Ljc3MzUtMi43ODE4YS43NzU5Ljc3NTkgMCAwIDAtLjc4NTQgMEw5LjQwOSA5LjIyOTdWNi44OTc0YS4wNjYyLjA2NjIgMCAwIDEgLjAyODQtLjA2MTVsNC44MzAzLTIuNzg2NmE0LjQ5OTIgNC40OTkyIDAgMCAxIDYuNjgwMiA0LjY2ek04LjMwNjUgMTIuODYzbC0yLjAyLTEuMTYzOGEuMDgwNC4wODA0IDAgMCAxLS4wMzgtLjA1NjdWNi4wNzQyYTQuNDk5MiA0LjQ5OTIgMCAwIDEgNy4zNzU3LTMuNDUzN2wtLjE0Mi4wODA1TDguNzA0IDUuNDU5YS43OTQ4Ljc5NDggMCAwIDAtLjM5MjcuNjgxM3ptMS4wOTc2LTIuMzY1NGwyLjYwMi0xLjQ5OTggMi42MDY5IDEuNDk5OHYyLjk5OTRsLTIuNTk3NCAxLjQ5OTctMi42MDY3LTEuNDk5N1oiLz48L3N2Zz4%3D)](https://developers.openai.com/codex/mcp) [![Install in GitHub Copilot](https://img.shields.io/badge/Install_in-GitHub_Copilot-000000?style=for-the-badge&logo=githubcopilot&logoColor=white)](https://vscode.dev/redirect?url=vscode:mcp/install?%7B%22name%22%3A%22faostat-mcp-server%22%2C%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22%40cyanheads%2Ffaostat-mcp-server%22%5D%7D)

[![Framework](https://img.shields.io/badge/Built%20on-@cyanheads/mcp--ts--core-67E8F9?style=flat-square)](https://www.npmjs.com/package/@cyanheads/mcp-ts-core)

</div>

<div align="center">

**Public Hosted Server:** [https://faostat.caseyjhand.com/mcp](https://faostat.caseyjhand.com/mcp)

</div>

---

## Overview

Global food and agriculture statistics from the UN's FAOSTAT: production, trade, food balances, food security, land use, fertilizer, and emissions for 245+ countries and territories since 1961. Resolve commodity and country codes, query the data, and run SQL over large results.

### Tools

| Tool | Description |
|:---|:---|
| `faostat_list_domains` | Discover FAOSTAT statistical domains with codes, descriptions, last-update date, upstream row count, and local index status. The entry point — every query keys on a domain code. |
| `faostat_resolve_codes` | Resolve human terms to the codes a query needs (areas, items, elements), flagging each area as a country or an aggregate region and carrying its M49 code. |
| `faostat_query_observations` | Query a domain's cube by area(s), item(s), element(s), and year range. Returns pages of up to `limit` rows by an `offset` of at most 100,000; with DataCanvas on, a first page whose match exceeds `limit` also stages up to 50,000 matching rows for SQL. |
| `faostat_commodity_profile` | Workflow: assemble top producers, the production trend, and trade flows for one commodity from the production and trade domains in a single call. The elements follow what the item carries: Production, or Stocks for live-animal items. `trade_item_code` ranks trade on another TCL item for crops traded mostly in processed form. |
| `faostat_dataframe_query` | Run a read-only SQL `SELECT` against the canvas tables staged by the analytical tools. |
| `faostat_dataframe_describe` | List the canvas tables staged this session, each with provenance, row count, and column schema. |
| `faostat_dataframe_drop` | Drop one staged canvas table before its 2-hour TTL. Opt-in — callable only with `FAOSTAT_DATAFRAME_DROP_ENABLED=true`. |

## Capability reference

### `faostat_list_domains` <sub>tool</sub>

- Full FAOSTAT catalog (~69 domains) read live from the bulk manifest, annotated with local mirror status
- `code` for an exact domain lookup; `topic` substring filter over code/name/topic; `indexed_only` to list selected domains, including those still indexing. Check `index_ready` before querying
- `offset` + `limit` (at most 200 per call, default 20; a larger value is served at 200 with a notice) page the catalog — response reports `totalMatches`, `truncated`, and `nextOffset`
- Each entry reports `indexed` / `index_ready` flags, local row count, and last completed sync
- `indexed_release` gives a ready domain’s stored FAO `DateUpdate` checkpoint when known. `stale: true` appears only if the manifest’s `last_update` is newer. A recent sync can leave the checkpoint unchanged

---

### `faostat_resolve_codes` <sub>tool</sub>

- FTS5 full-text `query`, substring `name_contains`, or exact `code` lookup within a `dimension`: `area`, `item`, or `element` (plural forms `areas`, `items`, `elements` accepted; `domain_code` aliases `domain`); `code_text` looks up alphanumeric items, and `m49_code` (area only) looks up every area carrying an M49 code
- `query` words are matched as prefixes, each distinct word searched once, and search time is linear in the query's length; quotes, parentheses, asterisks, and control characters separate words. A blank or `*` query lists the dimension; any other query made only of quotes, parentheses, asterisks, and whitespace is rejected as `invalid_query`
- An area search with no matches also compares whole labels ignoring case, spacing and punctuation (`Vietnam` → `Viet Nam`). Common names — whole area aliases such as `US`, `U.S.`, `UK`, `Cape Verde`, `East Timor`, and `Macau`, and per-token item synonyms in QCL and TCL (`soybean`/`soybeans`, `peanut`/`peanuts`, `rapeseed`/`canola`, including multi-word queries such as `soybean cake` or `peanuts oil`) — can add candidates after the prefix hits and before paging. The notice identifies additions. Check the label before choosing a code
- `code_text` and `item_codes_text` are case-insensitive: letters are uppercased before lookup
- Item/element matches are scoped to codes present in the given `domain`'s cube; area codes are shared across domains
- Element matches include observed `units`; `item_codes` or `item_codes_text` restrict element discovery and units to selected items. Item/element lookups require that domain to be ready
- Every area match is flagged `country` or `aggregate` (codes ≥ 5000, plus curated sub-threshold roll-ups such as China=351) and carries `m49_code`, a string with its leading zeros (`840`, `001`); the excluding-intra-trade aggregates carry dotted FAO extensions such as `002.03`, so the codes are FAO's, not ISO numeric codes
- `aggregate` marks verified item groups in QCL, QV (13 groups and totals), TCL (50 groups and totals), FBS (24 groups and totals), GLE (8 livestock groups), and RL (9 land-use groups). Avoid adding groups to their members. `kind: null` leaves overlap unknown
- `limit` (at most 200 per call, default 50; a larger value is served at 200 with a notice) + `offset` page the match set
- Typed errors: `unknown_domain`, `index_not_ready`, `invalid_text_selector`, `invalid_m49_selector`, `invalid_item_scope`, `invalid_query`, `query_timeout`, `pool_closed`

---

### `faostat_query_observations` <sub>tool</sub>

- Filters a `domain` (alias `domain_code`) by `area_codes` / `item_codes` / `item_codes_text` / `element_codes` / `source_codes` and an inclusive `year_start` / `year_end` range
- Alphanumeric items retain their exact `item_code_text` with `item_code: null` (`item_codes_text` letters are uppercased before the query); numeric items retain their integer code
- `indexed_release`, when known, gives the domain’s FAO release checkpoint even on an empty page. An interrupted refresh can leave rows from different releases in the same result
- Period observations retain `period` (e.g. `2000-2002`) and use its midpoint as `year` for filtering. Censored values retain the numeric bound plus `value_qualifier` (e.g. `<` with `2.5`)
- Every row carries `area_m49`, the area's M49 code as `faostat_resolve_codes` reports it, shown in an `M49` column
- Source-specific rows carry `source_code` and `source`; omitting `source_codes` returns all sources, which must be compared separately rather than summed
- An empty query with explicit item and element selections returns `available_elements` with labels and units for those items; this does not establish coverage for the requested areas, years, or sources
- Aggregate regions excluded by default (`include_aggregates: false`); explicit `area_codes` bypass the exclusion
- `limit` (default 200, at most 1000 per call; a larger value is served at 1000 with `requestedLimit`/`effectiveLimit` and a notice) is the page size and `offset` its start; `nextOffset` continues while rows remain, with or without DataCanvas, and `totalCount` is exact up to 50,000 and on the last page, and on any other page a floor past 50,000, which `totalCountIsFloor: true` discloses
- `offset` reaches at most 100,000 rows into a match (a larger value is rejected); a page whose next page would start past that carries no `nextOffset`, and its notice says to partition the query by `year_start`/`year_end` or narrower codes and page each part from `offset` 0
- With DataCanvas on, a first page (`offset` 0) whose match exceeds `limit` also stages up to 50,000 matching rows. If `truncated` is true, continue from `offset: 50000` or partition by year or codes. Inspect columns with `faostat_dataframe_describe`, then run SQL with `faostat_dataframe_query`
- Every row carries its data-quality `flag` (`A`/`E`/`I`/`B`/`M`/`T`/`X`, others per domain) — never dropped
- Typed errors: `domain_not_indexed`, `index_not_ready`, `canvas_not_found`, `invalid_year_range`, `conflicting_item_selectors`, `query_timeout`, `pool_closed`

---

### `faostat_commodity_profile` <sub>tool</sub>

- Selects one QCL item with `item_code` or `item_query` (alias `commodity`; code takes precedence), then ranks top producers/exporters/importers and returns an annual production trend
- `indexed_release` maps each consulted domain (QCL and, when available, TCL) to its known FAO release checkpoint, even for empty rankings. Domains without a valid checkpoint are omitted, as is an empty map
- `trade_item_code` (a TCL item code) ranks `top_exporters` and `top_importers`, their units, and the staged TCL rows on that item instead, for crops traded mostly in processed form (paddy rice 27 trades as rice milled equivalent 30); producers, the trend, and the element choice stay on the selected item. `trade_item` echoes `{ code, name }` when the input was supplied and TCL is indexed and has finished its initial sync. Find the code with `faostat_resolve_codes` on `domain: "TCL"`
- The elements follow what the item carries: Production (5510) and tonne trade quantities (5610/5910) for an item with Production; for live-animal items, which have none, their Stocks elements (5111, 5112, 5114) and every import/export quantity element they carry, grouped by unit. `ranking_elements` names each ranking's elements and units, and the section headings repeat them
- Query selection prefers a unique exact label after trimming, collapsing whitespace, case folding, and comparing `;` and `,` alike (`Peas, dry` selects `Peas; dry`); otherwise requires a unique relevance match. For ambiguous terms such as `maize` or `milk`, call `faostat_resolve_codes` with `domain: "QCL"`, `dimension: "item"`, and the query, then pass the selected `item_code` (e.g. `56` for maize grain)
- Rankings are per-country sums grouped by unit, each country at its own latest reporting year; `years_behind` marks how far a row trails its ranking's latest year, and the notice names lagging rows with a `year_start` that drops them; countries only (aggregates excluded)
- Returns a partial profile without trade, with a notice — rather than failing — when the trade domain (TCL) isn't indexed or has no completed sync
- `top_n` caps each ranked list (at most 50 per call; a larger value is served at 50 with a notice); when the merged observation set is too large to inline it spills to a DataCanvas table — `faostat_dataframe_describe` for its columns, then `faostat_dataframe_query` for further SQL
- Every staging outcome is stated in the notice: the staged table, a set that fit inline, a staging failure, or a disabled canvas
- Typed errors: `missing_item`, `invalid_query`, `ambiguous_item`, `no_match`, `trade_item_not_found`, `domain_not_indexed`, `index_not_ready`, `invalid_year_range`, `canvas_not_found`, `query_timeout`, `pool_closed`

---

### `faostat_dataframe_query` <sub>tool</sub>

- Single-statement read-only `SELECT` over staged `faostat_xxxxxxxx` tables — joins, aggregates, window functions, and CTEs all work
- Writes, DDL, `DROP`, `COPY`, `PRAGMA`, `ATTACH`, external-file functions, and system catalogs are rejected — including a column alias, CTE name, or table alias spelled like a DuckDB internal metadata view (such as `duckdb_tables` or `pg_tables`), or a metadata view named as the `source` string of `histogram()` / `histogram_values()`; rename it. The same spelling inside other string literals is fine.
- Engine-setting introspection, `query_table`, `json_serialize_plan`, `json_execute_serialized_sql`, dynamic `query()` SQL, `histogram()` / `histogram_values()` table macros with non-static, catalog-qualified, or uppercase-`MAIN.` string `source` arguments (use a table identifier such as `memory.main.t` or `t`, or a lowercase string such as `'t'` or `'main.t'`), and file table references are rejected; `query()` with a single literal read-only `SELECT` remains supported
- `row_limit` caps the response (at most the canvas row limit per call — `CANVAS_DEFAULT_ROW_LIMIT`, 10000 unless configured — and default 1000, or that limit when it is lower); a larger value is served at that cap with `requestedRowLimit` / `effectiveRowLimit` and a notice; `truncated` means more rows exist, with no exact total computed on this path
- Typed errors: `canvas_disabled`, `canvas_not_found`, `missing_table`, `system_catalog_access`, `invalid_sql`, `query_out_of_memory`

---

### `faostat_dataframe_describe` <sub>tool</sub>

- Lists staged tables with source tool, query params, row count, column schema, and recorded creation/expiry timestamps
- `name` describes one table outright; otherwise `offset` + `limit` (at most 100 per call, default 20; a larger value is served at 100 with a notice) page the listing newest-first
- Typed errors: `canvas_disabled`, `canvas_not_found`, `missing_table`

---

### `faostat_dataframe_drop` <sub>tool</sub>

- Opt-in: registered disabled — listed on the landing page with its enable hint, absent from `tools/list` — unless `FAOSTAT_DATAFRAME_DROP_ENABLED=true`
- Drops one staged `faostat_xxxxxxxx` table and its provenance from the session canvas, or from the canvas a `canvas_id` names
- Idempotent: a name not staged on that canvas returns `dropped: false` with a notice and changes nothing
- Typed errors: `canvas_disabled`, `canvas_not_found`

## Features

The [faostat-guide](./skills/faostat-guide/SKILL.md) covers reporting periods, censored values, source estimates, country versus regional totals, units, coverage, and complete SQL analysis across staged results. It ships with plugin, npm, Docker, and MCPB installs and is served through the MCP Skills extension as a skill resource.

Built on [`@cyanheads/mcp-ts-core`](https://github.com/cyanheads/mcp-ts-core): stdio and Streamable HTTP transports, pluggable auth (`none` / `jwt` / `oauth`), swappable storage (`in-memory`, `filesystem`, `Supabase`, `Cloudflare KV/R2/D1`), structured logging with optional OpenTelemetry tracing.

FAOSTAT-specific:

- Persistent local SQLite mirror of the FAOSTAT bulk corpus via the framework `MirrorService`, with FTS5 over the dimension labels driving code resolution
- Streaming bulk-ZIP ingester — skips domains whose upstream update date hasn't advanced, and stream-parses the normalized CSV into SQLite without materializing the full file in memory
- Config-driven domain selection (`FAOSTAT_DOMAINS`) — the indexed set can grow without code changes, and the full catalog stays browsable regardless
- DataCanvas SQL surface (DuckDB) for `GROUP BY`, ranking, and time-series analysis over staged result sets

Agent-friendly output:

- Country-vs-aggregate classification on every area, with aggregates excluded from sums by default — guards against double-counting World/continent rows with their member countries
- Data-quality provenance — every observation carries its FAOSTAT flag (`A`/`E`/`I`/`B`/`M`/`T`/`X`, others per domain), never dropped from output
- Graceful partial results — `faostat_commodity_profile` returns a profile without trade, with a notice, rather than failing, when the trade domain isn't indexed
- Typed error contracts — `index_not_ready`, `domain_not_indexed`, `canvas_disabled`, and others each carry a concrete recovery hint

## Getting started

Connect to the hosted instance, no install:

```sh
claude mcp add --transport http faostat-mcp-server https://faostat.caseyjhand.com/mcp
```

Or run it locally after [building the mirror](#building-the-mirror):

```sh
claude mcp add faostat-mcp-server -- npx -y @cyanheads/faostat-mcp-server
```

For other clients, add this to the MCP config file:

```json
{
  "mcpServers": {
    "faostat-mcp-server": {
      "command": "npx",
      "args": ["-y", "@cyanheads/faostat-mcp-server"]
    }
  }
}
```

The bulk-download service is public and keyless. For Docker or a source build, see [Running the server](#running-the-server).

The Claude Desktop extension bundle runs over stdio with DataCanvas disabled. Use the npm package or container for DataCanvas SQL or Streamable HTTP.

## Configuration

| Variable | Description | Default |
|:---------|:------------|:--------|
| `FAOSTAT_DOMAINS` | Comma-separated FAOSTAT domain codes to index into the local mirror. Domains outside this set appear in `faostat_list_domains` but are not queryable until added and re-synced. | `QCL,TCL,FBS,FS,RL,GLE,RFN,QV` |
| `FAOSTAT_MIRROR_PATH` | Directory holding the per-domain SQLite stores and the shared dimension database. Created if absent. | `./.faostat-mirror` |
| `FAOSTAT_BULK_BASE_URL` | FAOSTAT bulk-download service base URL (manifest + per-domain ZIPs). | `https://bulks-faostat.fao.org/production` |
| `FAOSTAT_REFRESH_CRON` | Cron for the in-process incremental refresh (HTTP transport only). Omit to disable and run `mirror:refresh` out-of-band. | — |
| `CANVAS_PROVIDER_TYPE` | DataCanvas engine. `duckdb` enables the SQL surface; set `none` to disable analytical staging (the `dataframe_*` tools then report `canvas_disabled`; `faostat_query_observations` pages with `offset` and stages nothing). | `duckdb` |
| `CANVAS_DEFAULT_ROW_LIMIT` | Most rows one `faostat_dataframe_query` call returns, and the cap its `row_limit` is served at; below 1000 it is also `row_limit`'s default. | `10000` |
| `FAOSTAT_DATAFRAME_DROP_ENABLED` | Set `true` to make `faostat_dataframe_drop` callable. Off, the tool is registered disabled: absent from `tools/list`, shown on the landing page with this hint. | `false` |
| `FAOSTAT_CLAMP_LIMITS` | A count input (`limit`, `top_n`, `row_limit`) above its cap is served at the cap, with `requestedX`/`effectiveX` fields and a notice. Set `false` to advertise each cap as a schema maximum and reject larger values. | `true` |
| `MCP_TRANSPORT_TYPE` | Transport: `stdio` or `http`. | `stdio` |
| `MCP_SESSION_MODE` | HTTP session mode: `stateless`, `stateful`, or `auto` (resolves to `stateful`). The server declares `stateless` in `src/index.ts` — no tool asks the caller for input mid-handler — and setting this overrides that declaration. | `stateless` |
| `MCP_HTTP_PORT` | Port for the HTTP server. | `3010` |
| `MCP_AUTH_MODE` | Auth mode: `none`, `jwt`, or `oauth`. | `none` |
| `MCP_LOG_LEVEL` | Log level (RFC 5424). | `info` |
| `LOGS_DIR` | Directory for log files (Node.js only). | `<project-root>/logs` |
| `OTEL_ENABLED` | Enable [OpenTelemetry instrumentation](https://github.com/cyanheads/mcp-ts-core/tree/main/docs/telemetry) for spans, metrics, and completion logs. | `false` |
| `MCP_USAGE_REPORTING` | **Off unless set to `true`.** Opt in to a daily summary of tool-call counts, failure types, and latency, sent to the server's author. Never includes argument values, results, or error messages. Respects `DO_NOT_TRACK`. See [Usage reports](#usage-reports). | unset (off) |

See [`.env.example`](./.env.example) for the full list of optional overrides.

### Usage reports

Usage reports (telemetry) are **off by default**. Nothing is sent unless you set `MCP_USAGE_REPORTING=true`. Setting `DO_NOT_TRACK` to any value other than `0`, `false`, `no`, or `off` keeps reports off.

When enabled, the server sends a summary to `https://telemetry.cyanheads.com/v1/reports` once a day and at shutdown. It includes tool-call counts, failure types, latency, the server and runtime versions, OS, and CPU architecture. It identifies the install only by a keyed hash of a random ID and never includes argument values, results, error messages, environment values, or hostnames. Set `MCP_USAGE_REPORTING_ENDPOINT` to use your own receiver. [Full report format](https://github.com/cyanheads/mcp-ts-core/blob/main/framework-skills/api-telemetry/SKILL.md#usage-reports).

## Running the server

### Local development

Requires [Bun v1.5.0](https://bun.sh/) or higher (or Node.js v24+), plus disk for the mirror. The default domain set (`QCL,TCL,FBS,FS,RL,GLE,RFN,QV`, ∼37M rows) needs a few GB; drop `TCL` (∼17M rows) from `FAOSTAT_DOMAINS` on a constrained host.

```sh
git clone https://github.com/cyanheads/faostat-mcp-server.git
cd faostat-mcp-server && bun install
cp .env.example .env
# Override the default domain set, mirror path, or refresh cron in .env.
```

- **Build and run:**

  ```sh
  # One-time build
  bun run rebuild

  # Run the built server
  bun run start:stdio
  # or
  bun run start:http
  ```

- **Run checks and tests:**

  ```sh
  bun run devcheck   # Lint, format, typecheck, security
  bun run test       # Vitest suite under Bun, then under Node
  bun run lint:mcp   # Validate MCP definitions against spec
  ```

### Building the mirror

The corpus is not bundled. Before the data tools can answer queries, sync the selected domains into the local mirror:

```sh
bun run mirror:init      # one-time bootstrap — downloads and indexes the FAOSTAT_DOMAINS set
bun run mirror:refresh   # re-sync domains whose upstream update date has advanced; build missing or stale planner statistics
bun run mirror:verify    # report sync status, local row counts, checkpoints, and dimension population
```

`mirror:init` is idempotent and resumable per domain — re-running after an interrupt re-streams only the unfinished domain ZIP. If any selected domain is absent from the manifest, `mirror:init` logs a warning, initializes the remaining domains, lists the missing codes on stderr, and exits 1. `FAOSTAT_DOMAINS` selects which domains are indexed; everything else in the catalog shows in `faostat_list_domains` with `indexed: false` until added and re-synced. On HTTP transport, set `FAOSTAT_REFRESH_CRON` to refresh in-process on a schedule; on stdio, run `mirror:refresh` out-of-band. The read tools return `index_not_ready` until the first sync completes.

After upgrading an older mirror, run `mirror:refresh`. Each row records the update date of the file it came from, and rows an older release wrote carry none, so that first refresh re-downloads every synced domain once, even when its upstream date is unchanged. FS and GLE rebuild once to recover period/text-item rows and separate source estimates; they remain unready until that rebuild succeeds. Compatible numeric domains stay readable throughout and gain the new indexes during the refresh. Until those indexes are prepared, domain-wide element/unit discovery can be slow; scope it with `item_codes` or `item_codes_text` when possible.

A refresh removes the rows its rebuilt domain file does not carry and prints `<N> records applied, <M> removed` per domain.

`mirror:refresh` retries a contended domain with backoff within a two-minute window. An SQLite operation already in progress can finish its lock wait. If contention persists, the command skips that domain and moves on. It also continues after a domain fails or is absent from the manifest, then lists failures, contention skips, and missing manifest domains separately on stderr and exits 1 if any occurred. A failed initial manifest fetch or an interrupt stops the run.

The HTTP schedule skips a held sync lease immediately. It logs other failures, including a domain’s one-hour timeout, and tries the remaining domains. The next scheduled run retries failed domains. A shutdown stops the run.

`mirror:refresh` also builds query-planner statistics (`ANALYZE`) when they are missing, stale after a data change, or incomplete for the current indexes. The server checks the persisted state on data reads and can schedule a background build while continuing to answer queries. Reads defer maintenance while a sync or closing statistics build holds the domain lease. If another process publishes fresh statistics, the server reopens its worker connections to pick up the new query plans.

### Docker

```sh
docker run --rm -p 3010:3010 -v faostat-mirror:/usr/src/app/.faostat-mirror ghcr.io/cyanheads/faostat-mcp-server:latest
```

Build locally with `docker build -t faostat-mcp-server .`. For stdio from an MCP client, use `"command": "docker"` with `"args": ["run", "-i", "--rm", "-e", "MCP_TRANSPORT_TYPE=stdio", "-v", "faostat-mirror:/usr/src/app/.faostat-mirror", "ghcr.io/cyanheads/faostat-mcp-server:latest"]`. The image defaults to HTTP transport, stateless session mode, and logs to `/var/log/faostat-mcp-server`. A dedicated dependency stage installs the production tree for the target platform (DuckDB's prebuilt native binding included), so the slim runtime image carries no build toolchain and a multi-arch build never runs Bun under emulation. OpenTelemetry peer dependencies are installed by default — build with `--build-arg OTEL_ENABLED=false` to omit them. Mount a volume at the mirror path to persist the corpus across container recreations, and bootstrap it inside the container:

```sh
docker exec <container> bun run mirror:init      # one-time bootstrap
docker exec <container> bun run mirror:verify    # sync status, row counts, checkpoints, and dimension population
docker exec <container> bun run mirror:refresh   # re-sync updated domains; build missing or stale planner statistics
```

## Project structure

| Directory | Purpose |
|:----------|:--------|
| `src/index.ts` | `createApp()` entry point — registers the seven tools (`faostat_dataframe_drop` behind its opt-in flag), wires the mirror and canvas in `setup()`, schedules the HTTP refresh. |
| `src/config` | Server-specific environment variable parsing and validation with Zod. |
| `skills/faostat-guide` | Published agent guide, also served as an MCP skill resource. |
| `src/mcp-server/tools/definitions` | Tool definitions (`*.tool.ts`). |
| `src/services/faostat-mirror` | Bulk-download mirror, streaming ZIP ingester, and shared dimension store. The two-worker read pool runs cube reads, text search, index preparation on populated cubes, and statistics builds off the main thread. |
| `src/services/canvas-accessor.ts`, `canvas-staging.ts` | DataCanvas accessor and the spill/query/describe/drop staging layer. |
| `scripts/faostat-mirror-*.ts` | `mirror:init` / `mirror:refresh` / `mirror:verify` CLIs. |
| `tests/` | Unit and integration tests mirroring `src/`. |

## Development guide

See [`CLAUDE.md`/`AGENTS.md`](./CLAUDE.md) for development guidelines and architectural rules. The short version:

- Handlers throw, framework catches — no `try/catch` in tool logic
- Use `ctx.log` for request-scoped logging, `ctx.state` for tenant-scoped storage
- Register new tools in the `createApp()` array in `src/index.ts`
- Wrap external data: validate raw → normalize to domain type → return output schema; never fabricate missing fields, and carry the data-quality flag through

## Data attribution

Data is sourced from [FAOSTAT](https://www.fao.org/faostat/), the statistics division of the Food and Agriculture Organization of the United Nations (FAO). FAOSTAT data is published under [CC BY-4.0](https://creativecommons.org/licenses/by/4.0/); cite FAO as the source in downstream use. This project is not affiliated with or endorsed by the FAO.

## Contributing

Issues are welcome. Run checks and tests before submitting:

```sh
bun run devcheck
bun run test
```

## License

Apache-2.0 — see [LICENSE](LICENSE) for details.
