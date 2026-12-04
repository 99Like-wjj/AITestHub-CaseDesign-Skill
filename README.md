# AITestHub 用例设计 Skill

[English](README.en.md) · [AITestHub 平台](https://github.com/99Like-wjj/AITestHub) · [Skill 使用入口](skills/ath-case-design/SKILL.md)

[从需求写用例](#quick-start) · [宿主接入](#hosts) · [源码维护](#maintenance)

给 `ath-case-design` 一份需求、原型或已有用例，它会整理出要验证的业务规则、可独立判断的预期和需要补问的问题。UI 用例的草稿、评审意见和修改说明都跟着同一条用例走，测试人员可以在平台直接比较修订。

<a id="quick-start"></a>

## 从一句规则写到可评审的断言

假设需求原文是“已支付订单在列表和详情中都显示已支付”。UI 用例应检查同一订单在两处显示的状态。接口是否返回某个字段，要另从接口资料中找依据。

把能独立判定的业务规则写成独立目标。交稿前逐个用样本核对边界值、角色、初态和动作顺序，检查预期能否从需求推导。缺少账号、数据或执行条件时，在对应目标下写清缺口，保留完整的业务预期。

| 交给 AI 的材料或意见                | 交回给评审人的内容                                                                                    |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 需求 V1、订单原型、已确认的状态规则 | 一个“查询我的订单”场景，列出前置条件、参考操作、业务断言及各自的取证位置。                            |
| 已有同类用例                        | 沿用已有场景和用例编号。需要变更的内容保存为新修订，缺少依据的预期单列。                              |
| “刷新后状态是否还一致？”            | AI 读取已保存意见。如果需求能确定预期，就补充刷新后的断言，并把处理说明关联到新修订，交测试人员复审。 |

> 用 `ath-case-design` 根据订单状态查询 V1 起草 UI 用例。请注明每条预期的依据，另列 API 需要覆盖的业务问题。先交给我评审。

![订单用例工作台显示刷新后的状态断言、取证参考和对评审建议的处理说明](docs/readme/ui-case-review.png)

图中是本地平台界面和合成订单资料。左侧选场景，中间核对用例，右侧查看建议和回复。

批准后，可把 UI 计划交给本地 AI 和 Ego 执行。API 设计在这里产出业务覆盖、预期和资料缺口。已有完整的原生 API 内容也可保留为交接草稿，请求链的生成和维护由接口回归 Skill 承接。[UI 执行](https://github.com/99Like-wjj/AITestHub-EgoTest-Skill) · [API 回归](https://github.com/99Like-wjj/AITestHub-ApiTest-Skill)

<a id="hosts"></a>

## 宿主怎样提交草稿

平台 AI 或本地 AI 宿主使用已授权的项目、需求和实际读过的资料。宿主要程序化提交 UI 草稿，需给 `CaseDesignWorkflow` 提供工具、回执和私有工作区端口。它校验草稿并保存提交记录，有完整模块目录时走平台的 UI 导入确认。用例批准和实际测试是后续的独立操作。[工作流实现](src/workflow.ts) · [端口定义](src/ports.ts)

[本地接入](skills/ath-case-design/host-adapters/local.md) · [平台接入](skills/ath-case-design/host-adapters/platform.md) · [UI 用例写作模板](skills/ath-case-design/references/ui-case-writing.md) · [评审意见处理](skills/ath-case-design/references/review.md) · [官方 MCP 客户端](https://github.com/99Like-wjj/AITestHub/blob/main/tooling/local-client/README.md)

<a id="maintenance"></a>

## 从源码构建与验证

使用 [package.json](package.json) 锁定的工具版本。

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm typecheck
pnpm build
pnpm check:package
```

`pnpm check:package` 核对构建后的规则。维护契约时，用 `node scripts/project-case-content.mjs "<absolute platform source root>" UI` 或 `API` 重新生成对应内容。维护 UI 资产契约时，用 `node scripts/project-asset-contract.mjs "<absolute platform build root>"` 提取实际使用的资产操作、定义和回执。保留原发行快照，核对来源摘要后重建。

提交前运行 `pnpm quality:check`。真实资料、凭据和测试证据保存在仓库外。[协作约定](AGENTS.md) · [贡献指南](CONTRIBUTING.md) · [开发规范](docs/development/README.md) · [审查清单](docs/development/review-checklist.md) · [安全说明](SECURITY.md) · [源码发布范围](SOURCE_PUBLICATION.md) · [MIT 许可](LICENSE)
