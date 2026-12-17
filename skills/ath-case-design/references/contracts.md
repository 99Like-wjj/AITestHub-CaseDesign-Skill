# 业务契约与提交

发布包保留 `ath.contracts.v1`、`ath.asset-changes.v1` 及原固定 helper 结构快照。使用实际宿主发现的官方 MCP 工具和当前 Schema。宿主工具命名由 adapter 映射，授权和校验由平台处理。

## UI 用例原生工具

适用于宿主实际开放并识别下列 `ath_assets` 操作时。`projectId` 在外层。按 `requirementId` 读取唯一当前资料，将实际读取的快照 ID 记为草稿的 `requirementVersionId`，与需求 ID 一起保存。同一需求可继续保存新版资料。资产结构归属沿用稳定 ID，用例编写依据按实际读取的快照记录。

- `list-coverage-checkpoints` 读取已确认验收点。核对返回的 `id`、`rowVersion`、`scenarioId`、`source` 和 `caseIds`。依据和关联的确认需要分别成立。
- `save-coverage-checkpoint` 仅用于经明确确认的验收点及关联。`input` 包含 `commandId`、目标类型和版本、`title`、`source`、`scenarioId`（无场景时为 null）和 `caseIds`。更新携带原 `checkpointId` 及当前 `rowVersion`。按实际回执报告变更。
- `create-scoped-case` 提交当前需求内的待评审用例。`input` 包含 `commandId`、`kind`、`requirementId`、作为依据的 `requirementVersionId`、`scenario` 和完整 `content`。复用场景时提交真实 `scenarioId`。选择新增场景时提交 `title`、`objective`、`sharedPreconditions`、`basisRefs`，存在多个历史归属时按明确选择传 `setId`。平台绑定真实场景。首条成功保存时如缺底层归属，平台在同一事务建立默认归属、场景和用例。由同一命令中的 `checkpoint:{id,rowVersion}` 建立确切已确认验收点关联。UI 评审补充的新用例可携带 `supplementOrigin`，字段和语义见「意见与修订」中的覆盖缺口小节。

使用 `ath_assets/directory` 读取所选需求版本和类型的模块关系。已有模块时，新场景带真实 `moduleId`。首次为多个模块建立 UI 目录时，原生草稿提供 `modules: [{id,title}]` 及所有相应的 `scenarios[].moduleId`，至少两个非空模块。使用 `import-preview` 确定场景映射与用例，按确认返回的范围调用 `import-ui`，再用原回执查证正式场景。由平台把草稿本地引用映射到已保存 ID。已有场景归组调整走 `directory-preview` 和 `save-directory`，用完整场景分配和原预览摘要。单模块省略模块字段。

新建或修订 UI 正文沿用 `title`、`testPoint`、`preconditions`、`steps`、`expected`、`basisRefs`，并填写 `assertions`。每条断言包含用例内稳定、唯一的 `id`、可判断的 `expected` 和说明要验证哪些事实的 `evidenceHint`。断言有 1–100 条，ID 最长 200 字符，预期最长 10,000 字符，取证要点最长 2,000 字符。整体预期概括主要效果，逐步预期在对理解有帮助时填写。原生范围新建由平台绑定父项，修订的完整内容带原 `scenarioId`。旧正文可能没有 `assertions` 或 `evidenceHint`，按原记录读取和比较，不补写历史快照。

固定本次真实命令、payload 与目标范围后提交。未知时使用 `ath_operation_status/get` 查询原 `assets.create-scoped-case` 或 `assets.coverage-checkpoint-save` 的同一 `commandId`。所需操作缺失时保留草稿。已有兼容工具可维护明确的已有资产，原子首写、验收点关联和结构化补充来源仍等待可用的对应能力。编译 helper 沿原固定结构快照工作，新增原生操作由当前宿主调用。

## UI 确定性 helper

- `ath_assets/list` 按 `requirementId` 查需求下的关联资产。精确追溯时使用原 `requirementVersionId`。
- `ath_assets/get`：`{op:'get',projectId,id}`，读取 asset 及修订。
- `create-set` 写入需求 ID 和读取的资料快照，结构归属以平台回执为准。
- `create-scenario` 使用父测试集真实 ID 和其结构归属 `content.requirementVersionId`，另传 `basisRequirementVersionId` 记录生成依据。
- `create-case` 使用真实 `scenarioId`、`basisRequirementVersionId` 和完整正文。steps 按业务顺序，每步包含非空 action，以及可选的 expected。历史读取可能没有 steps，正式写入新建或修订时须提供。
- `revise` 使用原 `baseRevisionId`、`rowVersion`、本次 `basisRequirementVersionId` 和正文，生成不可变新修订。
- `submit`：input 为 ath.asset-changes.v1，submissionId、kind、projectId、requirementVersionId、mode、operations、baseRevisionMap；逐项 accepted/rejected，absenceDeletes:false。

