# Changelog

All notable changes to this project. Each entry links to its full per-version file in [changelog/](changelog/).

## [0.8.0](changelog/0.8.x/0.8.0.md) — 2026-12-30 · ⚠️ Breaking

Expanded resolver common names, QV and TCL item aggregates, input aliases and plural dimensions, and mirror CLI missing-manifest exits on mcp-ts-core 0.13.29. Breaking: faostat_dataframe_query rejects json_serialize_plan() and catalog-qualified or non-static histogram() string sources.

## [0.7.3](changelog/0.7.x/0.7.3.md) — 2026-12-14

FAOSTAT code searches recognize common country and commodity names. Data tools report the FAO release checkpoint stored in the mirror.

## [0.7.2](changelog/0.7.x/0.7.2.md) — 2026-11-20

FAOSTAT searches can be cancelled during mirror maintenance, and Food Balances item lookups identify 24 aggregate groups and totals.

## [0.7.1](changelog/0.7.x/0.7.1.md) — 2026-11-19 · 🛡️ Security

Area M49 codes on faostat_resolve_codes and faostat_query_observations, a trade_item_code input on faostat_commodity_profile, and a refresh that removes the rows FAO dropped from a domain file. Fixes FBS item resolution, stale planner statistics, and lowercase text item codes; full-text search time now grows linearly with query length.

## [0.7.0](changelog/0.7.x/0.7.0.md) — 2026-11-13 · ⚠️ Breaking

faostat_query_observations pages by offset with or without DataCanvas, live-animal profiles rank on Stocks, years_behind marks lagging ranking rows, over-cap counts are served at the cap, and concurrent stagings share one canvas. Breaking: a SQL alias, CTE name, or table alias spelled like a DuckDB metadata view is refused.

## [0.6.0](changelog/0.6.x/0.6.0.md) — 2026-11-03 · ⚠️ Breaking

Preserve FAOSTAT observation identities and discover item-specific metrics and units.

## [0.5.0](changelog/0.5.x/0.5.0.md) — 2026-10-28

Publish a FAOSTAT analysis guide over MCP and update framework, canvas, and bundle support.

## [0.4.1](changelog/0.4.x/0.4.1.md) — 2026-10-25

Normalize unset canvas settings and adopt framework fixes.

## [0.4.0](changelog/0.4.x/0.4.0.md) — 2026-10-17 · ⚠️ Breaking

Select one commodity per profile and correct mirror query behavior.

## [0.3.0](changelog/0.3.x/0.3.0.md) — 2026-10-03

Adds the opt-in faostat_dataframe_drop tool and moves to mcp-ts-core 0.13.11: ctx.log client notifications honor MCP_LOG_LEVEL, the registry HTTP entry starts the HTTP transport, and the Docker image drops DuckDB's musl binding.

## [0.2.5](changelog/0.2.x/0.2.5.md) — 2026-09-30

Mirror reads and query-planner statistics builds move off the serving thread onto a two-worker pool bounded by a retryable 45 s query_timeout, plus fixes across canvas staging, commodity_profile, and resolve_codes under Node.

## [0.2.4](changelog/0.2.x/0.2.4.md) — 2026-09-19 · 🛡️ Security

Fixes a markdown-escaping CodeQL finding, validates canvas_id at the schema, declares stateless session mode in code, and bumps mcp-ts-core to ^0.13.6.

## [0.2.3](changelog/0.2.x/0.2.3.md) — 2026-08-24

MCP 2026-07-28 support, strict tool inputs, valid error envelopes, explicit stateless serving, and bounded dataframe_describe listings.

## [0.2.2](changelog/0.2.x/0.2.2.md) — 2026-07-27

Fixes the lazy ANALYZE gate from 0.2.1: a failed attempt is no longer memoized as success, and the dimension-code discovery read no longer pays for statistics it doesn't use (#21, #22).

## [0.2.1](changelog/0.2.x/0.2.1.md) — 2026-07-27

