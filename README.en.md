# AITestHub Case Design Skill

**Turn requirements, prototypes, and project rules into evidence-backed test coverage and reviewable drafts.**

`ath-case-design` · [AITestHub](https://github.com/99Like-wjj/AITestHub) · [简体中文](README.md) · [Skill entry point](skills/ath-case-design/SKILL.md)

[Quick start](#quick-start) · [Hosts and boundaries](#hosts) · [Source checks and maintenance](#maintenance)

<a id="quick-start"></a>

## Quick start

1. **Confirm scope: ** In AITestHub, identify the project, requirement revision or authorized project-level API material, and UI/API scope.
2. **Draft coverage: ** Use `ath-case-design` to draft coverage with source references, business assertions, evidence needs, and open questions. It can also organize existing cases and respond to review comments.
3. **Review in AITestHub: ** Review UI drafts in the platform. Hand API business proposals or complete native-content drafts to [API Test](https://github.com/99Like-wjj/AITestHub-ApiTest-Skill) for further work.

> Example prompt: Use `ath-case-design` to draft UI test cases for the sample project's Login V1 requirement. Show the source for each assertion and what evidence to capture. Leave execution for later.

Once a UI plan is approved, [Ego UI Test](https://github.com/99Like-wjj/AITestHub-EgoTest-Skill) runs it locally.

<a id="hosts"></a>

## Hosts and boundaries

The Skill designs coverage without executing tests or granting approval. Deterministic helpers validate and submit drafts; the AI proposes business judgments and people review them in AITestHub.

For programmatic submission, the host supplies [Tool, Result, and Workspace ports](src/ports.ts) to [CaseDesignWorkflow](src/workflow.ts). The helper validates and persists the draft ledger; it submits UI drafts only. UI drafts with a complete module directory use native import confirmation, while API content stays in a handoff draft. Copying the entry point does not provide these ports.

[Local host](skills/ath-case-design/host-adapters/local.md) · [Platform adapter](skills/ath-case-design/host-adapters/platform.md) · [UI case template](skills/ath-case-design/references/ui-case-writing.md) · [Official MCP client documentation](https://github.com/99Like-wjj/AITestHub/blob/main/tooling/local-client/README.md)

<a id="maintenance"></a>

## Source checks and maintenance

Use the tool versions pinned in [package.json](package.json) and the committed lockfile. These commands maintain the source; they do not install the Skill into a host.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm typecheck
pnpm build
pnpm check:package
```

`pnpm check:package` verifies built rule content; it does not create or install a distribution archive.

To refresh a content projection, run `node scripts/project-case-content.mjs "<absolute platform source root>" UI` (or `API`), preserving the original published tool snapshot. To refresh the UI asset contract, run `node scripts/project-asset-contract.mjs "<absolute platform build root>"`. It selects the five asset operations used by the helper, their referenced definitions, and the receipt. Verify source hashes, then rebuild and check the package.

Before making changes, read [AGENTS.md](AGENTS.md), the [contribution guide](CONTRIBUTING.md), [development standards](docs/development/README.md), and the [review checklist](docs/development/review-checklist.md). Run `pnpm quality:check` before committing. Source checks do not verify live host integration, permissions, or business acceptance.

Keep real project material, credentials, execution evidence, and private tests out of public source.

[Security](SECURITY.md) · [Source publication scope](SOURCE_PUBLICATION.md) · [MIT](LICENSE)
