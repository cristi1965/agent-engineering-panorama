# chaining

固定链逐关推进，缺少必要字段时暂停，不跳过验证。

```mermaid
sequenceDiagram
    participant C as 客户端
    participant X as 链路控制器
    participant V as 校验器
    participant D as 证据库
    C->>X: 提交请求编号和环境
    X->>V: 检查必填字段
    alt 字段齐全
        V-->>X: 通过
        X->>D: 读取版本与日志
        D-->>X: 返回带来源证据
        X->>D: 保存中间步骤与流程版本
        X->>V: 检查证据一致性
        V-->>X: 通过
        X-->>C: 返回结构化报告
    else 字段缺失
        V-->>X: 缺少请求编号或版本
        X-->>C: 请求补充信息
        C->>X: 补充后重试
        X->>V: 重新执行同一关口
        V-->>C: 返回通过或明确拒绝
    end
```
