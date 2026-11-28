# handoff

交接传递最小状态包，并重新核对接收者权限。

```mermaid
sequenceDiagram
    participant U as 用户
    participant A as 当前角色
    participant H as 交接器
    participant N as 新角色
    U->>A: 提交当前问题
    A->>H: 整理目标、证据和缺口
    H->>H: 检查交接次数与范围
    alt 接收者有权限
        H->>N: 发送最小状态包
        N->>N: 重新检查身份与工具
        N-->>H: 确认接收
        N-->>U: 继续处理当前问题
        N->>H: 写入后续回执
        H-->>U: 返回可核对进展
        U->>N: 补充缺失信息
        N-->>U: 交付或请求下一项
    else 范围不允许
        H-->>A: 返回拒绝原因
        A-->>U: 说明无法交接
    end
```
