# 本地宿主适配

优先宿主已经配置且授权的 AITestHub 官方 MCP，运行时发现实际工具/Schema。凭据由宿主管理，不读 Key 文件、不要求贴到聊天、不在草稿/命令参数保存。不同客户端工具前缀可映射到相同真实 ath_* 名称，不能映射到任意 URL。

不需要安装本库就可按共享规则调用原生工具，但必须自行持久保存原稿/标识/原回执并遵守未知写规则。需要确定性协作时，由协调者注入 ToolPort.callTool，保留官方 SDK 原 CallToolResult envelope；本库不含鉴权、HTTP SDK、MRTR或网络重试。

本地 helper 的正式提交范围为 UI。API 提案及通过新契约检查的用户提供内容交接口回归 Skill。交接时按官方 MCP 实际工具目录检查 `ath_api_catalog` 和 `ath_api_automation`，保留来源和修订。

UI 预览可调用 `previewUiCases`。确定性 helper 的 `submitForReview` 和 `recoverForReview` 在提交或按原操作恢复后生成评审清单。再次查看使用 `readCaseChecklist`。使用平台导入时将原草稿和经宿主核实的原回执交给 `importChecklist`。不安装 helper 时，按[正式编号与回读规则](../references/contracts.md)使用官方 MCP 完成同样的只读查询。

WorkspacePort 用于库外受控目录保存 JSON 草稿/outbox，withExclusive 必须跨进程互斥，writeTextAtomic 必须在同目录原子替换。Node adapter 不跟随符号链接；异常退出遗留锁必须核实进程状态后由协调者处置，本库不自动抢锁再发请求。不要把运行目录指向此 repo、Skill 安装目录或参考 Skill。

没有可靠人机确认交互就保持等待，不能自动填 true。文件读取/登录原型所需浏览器由当前宿主权限控制；设计 Skill 不启动 Ego 或执行测试。接口/鉴权/安装未实测必须注明。

需要将通用规则沉淀到项目知识时，按[通用规则沉淀](../references/general-rule-capture.md)使用宿主已配置的官方 AITestHub MCP 实际提供的 `ath_knowledge` / `ath_knowledge_changes` 工具；先查目标子库和重复项，用户确认后再写。没有工具或写权限时保留候选并说明未保存，不另造 HTTP/鉴权或本地知识服务。
