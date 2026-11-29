# AITestHub 用例设计 Skill

**从需求、原型和项目规则出发，生成有依据、可评审的测试点与用例草稿。**

`ath-case-design` · [AITestHub](https://github.com/99Like-wjj/AITestHub) · [English](README.en.md) · [Skill 使用入口](skills/ath-case-design/SKILL.md)

[快速上手](#quick-start) · [宿主与使用边界](#hosts) · [源码验证与维护](#maintenance)

<a id="quick-start"></a>

## 快速上手

1. **明确目标**：在 AITestHub 中确认项目、需求版本或已授权的项目级 API 资料，并明确 UI / API 范围。
2. **生成草稿**：用 `ath-case-design` 设计覆盖，保留需求依据、业务断言、取证要点和待确认问题。也可整理既有用例或回应评审意见。
3. **进入平台评审**：在平台核对 UI 草稿并评审。API 业务提案或完整原生内容草稿交给 [API Test](https://github.com/99Like-wjj/AITestHub-ApiTest-Skill) 继续完善。

> 可以这样对 AI 说：用 `ath-case-design` 为示例项目的登录需求 V1 设计 UI 测试点和用例草稿，标出断言依据和取证要点，先评审，不执行。

确认计划后，已批准的 Web UI 测试交给 [Ego UI Test](https://github.com/99Like-wjj/AITestHub-EgoTest-Skill) 在本地执行。

<a id="hosts"></a>

## 宿主与使用边界

Skill 设计覆盖，不执行测试或自行批准。确定性工具校验和提交草稿，业务判断由 AI 提出，人工评审在平台完成。

需要程序化提交时，由宿主调用 [CaseDesignWorkflow](src/workflow.ts)，注入 [Tool / Result / Workspace 端口](src/ports.ts)。该入口校验并保存草稿账本，确定性提交仅支持 UI；有完整模块目录的 UI 草稿走原生导入确认，API 留作交接草稿。构建后按宿主适配说明接入；只复制入口文件不会提供这些端口。

[本地宿主](skills/ath-case-design/host-adapters/local.md) · [平台适配](skills/ath-case-design/host-adapters/platform.md) · [UI 用例模板](skills/ath-case-design/references/ui-case-writing.md) · [官方 MCP 客户端文档](https://github.com/99Like-wjj/AITestHub/blob/main/tooling/local-client/README.md)

<a id="maintenance"></a>

## 源码验证与维护

使用 [package.json](package.json) 锁定的工具版本和仓库锁文件。下面是源码维护命令，不是宿主安装命令。

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm typecheck
pnpm build
pnpm check:package
```

`pnpm check:package` 核对构建后的规则内容，不生成或安装分发包。

更新契约时，使用 `node scripts/project-case-content.mjs "<absolute platform source root>" UI`（或 `API`）重新生成对应投影，保留原发布工具快照。更新 UI 资产契约时，运行 `node scripts/project-asset-contract.mjs "<absolute platform build root>"`；它选取 helper 使用的五项资产操作、引用定义及资产回执。核对来源摘要后重建并检查包。

修改前请阅读 [AGENTS.md](AGENTS.md)、[贡献指南](CONTRIBUTING.md)、[开发规范](docs/development/README.md)和 [审查清单](docs/development/review-checklist.md)。提交前运行 `pnpm quality:check`。源码检查不代替真实宿主、权限或业务验收。

真实资料、凭据、运行证据和私有测试不进入公开源码。

[安全说明](SECURITY.md) · [源码发布范围](SOURCE_PUBLICATION.md) · [MIT](LICENSE)
