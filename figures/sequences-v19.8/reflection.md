# reflection

失败轨迹先对照事实，再形成有范围、可撤销的候选经验。

```mermaid
sequenceDiagram
    participant A as 代理
    participant T as 工具
    participant M as 记忆网关
    participant V as 验证器
    A->>T: 请求已授权范围的原查询
    T-->>A: 返回失败回执
    A->>M: 提交原始轨迹候选
    M->>M: 核对回执来源、权限与范围
    M-->>A: 返回失败轨迹
    A->>A: 对照原假设与实际证据
    A->>M: 提交候选经验和适用条件
    M->>V: 请求固定样本验证
    V-->>M: 返回收益与副作用
    alt 验证通过
        M->>M: 核对范围并保存采用版本与撤销条件
        M-->>A: 返回可采用版本
        A->>T: 请求按经验查询并由工具重新鉴权
    else 未验证或有害
        M-->>A: 拒绝或要求修订
    end
    A-->>A: 记录采用版本和撤销条件
```
