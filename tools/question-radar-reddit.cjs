// Discovery evidence, not authoritative technical claims or verified production statistics.
module.exports={sources:[
['R01','怎样调试生产中的复杂 LangGraph Agent','https://www.reddit.com/r/LangChain/comments/1p6rna2/how_do_you_actually_debug_complex_langgraph/','状态变化、分支与循环定位','已打开正文；个人调试困境；评论工具评价不作为结论'],
['R02','Agent 循环为何不断增加费用','https://www.reddit.com/r/AI_Agents/comments/1v81dzc/agent_loops_get_expensive_because_every_call_pays/','历史重复计费、预算与重复调用','已打开正文；算例明确是假设，不采用费用倍率'],
['R03','长任务记忆过期与互相矛盾怎么办','https://www.reddit.com/r/AI_Agents/comments/1w2qo30/longrunning_ai_agents_dont_run_out_of_context/','旧事实重新召回、纠错与过期记忆','已打开正文；个人经历；评论方案无效果验证'],
['R04','Agent 评测是否忽略执行效率','https://www.reddit.com/r/AI_Agents/comments/1t84kn8/most_ai_agent_evals_completely_ignore_execution/','重复工具调用和多余执行步骤','已打开正文；讨论线索，无公开数据集'],
['R05','Skills 与文件系统式 Deep Agents 能否用于生产','https://www.reddit.com/r/LangChain/comments/1xsx5i7/is_anyone_using_langchain_deep_agents_in/','文件并发、持久化、成本与固定流程取舍','已打开正文提问及评论；亲历与架构推测混合，不据此判断框架优劣'],
['R06','过度授权的工具选择风险','https://www.reddit.com/r/AgentAuthorization/comments/1ucbmt4/agentjacking_is_the_loud_failure_overprivileged/','MCP 输入污染与最小权限','已打开正文；安全报道转述，非亲历事故；攻击细节待原始报告核验'],
['R07','生产中多 Agent 静默失败怎样调试','https://www.reddit.com/r/LangChain/comments/1nsm96e/how_do_you_actually_debug_multiagent_systems_in/','工具、上下文、超时与输出的失败归因','已打开正文与评论；部分建议含推广，不当产品事实'],
['R08','Agent 在生产环境怎样部署','https://www.reddit.com/r/LangChain/comments/1gxnse4/how_are_you_deploying_your_agents_in_production/','单体扩容、跨 Agent 契约与请求追踪','已打开正文；团队自述，规模与效果未独立验证'],
['R09','Agent 上线后怎样持续评测','https://www.reddit.com/r/AI_Agents/comments/1vxr42k/how_are_people_evaluating_ai_agents_after_they_go/','过期政策、人工升级与重复错误','已打开正文；会话数量是假设场景，不作真实运行量'],
['R10','链式 LLM 调用容易，定位偏差很难','https://www.reddit.com/r/LangChain/comments/1rgaj9w/chaining_llm_calls_is_easy_debugging_chained_llm/','上游偏题被摘要和审核逐级放大','已打开正文；个人案例，无独立复现']
],rows:`
M03|R10|Q036|上游检索偏题却被下游摘要写得很合理，怎样在每次交接时重新核对原始目标和证据，而不是层层放大？|展示端到端目标覆盖检查及带来源的交接产物，用偏题输入做注入测试。
M05|R02|Q059|把历史裁短虽然降费，却让 Agent 再查一遍刚查过的内容，怎样测出这种隐性反弹成本？|同时统计输入用量、重复工具调用和每次成功任务总费用，比较压缩前后。
M06|R03|Q065|旧事实已经被修正，但旧摘要和向量索引仍可能召回它，怎样让纠错沿所有派生材料传播？|展示 superseded 关系、来源版本及失效事件，验证旧缓存和摘要不能恢复旧结论。
M08|R06|Q095|一个问题可以用窄权限查询工具完成，为什么系统却选了能执行 Shell 的大工具，怎样限制这种过度授权选择？|给出任务到最小能力的映射，执行层拒绝非必要高权限动作；不依赖模型口头保证。
M10|R05|Q112|文件系统既是工作区又被当成共享记忆时，哪些文件可信、谁能写、怎样避免工具产物反过来改系统规则？|按文件来源与用途分区，测试不可信产物无法提升权限或替换规则。
M11|R08|Q125|拆成跨进程 Agent 后，交接协议被不同团队各改一版，怎样做版本协商、兼容测试和关联追踪？|提供交接协议版本、兼容矩阵及新旧消费者联调用例。
M12|R04|Q134|两个 Agent 都完成任务，一个绕了二十步、一个只用三步，怎样评效率又不惩罚必要的安全检查？|区分必要核对与冗余调用，结合成功率、风险约束、工具次数和费用比较。
M12|R09|Q143|线上没有即时标准答案时，怎样发现该转人工却没转、旧政策仍被引用和同类错反复发生？|定义风险事件、人工抽查与错例回流流程，不把低投诉率直接当高正确率。
M13|R01,R07|Q145|模型、工具和数据库单看都正常，但任务走错分支，怎样比较两次运行的状态差异并定位首次偏离？|保留结构化状态 diff 和输入版本，重放到指定步骤；敏感数据按权限查看。
M14|R05,R08|Q156|从文件式 Agent 迁移到图编排或分布式服务时，怎样证明迁移有收益，并兼容旧会话、插件和产物？|列出状态迁移、工具契约、部署边界与回退方案，先用同一组任务对照。
`};
