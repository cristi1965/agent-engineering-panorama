# plan-execute

计划有版本；证据推翻路线时重规划，但保留已完成回执。

```mermaid
sequenceDiagram
    participant U as 用户
    participant P as 规划协调器
    participant E as 执行器
    participant S as 状态库
    U->>P: 提供目标、范围和截止时间
    P->>P: 校验候选计划的范围、依赖和预算
    P->>S: 保存已核对计划版本 v1
    S-->>P: 返回步骤与依赖
    P->>E: 下发当前就绪步骤
    E-->>S: 写入执行回执
    S-->>P: 返回证据与偏差
    alt 目标仍符合计划
        P->>E: 下发下一项
        E-->>S: 写入完成回执
    else 证据推翻原路线
        P->>S: 保存已完成步骤
        P->>P: 生成计划版本 v2
        P->>E: 下发新依赖步骤
        E-->>S: 写入新回执
    end
    P->>S: 检查验收条件
    S-->>U: 返回已验证结果和未决项
```
