# 业务契约与提交

发布包保留 `ath.contracts.v1`、`ath.asset-changes.v1` 及原固定 helper 结构快照。使用实际宿主发现的官方 MCP 工具和当前 Schema。宿主工具命名由 adapter 映射，授权和校验由平台处理。

## 当前宿主原生工具

适用于宿主实际开放并识别下列 `ath_assets` 操作时。`projectId` 始终写在外层。`input` 的 `kind` 与 `requirementVersionId` 来自已明确的目标范围。

- `list-coverage-checkpoints` 读取已确认验收点。核对返回的 `id`、`rowVersion`、`scenarioId`、`source` 和 `caseIds`。依据和关联的确认需要分别成立。
- `save-coverage-checkpoint` 仅用于经明确确认的验收点及关联。`input` 包含 `commandId`、目标类型和版本、`title`、`source`、`scenarioId`（无场景时为 null）和 `caseIds`。更新携带原 `checkpointId` 及当前 `rowVersion`。按实际回执报告变更。
- `create-scoped-case` 提交当前范围内的待评审用例。`input` 包含 `commandId`、`kind`、`requirementVersionId`、`scenario` 和完整 `content`。复用场景时提交真实 `scenarioId`。选择新增场景时提交 `title`、`objective`、`sharedPreconditions`、`basisRefs`，存在多个历史归属时按明确选择传 `setId`。平台绑定真实场景。首条成功保存时如缺底层归属，平台在同一事务建立默认归属、场景和用例。由同一命令中的 `checkpoint:{id,rowVersion}` 建立确切已确认验收点关联。UI 评审补充的新用例可携带 `supplementOrigin`，字段和语义见「意见与修订」中的覆盖缺口小节。

新建或修订 UI 正文沿用 `title`、`testPoint`、`preconditions`、`steps`、`expected`、`basisRefs`，并填写 `assertions`。每条断言包含用例内稳定、唯一的 `id`、可判断的 `expected` 和说明要验证哪些事实的 `evidenceHint`。断言有 1–100 条，ID 最长 200 字符，预期最长 10,000 字符，取证要点最长 2,000 字符。整体预期概括主要效果，逐步预期在对理解有帮助时填写。原生范围新建由平台绑定父项，修订的完整内容带原 `scenarioId`。旧正文可能没有 `assertions` 或 `evidenceHint`，按原记录读取和比较，不补写历史快照。

固定本次真实命令、payload 与目标范围后提交。未知时使用 `ath_operation_status/get` 查询原 `assets.create-scoped-case` 或 `assets.coverage-checkpoint-save` 的同一 `commandId`。所需操作缺失时保留草稿。已有兼容工具可维护明确的已有资产，原子首写、验收点关联和结构化补充来源仍等待可用的对应能力。编译 helper 沿原固定结构快照工作，新增原生操作由当前宿主调用。

## 兼容工具与确定性 helper

- `ath_assets/list`：`{op:'list',projectId,input:{kind,requirementVersionId?,setId?,includeRemoved?,includeArchivedRequirements?}}`。
- `ath_assets/get`：`{op:'get',projectId,id}`，读取 asset 及修订。
- `create-set`：`{op,projectId,input:{commandId,kind,requirementVersionId,content:{title,basisRefs}}}`。
- `create-scenario`：input 有 commandId/setId/content；content 含 kind/requirementVersionId/setId/title/objective/sharedPreconditions/basisRefs。
- `create-case`：input 有 commandId/scenarioId/content；UI content 使用上述完整 UI 正文和原 `scenarioId`。steps 按业务顺序，每步包含非空 action，以及可选的 expected。历史读取可能没有 steps，正式写入新建或修订时须提供。
- `revise`：`{op:'revise',projectId,id,input:{commandId,baseRevisionId,rowVersion,content}}`，生成不可变新修订。
- `submit`：input 为 ath.asset-changes.v1，submissionId、kind、projectId、requirementVersionId、mode、operations、baseRevisionMap；逐项 accepted/rejected，absenceDeletes:false。

确定性 helper 沿明示的 `create-set` → `create-scenario` → `create-case` 顺序处理原契约及其 outbox，子项使用实际回执父 ID。严格 UUID 字段使用真实身份，保持原平台授权。修改保留真实 ID 和原 revision/rowVersion。API 内容必须符合固定官方 Schema，缺资料只能 proposal。

确定性 helper 使用 `ath.case-design.draft.v2` 和 `ath.case-design.outbox.v2`。旧格式的未结束任务按其原包与账本查询原回执。API 草稿二选一：`readiness:'proposal'` 保留业务字段和非空 missing；或 `readiness:'providedExecutable'`，带完整 `providedContent`、`sourceDescription` 和显式 `parentMapping:'selectedScenario'`。providedContent 必须包含原 scenarioId、dslVersion、variables、steps、cleanup 及官方要求字段。仅真实父回执 scenarioId 替换进入待审写入，其余完整保留；sourceScenarioId、来源说明和规范 JSON 摘要另存 outbox.apiSources。该摘要不是用户原文件字节 hash，也不是外发许可证明。空 assertions 是可保存的草稿，不擅自加 status200；服务端执行资格和批准另判。

UI 和 API 内容的当前投影从平台拥有的定义生成。UI 投影校验固定 helper 中的当前断言内容及资产回执。API 投影校验用户提供的完整内容、兼容写入口及资产回执。Multipart 文件部件只使用已登记文件的稳定引用；保持提供的请求部件与清理配置，不代跑请求。平台继续核对文件归属和读取权限。

结构快照由 hash 校验的开发导入器从 `4fd2daf7-e5e4-493d-90ac-53ad642cc09e` 复制，包含真实 apiCaseContentSchema。运行时不跨仓 import、不动态拉 Schema；不运行用户提供的 SQL/script/URL。JSON Schema 结构不能取代服务端 refine/权限/CAS；本地另核 stepId/cleanupStepId 唯一。秘密拒绝由宿主 ResultPort 在落盘/发送前执行，不把秘密藏进 DSL。

已有草稿节点的 existing 必须带 action:reference/revise。reference 只 GET 并核对原 revision/rowVersion/内容与归属，不为整理子用例无谓改写父级；revise 才写新修订。修改父级可能令子项评审/行基准变化，应读取实际新上下文并比较，不让工具自动把新基准套到旧草稿。UI 内容的未知字段严格拒绝，不先丢字段再提交。

先把版本化草稿、固定提交标识、payload 和 dispatching 状态写入库外 outbox，随后仅发一次。回执验证项目、kind、需求版本、层级和对象 ID；读实际 reviewState，不推断成功。已完成项不重复提交；局部失败不伪装全成。

任何断线、未知、非法回执或进程崩溃留下的 dispatching 只允许 `ath_operation_status/get`：`{op:'get',operation:'assets.create-case'或实际operation,key:原commandId}`。`submission` op 是结果提交，不用来查询资产。查不到并不能证明未发，仍 unknown；不换 key 或自动重试。真正收到原结果并核对后才恢复后续。取消仅阻止未发项，不声称回滚已完成写。

文件字节不进 MCP/model；已配置安全传输通道时使用正式文件登记和完整 PUT 验证。库里不保存 Key、Cookie、Token、内部业务运行资料。本项目 WorkspacePort 只保存业务草稿/outbox，不接管平台文件上传或身份认证。
