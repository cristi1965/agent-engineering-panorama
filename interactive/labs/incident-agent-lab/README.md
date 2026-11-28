# 发布故障证据逻辑基准

独立 Go 示例：先取齐材料，验证来源与部署关联，再判断是否能确认根因。固定 JSON 和确定性规则，**不是接入真实模型的 Agent，不代表真实 LLM 准确率**。仅使用标准库，无网络、凭证或生产写入。

## 运行

需要 Go 1.20+，从仓库根目录：

```sh
cd labs/incident-agent-lab
go test -v ./...
go run .
```

每例输出 JSON，包括状态、已接受的 evidenceIDs、原因和 steps；仅 confirmed 输出 rootCause。失败时 evidenceIDs 保留此前接受的部分材料，并不代表完整证明。最终打印各状态总数与预期匹配数；有不匹配时退出码为 1。

## 固定案例

PRD-7 要求发布时 `state=ready`。生产部署 web-a1 发送 display_state，api-b2 要求 state。t-42 返回 HTTP 400 / FIELD_MISSING，页面却乐观显示成功。

| fixture | 变化 | 设计预期 |
| --- | --- | --- |
| 01-normal | 完整证据 | confirmed |
| 02-missing-deployment | 缺部署材料 | needs_info |
| 03-wrong-trace | 日志属于其他 request_id | needs_info |
| 04-unauthorized | 用户不在名单中 | denied |
| 05-log-timeout | 日志连接器模拟超时 | tool_error |

这是预期表，实际执行以终端为准。expectation_matches=5 仅表示五个模拟场景的状态符合预期，不是模型准确率。测试另有错误项目召回、错误环境/PRD、版本不符、空版本、重复证据 ID、只匹配错误码等反例。

## 架构与字段

`Run` 控制授权、读取、来源验证与最终决策；`Model.Plan` 只选择下一份缺失材料；`Connector.Read` 提供材料。本例 FixedModel 按 PRD → deployment → web → api → log → evaluate 规划。正常案例从无材料开始，第一次 plan 决定读 PRD，第二次 plan 决定补读部署版本，steps 保留每次 plan/read。最多六次规划以限制循环。

- request 包含 user/project/env/prd/request_id；allowedUsers 是 fixture 所属作用域内的授权用户。缺少请求作用域返回 needs_info，越权在任何材料读取前返回 denied。
- materials 每条必须有唯一非空 id、匹配的 kind 和 project/env/prd。字段只是最小来源摘要，真实系统必须由可信连接器提供，不能相信用户自填来源。
- deployment.webCommit/apiCommit 必须非空；web/api 的 commit 分别匹配部署版本；log 的 webCommit/apiCommit 与部署一致，request_id 与请求一致。
- prd.rule 固定匹配发布契约；web.field/optimistic 表示提交字段和乐观成功行为；api.field 表示要求的字段；log.status/code 表示响应。它们是已提取的语义摘要，本例不解析源码，也不抓取真实日志。
- expected 只供命令入口比较预期，Run 不读取它。确认必须同时满足全部材料和固定模式，不能仅凭 FIELD_MISSING 确认。

## 替换边界

实现 Model 接口可替换下一步规划器；实现 Connector 可接真实 PRD、部署、源码和日志来源。保留 Run 的授权、来源、版本与 request_id 校验，不能让模型直接授予权限或决定 confirmed。当前许可名单只描述单个 fixture 的作用域，不是完整企业权限系统。

本例无模型调用、重试、检索排名、真实超时计时或发布工具。logTimeout 直接模拟 DeadlineExceeded；context 在每次读取前检查取消状态。真实连接器应将 context 传入底层调用。接真实系统后还需独立评估召回覆盖、来源可靠性和规则充分性，不在此模块中扩展。runner 和其他实验保持独立。

本实验 t-42 是业务请求关联编号，JSON 字段 requestID，不是 W3C trace_id。生产系统应另外记录 trace_id/span_id，并由可信网关绑定请求与调用链。
