---
name: faostat-guide
description: Analyze food and agriculture statistics with faostat_* tools. Use for cross-country comparisons, production and trade analysis, and SQL across staged results where coverage, reporting years, aggregate areas, units, or incomplete results affect the conclusion.
license: Apache-2.0
metadata:
  author: "cyanheads"
  version: "1.5"
---

## Scope

Use FAOSTAT for historical food and agriculture statistics from the domains available in this deployment's local mirror. Catalog presence does not establish local availability or observation coverage. The query surface is an area/item/element/year cube; do not infer bilateral trade partners or sub-national detail from country trade totals.

## Identifiers

Obtain domain codes from faostat_list_domains and area, item, and element identities from faostat_resolve_codes. Pass numeric item codes through item_codes; when code is null, pass the exact code_text through item_codes_text (letters are case-insensitive). Resolve items and elements in each domain being analyzed; a CPC crosswalk is not an item code. Areas share a vocabulary across domains, so a resolved area alone does not establish observations in the chosen domain. Each area carries FAO's M49 code (m49_code on matches, area_m49 on observations), a string with leading zeros; to join another source, look an area up by it with m49_code on dimension area. The codes are FAO's, with dotted extensions and historical entities' former codes, not ISO numeric codes.

Use the canvas and table identifiers returned by faostat_query_observations or faostat_commodity_profile. A canvas identifier alone does not establish that the latest call staged a table: check the spill status and returned table name.

## Gates

- Before concluding data is absent, distinguish an unselected domain, an unfinished sync or upgrade, an unresolved identity, and an empty observation query.
- For comparisons across runs, record indexed_release for each domain used. It’s the mirror’s FAO release checkpoint. Individual rows can come from different releases after an interrupted refresh. In faostat_list_domains, stale means FAO lists a newer release. A missing checkpoint leaves freshness unknown, even if the sync time is recent.
- Select the intended commodity and metric before calculating. Related raw and processed products are separate items. Keep units and elements separate in sums and comparisons; never replace a missing value with zero or present unflagged, estimated, or imputed data as official.
- Resolve elements with item_codes or item_codes_text to discover that item's metrics and observed units. These matches establish item/element compatibility, not coverage for particular countries, years, or sources. An empty observation query can return available_elements for the same purpose.
- Check period and value_qualifier before using a value. A reporting period such as 2000-2002 uses its midpoint as year for filtering; it remains a period observation. A value of 2.5 with qualifier < is an upper bound, not an exact measurement. Preserve the qualifier in calculations and conclusions.
- Keep source_code and source in the identity of observations when present. GLE can report multiple source estimates for the same area, item, element, and year; select a source or compare them separately rather than adding them together.
- For a same-year country ranking, restrict the analysis to that year. The commodity profile otherwise takes each country's own latest available year; report those years rather than describing the ranking as a common-year comparison. years_behind says how far a row trails its ranking's latest year, and setting year_start to that latest year keeps only current rows.
- Choose either a published regional aggregate or its constituent countries for a total. Explicit area selections bypass automatic aggregate exclusion, so inspect the resolved country/aggregate classification even when the default exclusion is on.
- Check item kind separately. Any domain's item groups can overlap their members — for example, in Food Balances (FBS), adding Wheat and products (2511) to Cereals - Excluding Beer (2905, aggregate) counts wheat twice. Choose the group or its members. Observation queries include item groups, and a null kind leaves overlap unknown.
- Before calculating a complete-set statistic, read notices, totalCount, and nextOffset. A page holds at most limit rows: while nextOffset is present, rows remain past it, whether or not a table was staged. totalCountIsFloor: true marks totalCount (50,000) as a floor, not the match size. A truncated staged table holds only the first 50,000 rows of the match; SQL over it cannot recover the rest. Page on from offset 50000, or narrow or partition retrieval until every required slice is complete. Offset paging stops at offset 100000: a page whose next page would start past it omits nextOffset while its notice says rows remain, so partition the retrieval and page each part from offset 0.
- Treat unavailable trade in a profile without trade as unavailable, not zero. Read trend observation counts alongside values: changing reporting coverage can change the total independently of the quantity measured.

## Workflows

### One commodity or a controlled comparison

Use faostat_commodity_profile for a quick production/trade overview of one QCL item; live-animal items, which carry no Production, rank on Stocks, and ranking_elements names the elements and units behind each ranking. If the commodity is ambiguous, resolve and select its identity rather than combining candidates. Its rankings and annual trend aggregate the full filtered mirror match independently of the staged observation table; incomplete staging does not make those summaries partial. A crop traded mostly in processed form (paddy rice 27) shows little or no trade under its own item: find the traded product's TCL code with faostat_resolve_codes (domain TCL, dimension item, a query naming the product) and pass it as trade_item_code. Exporters and importers then rank that item, while producers and the trend stay on the selected one; trade_item names it.

For a controlled comparison, use faostat_query_observations with the intended item, element, countries, and reporting period. For production versus trade, resolve the identities in both domains and check units before comparing. Join staged slices on the dimensions that identify the intended observations, including year, period, and source where present; filter or aggregate each side to the intended grain first so multiple elements, units, or sources do not multiply joined rows.

### Staged SQL analysis

With DataCanvas on, a first page of faostat_query_observations whose match exceeds limit stages up to 50,000 matching rows. If truncated is true, the table holds only the first 50,000. Without DataCanvas, follow nextOffset to read every page up to offset 100000, and partition a larger match. Call faostat_dataframe_describe for the returned canvas and table before writing SQL, then faostat_dataframe_query with one read-only SELECT. Pass the same canvas identifier to subsequent analytical calls when staging related results beside the first. Read each table's returned expires_at; if it disappears, rerun the source query and use the new identifiers.

Use disjoint year or code selections when partitioning an incomplete retrieval, and verify every partition's completeness before combining it. A dataframe query's truncation instead limits its returned SQL rows: aggregate further or page deterministically with ORDER BY and SQL LIMIT/OFFSET. Keep each SQL page within the tool's response limit.

### Name search

Send ordinary words to faostat_resolve_codes. Its full-text search applies prefix matching to each distinct word; quotes, parentheses, asterisks, and control characters only separate words, so it accepts no raw FTS operators or quoted-phrase syntax. A blank or * query lists the dimension; any other query made only of quotes, parentheses, asterisks, and whitespace fails invalid_query. The profile's item_query follows the same rule, except that a blank or * item_query names no commodity and fails missing_item without item_code; a label comparison there reads ";" and "," alike ("Peas, dry" selects "Peas; dry"). Use name_contains on faostat_resolve_codes for substring searches.

Inspect the resolver’s notice before choosing a code. Common names can add candidates after the prefix matches — whole area aliases (such as US, UK, Cape Verde, East Timor, Macau) and per-token item synonyms in QCL and TCL (soybean/soybeans, peanut/peanuts, rapeseed/canola, including multi-word queries such as "soybean cake" or "peanuts oil"). For example, US returns USSR (228) before United States of America (231), UK returns Ukraine before United Kingdom, and canola returns oil (271) before seed (270) in QCL and TCL. Check the labels and pass the intended code explicitly. The profile’s item_query does not expand aliases.
