# spacex 平台：底层机制与教材位置

spacex 为本书业务化名，与 SpaceX 公司无关。对照依据为 2026-12-03 对客户端 2.6.6 的静态核查和用户提供的浏览器操作截图。这里记录客户端可见实现，不代表真实服务已逐项验收。示例契约、SQL 和故障注入均为本书原创讲解。

| 对应功能 | 原有覆盖 | 本轮补充 | 位置 |
|---|---|---|---|
| 定时任务 | 有批处理和调度概念，缺持久定时执行 | 任务/执行实例分离、唯一约束、时区、休眠补跑、revision、授权重检 | supplement-agent-module-orchestration / spacex-schedule |
| 执行权 | 已有租约与 fencing | 单调时钟、心跳耗时、安全余量、撤权停止与迟到写入 | chapter-19 / spacex-lease |
| 代码图谱 | 已区分源码关系和 trace，缺图谱实现 | 节点与边、版本、增量索引、缺边、工作区隔离、暂停降级 | supplement-agent-module-context / spacex-graph |
| 上下文溢出恢复 | 已有压缩范围、版本并发与权限保护 | 溢出分类、单次恢复、等待压缩完成、取消与原线程续跑 | chapter-20 / spacex-compact |
| 未完成会话 | 已有持久任务和副作用对账 | 待完成轮次清单、writer 与 turn、重启核对 | chapter-19 / spacex-pending |
| 插件操作 | 已有工具幂等与 unknown 状态 | 请求号绑定命令、并发抢占、原子结果、无回执窗口 | supplement-agent-module-tools / spacex-plugin |
| 企业连接器 | 已有授权与凭证轮换 | 平台登录/业务授权/本次工具执行三层，启停与撤权 | chapter-21 / spacex-connector |
| 跨设备开发 | 缺源码恢复过程 | 快照、副本、归档路径边界、重建依赖、不复制凭证 | supplement-agent-module-release / spacex-source |
| 发布 | 已有版本兼容与数据回退 | 分阶段状态、健康检查、入口切换、失败回执与停服清理 | supplement-agent-module-release / spacex-publish |
| 费用 | 已有预算和断流对账 | 调用明细、汇总、缓存统计口径、部门归属、重复回执 | supplement-agent-module-gateway / spacex-usage |
| Computer Use 操作 | 已有自动化工具概念，缺独立循环 | 观察—定位—执行—核对；DOM 与视觉；动作契约 | supplement-agent-module-tools / spacex-computer-loop |
| Computer Use 权限 | 已有通用权限，缺桌面边界 | 来源、观察代次、独占控制、接管、敏感画面和系统权限 | chapter-21 / spacex-computer-control |
| Computer Use 验收 | 已有故障用例，缺界面操作矩阵 | 过期坐标、遮挡、焦点、提交断网、真实结果核对 | supplement-agent-module-questions / spacex-computer-eval |

## 证据索引

本地核查主进程 `out/main/index.js`：定时任务 16409、工具契约 16742；租约 10553；图谱 17957/18383；溢出恢复 11514；待完成轮次 14393；插件日志 17437；连接器 17245；源码仓库 8209、导入 8560、预览 11385；用量 12090/30655；浏览器 4090/4421；ComputerSession 6712；来源与输入 4990 起、元素遮挡检查 4335 起。应用发布阶段来自 renderer 的 AppBuilderView。

核查原始记录保存在本机私有工作目录；原安装包源码和内部地址未加入本仓库。

## 构建修复

本轮重建发现旧版 plain-language 层无法识别已改写的 chapter-7 验收文字。已用现有逐字 before/after 映射恢复匹配，不按选项位置猜答案。重建前后对话、题目、代码练习和 runner 文件摘要一致。

## 文档与关系图谱追加核查

依据为用户提供的两张界面截图。以下功能入口可以确认，后台算法、存储和执行效果未验证。教材以订单案例讲机制，不把截图中的作业业务混作研发 Agent 的主项目。

| 功能 | 新增内容 | 教材位置 |
|---|---|---|
| 业务关系图谱 | 实体类型、条件边、来源、版本、冲突与权限 | supplement-agent-module-context / spacex-business-graph |
| 查找关系路径 | 实体定位、有限扩展、路径方向、引用核对；区分连通和因果 | supplement-agent-module-context / spacex-graph-query |
| 文档状态流程 | 状态、时间、锁、展示标记分开；事务、并发与事件 | supplement-agent-module-orchestration / spacex-document-state |
| 当前文档 Agent | 当前范围、引用版本、图源、讨论与正式规则 | supplement-agent-module-context / spacex-document-assistant |

总计 17 节平台机制内容，原有单元和练习数量不变。
