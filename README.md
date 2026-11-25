# AITestHub-CaseDesign-Skill

Skill ID: ath-case-design. AI designs business coverage, existing-case drafts and review responses. Deterministic helpers validate and submit UI drafts. Project API proposals and provided native content stay in a handoff draft for the interface regression Skill.

The entry point and referenced runtime rules are under skills/ath-case-design/. They are implementation inputs retained with the source. Human review and visualization stay in AITestHub.

Regenerate the UI write or project API handoff projection with `node scripts/project-case-content.mjs "<absolute platform source root>" UI` or use `API` for API content. This updates the matching content contract while preserving the original published tool snapshot. Rebuild and verify the package after checking the projection against the platform source.

Regenerate the UI asset authoring contract with `node scripts/project-asset-contract.mjs "<absolute platform build root>"`. This selects the five asset operations used by the UI helper, their referenced definitions, and the UI asset receipt from the official catalogue and compiled platform schemas. The generated contract and package manifest record the source hashes.

    pnpm install --frozen-lockfile --ignore-scripts
    pnpm typecheck
    pnpm build
    pnpm check:package

Hosts inject Tool/Result/Workspace ports. Build checks do not prove native installation, automatic loading or a full live permission/file matrix.

See SECURITY.md and SOURCE_PUBLICATION.md.

Test source and test-only scripts are retained separately in the private local workspace.

## Development standards

Read [AGENTS.md](AGENTS.md), [CONTRIBUTING.md](CONTRIBUTING.md) and the [current development standards](docs/development/README.md) before changing code, configuration or packaging.

Run pnpm quality:check for source/document formatting and strict type checks. Architecture, privacy and behavior still require the [review checklist](docs/development/review-checklist.md); this command does not establish deployment or live acceptance.

Private operational history remains in the ignored AGENTS.local.md when present. Generic engineering standards may be versioned; private product design, tests, instances and real evidence remain excluded.
