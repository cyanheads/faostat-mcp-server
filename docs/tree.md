# faostat-mcp-server - Directory Structure

Generated on: 2026-12-30 07:59:27

```text
faostat-mcp-server/
├── .claude-plugin/
│   └── plugin.json
├── .codex-plugin/
│   ├── mcp.json
│   └── plugin.json
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.yml
│   │   ├── config.yml
│   │   └── feature_request.yml
│   ├── workflows/
│   │   └── codeql.yml
│   ├── CODE_OF_CONDUCT.md
│   ├── CONTRIBUTING.md
│   ├── FUNDING.yml
│   └── SECURITY.md
├── .vscode/
│   ├── extensions.json
│   └── settings.json
├── changelog/
│   ├── 0.1.x/
│   ├── 0.2.x/
│   ├── 0.3.x/
│   ├── 0.4.x/
│   ├── 0.5.x/
│   ├── 0.6.x/
│   ├── 0.7.x/
│   ├── 0.8.x/
│   └── template.md
├── docs/
│   └── design.md
├── framework-skills/
│   ├── add-app-tool/
│   │   └── SKILL.md
│   ├── add-prompt/
│   │   └── SKILL.md
│   ├── add-resource/
│   │   └── SKILL.md
│   ├── add-service/
│   │   └── SKILL.md
│   ├── add-skill/
│   │   └── SKILL.md
│   ├── add-test/
│   │   └── SKILL.md
│   ├── add-tool/
│   │   └── SKILL.md
│   ├── api-auth/
│   │   └── SKILL.md
│   ├── api-canvas/
│   │   └── SKILL.md
│   ├── api-config/
│   │   └── SKILL.md
│   ├── api-context/
│   │   └── SKILL.md
│   ├── api-errors/
│   │   └── SKILL.md
│   ├── api-linter/
│   │   └── SKILL.md
│   ├── api-mirror/
│   │   └── SKILL.md
│   ├── api-services/
│   │   ├── references/
│   │   │   ├── graph.md
│   │   │   ├── llm.md
│   │   │   └── speech.md
│   │   └── SKILL.md
│   ├── api-telemetry/
│   │   └── SKILL.md
│   ├── api-testing/
│   │   └── SKILL.md
│   ├── api-utils/
│   │   ├── references/
│   │   │   ├── formatting.md
│   │   │   ├── parsing.md
│   │   │   └── security.md
│   │   └── SKILL.md
│   ├── api-workers/
│   │   └── SKILL.md
│   ├── code-simplifier/
│   │   └── SKILL.md
│   ├── design-mcp-server/
│   │   └── SKILL.md
│   ├── field-test/
│   │   └── SKILL.md
│   ├── git-wrapup/
│   │   └── SKILL.md
│   ├── maintenance/
│   │   └── SKILL.md
│   ├── orchestrations/
│   │   ├── workflows/
│   │   │   ├── field-test-fix.md
│   │   │   ├── fix-wrapup-release.md
│   │   │   ├── greenfield-build.md
│   │   │   └── maintenance-release.md
│   │   └── SKILL.md
│   ├── polish-docs-meta/
│   │   ├── references/
│   │   │   ├── agent-protocol.md
│   │   │   ├── package-meta.md
│   │   │   ├── readme.md
│   │   │   └── server-json.md
│   │   └── SKILL.md
│   ├── release-and-publish/
│   │   └── SKILL.md
│   ├── release-pr-review/
│   │   └── SKILL.md
│   ├── report-issue-framework/
│   │   └── SKILL.md
│   ├── report-issue-local/
│   │   └── SKILL.md
│   ├── security-pass/
│   │   └── SKILL.md
│   ├── setup/
│   │   └── SKILL.md
│   ├── techniques/
│   │   ├── references/
│   │   │   └── outline-on-overflow.md
│   │   └── SKILL.md
│   └── tool-defs-analysis/
│       └── SKILL.md
├── scripts/
│   ├── _mirror-context.ts
│   ├── build-changelog.ts
│   ├── build.ts
│   ├── check-dependency-specifiers.ts
│   ├── check-docs-sync.ts
│   ├── check-framework-antipatterns.ts
│   ├── check-skill-versions.ts
│   ├── check-skills-sync.ts
│   ├── clean-mcpb.ts
│   ├── clean.ts
│   ├── devcheck.ts
│   ├── faostat-mirror-init.ts
│   ├── faostat-mirror-refresh.ts
│   ├── faostat-mirror-verify.ts
│   ├── install-otel.ts
│   ├── lint-mcp.ts
│   ├── lint-packaging.ts
│   ├── list-skills.ts
│   ├── release-github.ts
│   ├── test-node.ts
│   └── tree.ts
├── skills/
│   └── faostat-guide/
│       └── SKILL.md
├── src/
│   ├── config/
│   │   └── server-config.ts
│   ├── mcp-server/
│   │   ├── prompts/
│   │   │   └── definitions/
│   │   ├── resources/
│   │   │   └── definitions/
│   │   └── tools/
│   │       ├── definitions/
│   │       │   ├── commodity-profile.tool.ts
│   │       │   ├── dataframe-describe.tool.ts
│   │       │   ├── dataframe-drop.tool.ts
│   │       │   ├── dataframe-query.tool.ts
│   │       │   ├── list-domains.tool.ts
│   │       │   ├── query-observations.tool.ts
│   │       │   └── resolve-codes.tool.ts
│   │       ├── count-input.ts
│   │       ├── indexed-release.ts
│   │       └── markdown-cell.ts
│   ├── services/
│   │   ├── faostat-mirror/
│   │   │   ├── csv.ts
│   │   │   ├── dimension-search.ts
│   │   │   ├── dimensions-store.ts
│   │   │   ├── faostat-mirror.ts
│   │   │   ├── http.ts
│   │   │   ├── index.ts
│   │   │   ├── ingester.ts
│   │   │   ├── manifest.ts
│   │   │   ├── read-pool.ts
│   │   │   ├── read-worker.ts
│   │   │   ├── scheduled-refresh.ts
│   │   │   └── types.ts
│   │   ├── canvas-accessor.ts
│   │   └── canvas-staging.ts
│   └── index.ts
├── tests/
│   ├── config/
│   │   ├── server-config.test.ts
│   │   ├── startup-config-error.test.ts
│   │   └── startup-lifecycle.test.ts
│   ├── fixtures/
│   │   ├── crash-read-worker.mjs
│   │   └── synthetic-domain.ts
│   ├── helpers/
│   │   └── markdown-table.ts
│   ├── prompts/
│   ├── resources/
│   ├── scripts/
│   │   ├── bundle-agent-docs.test.ts
│   │   ├── bundle-manifest.test.ts
│   │   ├── mirror-context.test.ts
│   │   ├── mirror-init.test.ts
│   │   ├── mirror-refresh.test.ts
│   │   └── test-node.test.ts
│   ├── services/
│   │   ├── canvas-staging-lifecycle.test.ts
│   │   ├── csv.test.ts
│   │   ├── faostat-mirror-index.test.ts
│   │   ├── faostat-mirror-off-thread.test.ts
│   │   ├── faostat-mirror.test.ts
│   │   ├── fts-query.test.ts
│   │   ├── http-headers.test.ts
│   │   ├── ingester-parse.test.ts
│   │   ├── ingester-status.test.ts
│   │   ├── manifest.test.ts
│   │   ├── observation-identity.test.ts
│   │   ├── observation-migration.test.ts
│   │   └── scheduled-refresh.test.ts
│   └── tools/
│       ├── commodity-profile-aggregation.test.ts
│       ├── commodity-profile-elements.test.ts
│       ├── commodity-profile-notice.test.ts
│       ├── commodity-profile-selection.test.ts
│       ├── commodity-profile-year-range.test.ts
│       ├── count-input.test.ts
│       ├── dataframe-canvas-id-optional.test.ts
│       ├── dataframe-describe-pagination.test.ts
│       ├── dataframe-describe-provenance.test.ts
│       ├── dataframe-drop-registration.test.ts
│       ├── dataframe-drop.test.ts
│       ├── dataframe-query-format.test.ts
│       ├── dataframe-query-reasons.test.ts
│       ├── error-contract.test.ts
│       ├── indexed-release.test.ts
│       ├── list-domains-pagination.test.ts
│       ├── list-domains-upstream-errors.test.ts
│       ├── observation-table-format.test.ts
│       ├── query-observations-paging.test.ts
│       ├── query-observations-spillover.test.ts
│       ├── query-observations-validation.test.ts
│       ├── resolve-codes-domain-scope.test.ts
│       ├── resolve-codes-pagination.test.ts
│       ├── resolve-elements.test.ts
│       └── staged-value-type.test.ts
├── .dockerignore
├── .env.example
├── .gitattributes
├── .gitignore
├── .mcpbignore
├── AGENTS.md
├── biome.json
├── bun.lock
├── bunfig.toml
├── CHANGELOG.md
├── CITATION.cff
├── CLAUDE.md
├── devcheck.config.json
├── Dockerfile
├── LICENSE
├── manifest.json
├── mcp.json
├── package.json
├── plugin.json
├── README.md
├── server.json
├── tsconfig.build.json
├── tsconfig.json
├── tsconfig.scripts.json
└── vitest.config.ts
```

_Note: This tree excludes files and directories matched by .gitignore and default patterns._
