# retrieve-verify

检索候选资料后核对版本、来源和内容，相关性不能直接变成结论。

```mermaid
sequenceDiagram
    participant U as 用户
    participant Q as 检索器
    participant V as 核对器
    participant A as 回答器
    U->>Q: 提供项目、环境和时间范围
    Q->>Q: 过滤身份和允许范围
    Q-->>V: 返回候选资料及来源
    V->>V: 核对版本、时间和实际内容
    alt 证据足够
        V-->>A: 提供可支持结论的资料
        A-->>U: 返回带引用回答
    else 证据有缺口
        V-->>Q: 指出缺失条件
        Q->>Q: 改写查询或缩小范围
        Q-->>V: 返回新候选
        V->>V: 再次核对
        V-->>A: 返回支持结论或明确缺口
        A-->>U: 说明已知事实与未确认项
    end
    U->>A: 追问缺失条件
    A-->>U: 维持原范围回答或请求补充
```
