# tool-use

模型只交候选；网关校验权限、执行工具并关联真实回执。

```mermaid
sequenceDiagram
    participant M as 模型
    participant G as 网关
    participant T as 工具
    participant R as 记录器
    M->>G: 提议工具与参数
    G->>R: 读取动作状态与旧回执
    R-->>G: 返回当前记录
    G->>G: 校验参数、身份和预算
    alt 校验通过
    G->>T: 发送稳定动作编号
    T-->>G: 返回成功、失败或未知回执
    G->>R: 保存真实输入、来源与状态
    R-->>G: 确认记录
    else 校验失败
    G->>R: 记录拒绝且不执行工具
    end
    G-->>M: 返回实际状态与可引用证据
    M-->>G: 返回回答候选与动作编号
    G->>G: 核对回答是否符合真实回执
    G->>R: 保存核对后的回答关联
```
