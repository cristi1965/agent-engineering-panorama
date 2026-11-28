# orchestrator-workers

执行者只提交候选证据；协调者核对范围与版本后有条件提交状态。

```mermaid
sequenceDiagram
    participant O as 协调者
    participant W1 as 执行者甲
    participant W2 as 执行者乙
    participant S as 状态库
    O->>S: 读取目标、版本与缺口
    S-->>O: 返回受限快照
    O->>O: 限制任务总数、深度和预算
    O->>W1: 分派任务甲与只读范围
    O->>W2: 分派任务乙与只读范围
    W1-->>O: 返回具名候选证据
    W2-->>O: 返回具名候选证据
    O->>O: 核对来源、权限和冲突
    alt 仍有缺口且预算足
    O->>W1: 下发补充调查
    W1-->>O: 返回补充候选证据
    else 无预算或目标已满足
    O->>O: 停止增派并标记缺口
    end
    O->>S: 以基础版本提交核对后的结果
    S->>S: 检查权限与版本条件
    alt 条件成立
    S-->>O: 返回新版本与回执
    else 版本冲突
    S-->>O: 拒绝提交并要求重读
    end
    O-->>O: 仅依据已提交证据交付或说明缺口
```
