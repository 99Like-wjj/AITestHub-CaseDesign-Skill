# AITestHub Case Design Skill

[简体中文](README.md) · [AITestHub](https://github.com/99Like-wjj/AITestHub/blob/main/README.en.md) · [Skill instructions](skills/ath-case-design/SKILL.md)

**[Download ath-case-design 0.1.17](https://github.com/99Like-wjj/AITestHub-CaseDesign-Skill/releases/download/v0.1.17/ath-case-design-0.1.17.zip)** · [Checksums](https://github.com/99Like-wjj/AITestHub-CaseDesign-Skill/releases/tag/v0.1.17)

Extract the ZIP into your host’s skills directory. Keep the entire `ath-case-design` folder, then start a new session. Track reviews and revisions by the case number returned on submission.

[Draft a case](#quick-start) · [Host integration](#hosts) · [Source checks](#maintenance)

Give `ath-case-design` a requirement, prototype, or existing cases. It produces testable business rules, expectations a reviewer can judge independently, and questions the source leaves open. A UI case keeps its identity across drafts, review comments, and revisions so a tester can see what changed in AITestHub.

<a id="quick-start"></a>

## Turn one rule into reviewable assertions

Suppose a requirement says that a paid order must appear as paid in both the list and the detail view. A UI case should check both views of the same order. An assertion about a particular API field needs support from the API documentation.

Give each business rule that can be judged independently its own objective. Before submitting, walk through the sample values, role, starting state, and action order against the requirement. When an account, data, or an execution condition is missing, record the gap under that objective and keep the full business expectation.

After generating or revising cases, if the session produced a confirmed rule that is reusable across features, the Skill lists it as a general-rule candidate and asks whether to store it in project knowledge; nothing is written without an explicit choice. The implicit-rule experience only surfaces questions: an unconfirmed rule stays an open question instead of an assertion. [Implicit rules and design experience](skills/ath-case-design/references/implicit-rules.md) · [General-rule capture](skills/ath-case-design/references/general-rule-capture.md)

| Input                                                         | What the reviewer gets                                                                                                                                                      |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Requirement V1, an order prototype, and confirmed state rules | A “View my orders” scenario with preconditions, suggested actions, business assertions, and guidance on where to capture evidence.                                          |
| Existing cases for the feature                                | The existing scenario and case IDs carry forward. Changed content gets a revision. Expectations that lack a source are flagged for review.                                  |
| “Does the status survive a refresh?”                          | The AI reads the saved comment. If the requirement settles the expected behavior, it adds the assertion and attaches a response to the new revision for a tester to review. |

> Use `ath-case-design` to draft UI cases for Order status lookup V1. Give a source for each expectation and list the separate business questions for API coverage. Leave the drafts for my review.

Captured in Ego on AITestHub 0.1.19. The interface is in Chinese and the project uses sample data.

![Case review with scenarios, case numbers and steps](docs/readme/ui-case-review.png)

Select a scenario on the left, inspect the case in the center, and read comments and responses on the right.

After approval, the local AI and Ego can run the UI plan. For APIs, this Skill hands off business coverage, expectations, and gaps. It can also preserve complete native API content supplied by the user as a handoff draft. The API Regression Skill authors and maintains executable request chains. [UI execution](https://github.com/99Like-wjj/AITestHub-EgoTest-Skill/blob/main/README.en.md) · [API regression](https://github.com/99Like-wjj/AITestHub-ApiTest-Skill/blob/main/README.en.md)

<a id="hosts"></a>

## How a host submits drafts

The built-in AI or a local host uses the authorized project, requirement, and sources it actually read. For programmatic UI submission, the host supplies tool, receipt, and private workspace ports to `CaseDesignWorkflow`. The workflow validates the draft and records its submission. A full module directory uses the platform's native UI import confirmation. A tester approves the case before it can join a UI plan. [Workflow](src/workflow.ts) · [Ports](src/ports.ts)

[Local host](skills/ath-case-design/host-adapters/local.md) · [Platform adapter](skills/ath-case-design/host-adapters/platform.md) · [UI case template](skills/ath-case-design/references/ui-case-writing.md) · [Implicit rules and design experience](skills/ath-case-design/references/implicit-rules.md) · [General-rule capture](skills/ath-case-design/references/general-rule-capture.md) · [Review comments](skills/ath-case-design/references/review.md) · [Official MCP client](https://github.com/99Like-wjj/AITestHub/blob/main/tooling/local-client/README.md)

<a id="maintenance"></a>

## Building and checking the source

Use the tool versions pinned in [package.json](package.json).

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm typecheck
pnpm build
pnpm check:package
```

`pnpm check:package` verifies the built rules. To refresh the content contract, run `node scripts/project-case-content.mjs "<absolute platform source root>" UI` or use `API` for API content. For the UI asset contract, `node scripts/project-asset-contract.mjs "<absolute platform build root>"` selects the operations the Skill uses, their definitions, and receipts. Preserve the original release snapshot and check the source hashes before rebuilding.

Run `pnpm quality:check` before submitting changes. Keep real project materials, credentials, and evidence outside the repository. [Agent instructions](AGENTS.md) · [Contributing](CONTRIBUTING.md) · [Development standards](docs/development/README.md) · [Review checklist](docs/development/review-checklist.md) · [Security](SECURITY.md) · [Publication scope](SOURCE_PUBLICATION.md) · [MIT license](LICENSE)
