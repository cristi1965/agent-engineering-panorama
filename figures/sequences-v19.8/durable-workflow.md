# durable-workflow

恢复按检查点区分未发送、已确认和未知结果，未知状态先对账。

```mermaid
sequenceDiagram
    participant W as 工作流
    participant C as 检查点库
    participant X as 外部系统
    participant L as 租约器
    W->>L: 申请任务推进权并核对当前授权
    L-->>W: 返回有效租约版本
    W->>C: 读取步骤状态与动作编号
    C-->>W: 返回未发送、已确认或未知
    alt 未发送
        W->>X: 携带有效授权和栅栏版本发送稳定编号
        X-->>W: 返回回执
        W->>C: 保存确认回执
    else 已确认
        W->>C: 复用可信回执
    else 结果未知
        W->>X: 按原编号查询结果
        X-->>W: 返回对账状态
        W->>C: 保存对账结论
    end
    W->>L: 续租并检查版本
    L-->>W: 返回当前租约与授权状态
    alt 租约授权有效且回执可信
    W-->>C: 有条件写入下一检查点
    W-->>X: 携带栅栏版本推进后续动作
    else 已失权或结果仍未知
    W->>C: 保留原状态并停止推进
    end
```