Adds query-planner statistics (ANALYZE) so the mirror's composite indexes are actually chosen, cutting commodity_profile aggregation from seconds to milliseconds, and caps faostat_query_observations's inline page at limit while staging overflow to a canvas table (#3, #14).

## [0.2.0](changelog/0.2.x/0.2.0.md) — 2026-07-27 · ⚠️ Breaking

Rewrites faostat_commodity_profile's rankings and trend as SQL aggregates over the full match, replacing the per-row flag field with flags (#5); rejects reversed year ranges (#17); fixes cold-TCL misreporting and an inaccurate staged-set notice (#19); and syncs the fit-inline notice across both client surfaces (#20).

## [0.1.11](changelog/0.1.x/0.1.11.md) — 2026-07-27

Adopts @cyanheads/mcp-ts-core ^0.11.0 and TypeScript 7; adds offset/limit paging and an exact-code lookup to faostat_list_domains (#16); fixes dataframe_describe reporting every staged column as VARCHAR (#15) and the .mcpb bundle disabling every canvas tool by stripping DuckDB's platform binding (#18).

## [0.1.10](changelog/0.1.x/0.1.10.md) — 2026-07-13

Fixes sub-5000 roll-up areas like China (351) evading aggregate exclusion and being mislabeled as a country (#4), and widens the data-quality flag legend across tool descriptions to the full FAOSTAT set (#6).

## [0.1.9](changelog/0.1.x/0.1.9.md) — 2026-07-13

Adds offset-based pagination to faostat_resolve_codes (#7) and fixes cross-domain item/element code leakage by scoping resolution to the requested domain's actual code membership (#8).

## [0.1.8](changelog/0.1.x/0.1.8.md) — 2026-07-13

Replaces the per-call unbounded COUNT(*) in faostat_query_observations and faostat_commodity_profile — the event-loop-blocking scan behind #3 — with a LIMIT+1 overflow probe and two composite indexes; spilled and preview rows now order by year.

## [0.1.7](changelog/0.1.x/0.1.7.md) — 2026-07-13

faostat_query_observations and faostat_commodity_profile disclose the 50,000-row staging cap (new truncated + staged_row_count fields) instead of presenting a capped result as complete (#9). query_observations rejects a reversed year range (invalid_year_range) and treats an empty code array as a zero-match, not a broadening (#12).

## [0.1.6](changelog/0.1.x/0.1.6.md) — 2026-07-13

faostat_dataframe_query discloses row_limit truncation; the dataframe tools honor canvas_id with a typed canvas_not_found; faostat_dataframe_describe gains query_params provenance parity and a typed missing_table on a name miss. Adopts @cyanheads/mcp-ts-core ^0.10.14; clears GHSA-h67p-54hq-rp68 in a transitive js-yaml.

## [0.1.5](changelog/0.1.x/0.1.5.md) — 2026-06-20

Adopt @cyanheads/mcp-ts-core ^0.10.9 — devcheck gains a dependency-specifiers gate that rejects floating specifiers in package.json and bun.lock, and the packaging lint now validates plugin marketplace manifests.

## [0.1.4](changelog/0.1.x/0.1.4.md) — 2026-06-19

Adopt @cyanheads/mcp-ts-core ^0.10.8 — malformed-column canvas SQL now surfaces invalid_sql with the DuckDB binder detail naming the bad column; the server's gate-reason remap is retained for non-SELECT / denied / malformed-identifier statements.

## [0.1.3](changelog/0.1.x/0.1.3.md) — 2026-06-19

Close the 51–~600-row spill dead band (full set now returned inline) and align dataframe error-contract reasons with what the SQL gate emits.

## [0.1.2](changelog/0.1.x/0.1.2.md) — 2026-06-15

Public hosted endpoint at https://faostat.caseyjhand.com/mcp

## [0.1.1](changelog/0.1.x/0.1.1.md) — 2026-06-14

Metadata fixes: scoped the README header to the published npm name and added the repository field to the MCPB manifest.

## [0.1.0](changelog/0.1.x/0.1.0.md) — 2026-06-13

Initial release: FAOSTAT global food & agriculture statistics over a local SQLite mirror of the bulk-download corpus, with a DataCanvas SQL surface.
