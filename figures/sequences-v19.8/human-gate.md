# human-gate

审批绑定具体动作；恢复后重新核对输入、有效期和权限。

```mermaid
sequenceDiagram
    participant A as 代理
    participant H as 审批器
    participant P as 审批人
    participant X as 执行器
    A->>H: 登记动作摘要与版本
    H-->>A: 返回待审批编号
    A-->>P: 展示目标、影响和回滚信息
    P-->>H: 批准或拒绝该编号
    alt 批准
        H->>H: 检查未过期且输入未变
        alt 绑定、有效期和当前权限全部有效
            H->>X: 发送带稳定动作编号的请求
        X-->>H: 返回成功、失败或未知
            H-->>A: 保存执行状态
        else 校验失效
            H-->>A: 拒绝执行并重新申请
        end
    else 拒绝或过期
        H-->>A: 返回不可执行原因
    end
    A->>H: 复核审批绑定范围
    H-->>A: 返回最终状态
    A-->>P: 告知已执行或仍需处理
```
