# 意见与修订

按项目、需求、正式用例编号和修订定位。评审结果沿用平台分配的编号，缺失时按[资产契约](contracts.md)查原受理结果。草稿序号只用于尚未受理的用例预览。

## 按需求处理已保存的建议

用户要求处理一个需求的已保存评审建议时，使用 `ath_reviews` 的 `pending-suggestions`，传入 `projectId` 和 `requirementId`。返回每条用例的当前修订、行版本，以及尚待处理的建议和来源修订。按用户选定的范围处理。同一用例同一基准的多条建议合在一份修订中。

1. 通过 `ath_assets get` 核对用例、当前修订、行版本和场景。必要时通过 `ath_reviews opinions` 读取明确的历史修订。依据 [覆盖与资料](coverage.md) 保留仍适用的断言 ID、前置和业务预期。
2. 有实际修改时用 `ath_assets revise` 提交完整正文、确切 `baseRevisionId` 和 `rowVersion`，记录原命令和实际新修订回执。并发变化时保留当前建议，重新核对目标与依据。
3. 用 `ath_reviews optimization-notes` 将每条已处理建议关联到实际写回的当前修订。输入携带 `commandId`、`targetRevisionId`、回执中的最新 `rowVersion`，以及每条 `opinionId`、`sourceOpinionRevisionId`、`note`。处理说明指出哪个预期、前置、步骤或断言变了及依据。仍缺事实或没有实际修改的建议留在待处理清单，并说明原因。
4. 读回该用例与待处理清单，按实际修订和未完成事项汇报。处理说明回执的 `approvalCreated` 为 `false`。用户在工作台查看差异后批准当前修订或保存下一条建议。

写入结果未知时按原 `commandId` 查询 `assets.revise` 或 `reviews.optimization-notes`。草稿的 `target:'writtenRevision'` 绑定实际写回的新修订，`target:'baseRevision'` 用于原基准上的说明。已关联的原意见、历史记录及批准快照均可追溯。

## 单独处理用户明确提出的动作

用户要求新增覆盖时，按实际依据复用相关场景。使用 `create-scoped-case` 新建待评审用例，可通过 `supplementOrigin` 记录同一需求版本中的源 `caseId`、`revisionId` 和 `note`。

用户明确要求发起现有 UI 用例批准时，精确定位对象，使用 `ath_reviews preview-approve` 固定当前修订，再用 `approve` 发起本人确认。展示可读的变更范围，在原对话等待确认或取消。本地宿主用 `ath_action_intents reply` 转交用户实际回复。执行结果以原回执为准。
