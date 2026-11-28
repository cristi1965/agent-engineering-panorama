# parallelization

独立分支并行读取，汇合策略区分完整成功和带缺口结果。

```mermaid
sequenceDiagram
    participant O as 协调器
    participant F as 前端检查
    participant B as 后端检查
    participant C as 配置检查
    O->>F: 下发前端版本任务
    O->>B: 下发后端版本任务
    O->>C: 下发配置版本任务
    par 独立只读分支
        F-->>O: 返回前端证据
    and
        B-->>O: 返回后端证据
    and
        C-->>O: 返回配置证据
    end
    O->>O: 收集各分支状态与截止时间
    O->>O: 按任务身份汇合结果
    alt 全部关键分支成功
        O-->>O: 标记完整
    else 有分支超时或失败
        O-->>O: 标记缺口并保留回执
    end
    O-->>O: 检查总预算与截止时间
    O-->>O: 交付完整或带缺口结论
```
