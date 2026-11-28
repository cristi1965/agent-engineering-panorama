# react

每轮只依据新观察选择下一步，重复和预算都有停止出口。

```mermaid
sequenceDiagram
    participant M as 模型
    participant G as 调度器
    participant T as 查询工具
    participant R as 状态库
    M->>G: 读取目标与剩余预算
    G->>R: 读取已知证据与查询指纹
    R-->>G: 返回当前状态
    loop 仍有预算且可能增加信息
        G->>M: 请求选择回答、追问或查询
        M->>G: 提议下一步与参数
        G->>T: 校验后执行查询
        T-->>G: 返回新观察或错误
        G->>R: 写入观察与指纹
        R-->>G: 确认状态版本
        alt 无新信息或重复
            G-->>M: 要求换方法或停止
        else 观察有增量
            G-->>M: 允许下一轮判断
        end
    end
    G-->>M: 交付证据或说明缺口
```
