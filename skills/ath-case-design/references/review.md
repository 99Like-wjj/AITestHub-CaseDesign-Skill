# 意见与修订

## 独立会议评审

使用测试人员交接的项目及会议 ID，通过官方 MCP 调用 `ath_reviews meeting-handoff`，参数为 `op`、`projectId`、`id`。按返回的用例、意见、基准修订和轮次固定本次交接。测试人员未定稿的草稿和不在交接范围内的会话或用例不进入写入。

同一用例同一基准的多条意见在一份修订中处理。按 [覆盖与资料](references/coverage.md) 的 UI 用例正文要求补足目标用例的前置、参考操作、预期和取证要点。保留仍有效的断言 ID，增加真正独立的断言时给新的 ID。保留无关的场景、依据及断言，不为了回传说明制造空修订。评审建议涉及新增覆盖时另走补充用例流程。

有实际改动时，用 `ath_assets revise` 提交当前用例的确切 `baseRevisionId`、`rowVersion` 和完整正文，保存原命令与实际修订回执。若交接的 `baseChanged` 为真，先读原命令回执确认同一交接确已写成待回应的修订。并发或资料变化导致其他新基准时，保留意见和冲突，交由测试人员按实际修订确认新一轮。写入未知用原 `commandId` 查 `assets.revise`。

每条意见各调用 `ath_reviews meeting-reply`。外层传 `op`、`projectId`、会议 `id`，输入传 `commandId`、`caseId`、`opinionId`、`round`、`baseRevisionId`、实际 `revisionId`、`outcome` 和 `body`。

- `changed` 说明哪个前置、动作或断言改了、修改依据和可核对的差异。
- `retained` 说明原内容满足要求或应保留的依据。
- `unaddressed` 说明未改原因、缺失事实或尚待验证内容。

实际修订使用与这次交接匹配的正式回执。没有写入时，使用仍为当前的原基准回传 `retained` 或 `unaddressed`。多条意见可引用同一已确认的新修订，各项说明独立留存。提交后读回逐条状态。未知用原 `commandId` 查 `reviews.meeting-reply`；某条失败时已成功的说明保持原回执。测试人员在 Web 核对差异、确认解决或补改，并批准确切的当前修订。

## 评审范围内发现覆盖缺口

评审需要新增用例时，先按已有用例、原意见和需求依据确认缺口。复用原场景，或说明真实的独立覆盖后建立新场景。使用本次授权范围内的 `create-scoped-case` 时携带 `supplementOrigin`。填写实际源 `caseId`、`revisionId` 和 `note`。有关联会议时使用实际 `meetingId`。指明对应意见和轮次时传入确切 `opinionId`、`round`。所传来源修订应是该意见或轮次实际记录的基准或回传修订。具体入口和原回执规则见「业务契约与提交」中的原生工具小节。

保存后回报实际新增用例 ID、修订、待评审状态和关联来源。新用例由测试人员在下一次或明确的新评审范围内核对。原会议仍按其记录的用例范围读写。`meeting-reply` 继续针对原 `caseId`、意见和实际对应修订。

## 既有资产意见

逐层用 `ath_reviews/opinions` 读明确 projectId/id/revisionId，检查 currentRevisionId/isCurrentRevision；意见可能来自历史集合、场景或用例。每条原意见 ID 给短说明：改了什么、哪个新增用例回应、尚未处理或所缺资料。不能将待澄清包装成“已解决”，也不自动沉淀永久知识。

`ath_reviews/optimization-notes` 真实 32 输入为 `{op,projectId,id,input:{commandId,targetRevisionId,rowVersion,notes:[{opinionId,sourceOpinionRevisionId,note}]}}`。sourceOpinionRevisionId 明确保留原意见来源；targetRevisionId 是本次处理的目标修订，可以是后续实际写回修订，不移动或删除原意见。跨修订必须来源早于目标、目标为当前修订且携带当前 CAS，服务端最终校验。返回 approvalCreated:false，不等于批准。

草稿说明必须明确 `target:'writtenRevision'|'baseRevision'`，每条携带 sourceOpinionRevisionId 和原 opinionId。writtenRevision 只用于对应节点有实际 revise 的情况：先确认 revise 返回真实新 revisionId，再用它作目标，不能由模型猜 r2 UUID。rowVersion 取最近一次已确认的同资产回执；连续说明也依前条真实回执，不自增猜基准。baseRevision 只给固定原基准写历史说明，不能称它优化了新修订。保留所有已处理/未处理的解释文字；不以改写、漏写未处理项来声称意见已关闭。

写回先产生 pending，当前目标的说明成功后读实际 aiOptimized；两个阶段各存原请求/回执。接受说明回执时核实当前修订/内容不漂移及 approvalCreated:false。旧目标说明不改变当前新修订的 pending。CAS 冲突不自动读取新基准套旧稿，先保留冲突；unknown 仅查原 nested command，不换 ID 重写。真实 32/MCP/模型联调仍须独立验收，本地合成 port 通过不作联通证明。

在 S01 设计和优化流程内，生成、改稿、回复评审意见均不构成批准。用户明确要求发起现有 UI 用例批准时，转到平台正式审批动作：先精确定位当前用例与修订，调用 ath_reviews 的 preview-approve，再用 approve 发起本人确认并读回。将变更范围、确认编号和选择展示在发起操作的 AI 对话里。本地宿主收到用户实际确认或取消的回复后，使用 ath_action_intents 的 reply 提交原提案和回复。人工确认前只说明待确认。新草稿保持旧已审快照可追溯。新资料版本按其自身范围核定批准。既有上层待审问题随适用条件继续提供依据。
