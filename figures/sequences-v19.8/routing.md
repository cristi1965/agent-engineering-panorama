# routing

先按任务与权限选路，模糊输入进入澄清出口。

```mermaid
sequenceDiagram
    participant U as 用户
    participant R as 路由器
    participant D as 文档路径
    participant L as 日志路径
    U->>R: 提交问题和项目
    R->>R: 识别类型、环境和权限
    alt 文档问题
        R->>D: 读取允许的资料
        D-->>R: 返回引用
        R-->>U: 给出带来源说明
    else 日志排障
        R->>L: 请求指定环境日志
        L-->>R: 返回日志或拒绝
        R-->>U: 返回排障结果或权限缺口
    else 类型不确定
        R-->>U: 询问关键范围
        U->>R: 补充环境与目标
        R->>R: 重新判断路线
    end
    R->>R: 检查结果是否满足目标
    R-->>U: 交付或说明无法继续
```