UI helper 沿 `create-set` → `create-scenario` → `create-case` 顺序写入，子项使用实际父项回执。修改保留真实 ID 和原 revision/rowVersion。helper 使用 `ath.case-design.draft.v2` 和 `ath.case-design.outbox.v2`，UI 投影校验当前断言内容及资产回执。

## 项目级 API 交接

API 草稿有两种形式。`readiness:'proposal'` 保留业务测试点、预期、依据及非空 `missing`。`readiness:'providedExecutable'` 带用户提供的完整 `providedContent` 和 `sourceDescription`，按平台拥有的 `ath.api-case.v2` 结构校验。可以只提供项目和用例。需要场景时保留实际 `scenarioId`，独立用例保留 null。已有的接口、用例来源、编排节点及修订保持原值。 已确认的共享脚本以 `type:'sharedScript'`、`scriptId` 和 `scriptRevisionId` 引用本项目的固定修订。编排来源凭证由平台执行时生成。

API 草稿固化在 outbox 原稿，记录原场景 ID 或 null、来源说明和规范 JSON 摘要。摘要仅用于交接核对，文件原字节及读取权限以实际平台资料为准。API 交接项进入 deferred 列表，交给接口回归 Skill 使用当前项目级工具完成。它会先读 `ath_api_catalog` 或 `ath_api_automation` 中实际有权且对应修订的资料，再按明确授权保存；平台仍校验访问权限、结构、业务条件和回归资格。Multipart 部件使用已登记文件的稳定引用。

两个内容投影由开发脚本从平台契约生成，随包提供来源摘要。运行时按实际宿主工具目录调用业务能力。JSON Schema 结构校验之外，平台检查真实引用、并发基准、步骤与清理语义。秘密拒绝由宿主在落盘及发送前执行。

## 草稿序号、正式编号与回读

1. 同一份 UI 草稿按用例顺序给人展示“草稿序号 001、002…”。本地 `localId` 只标识这一份草稿内的对象。多份同名、同序号的草稿分别列出，禁止把草稿序号填进平台正式编号或据此去重。
2. 通过 `ath_assets/import-ui` 导入时，以原命令回执的 `packageIndex`、`sceneLocalId`、`caseLocalId` 确认对应行。只给 `accepted` 项显示 `caseNumber`。保留每条 `rejected` 的原因，修正时只处理需补充的行。原操作结果未知时先核对原操作，不为取号重发。
3. 普通创建、引用、修订以及旧回执缺少编号时，汇总已核对回执中的资产身份，使用当前宿主提供的 `ath_business_numbers` 只读查询。请求只传 `references` 数组，每批至多 2000 个真实标识。严格按返回的 `id` 关联，不能按返回顺序或同名猜测。用 `code` 展示正式编号，用 `reference` 交接跨范围引用。工具不可用、缺少权限或未返回时，保留已受理状态并标记“编号待查询”。原命令状态未知的行仍显示“待核对原回执”。不得向用户回显内部 ID 或截短片段。
4. 评审清单列出项目、需求、正式编号、修订和名称。需求内用例共用一套编号，不同需求可各有 `UI-001`。同一资产修订不换号，新建副本另取号。清单数量按实际条目统计。补充、再次编辑或执行交接时仍按原身份和修订检查范围、权限与并发基准。

## 提交状态与回执

已有草稿节点的 existing 必须带 action:reference/revise。reference 只 GET 并核对原 revision/rowVersion/内容与归属，不为整理子用例无谓改写父级；revise 才写新修订。修改父级可能令子项评审/行基准变化，应读取实际新上下文并比较，不让工具自动把新基准套到旧草稿。UI 内容的未知字段严格拒绝，不先丢字段再提交。

先把草稿、固定提交标识、payload 和 dispatching 状态写入库外 outbox，随后仅发一次。回执验证项目、kind、稳定需求、实际生成依据、层级和对象 ID；读实际 reviewState。回执 `requirementBasis.warning` 为 `REQUIREMENT_BASIS_DIFFERS_FROM_CURRENT` 时，用例已经保存。报出实际编写依据和当前资料版本，供测试人员核对。已完成项不重复提交。局部失败分别报告。

任何断线、未知、非法回执或进程崩溃留下的 dispatching 只允许 `ath_operation_status/get`：`{op:'get',operation:'assets.create-case'或实际operation,key:原commandId}`。`submission` op 是结果提交，不用来查询资产。查不到并不能证明未发，仍 unknown；不换 key 或自动重试。真正收到原结果并核对后才恢复后续。取消仅阻止未发项，不声称回滚已完成写。

文件字节不进 MCP/model；已配置安全传输通道时使用正式文件登记和完整 PUT 验证。库里不保存 Key、Cookie、Token、内部业务运行资料。本项目 WorkspacePort 只保存业务草稿/outbox，不接管平台文件上传或身份认证。
