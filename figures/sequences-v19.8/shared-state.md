# shared-state

角色返回候选，协调器提交；状态板用权限和版本条件保护共享事实。

```mermaid
sequenceDiagram
    participant O as 协调器
    participant W1 as 角色甲
    participant W2 as 角色乙
    participant S as 状态板
    O->>S: 读取目标与当前版本
    S-->>O: 返回受限快照
    O->>W1: 分派调查甲
    O->>W2: 分派调查乙
    W1-->>O: 返回证据候选与基础版本
    W2-->>O: 返回证据候选与基础版本
    O->>O: 核对来源、字段归属与范围
    O->>S: 提交具名证据与预期版本
    S->>S: 检查权限与版本条件
    alt 条件成立
    S-->>O: 返回新版本与审计回执
    else 版本冲突或越权
    S-->>O: 拒绝提交且保留原状态
    O->>S: 重新读取允许的快照
    S-->>O: 返回最新版本
    O->>W2: 要求重核候选而非覆盖更新
    end
    O-->>O: 按真实回执决定下一步
```
