# evaluator-optimizer

生成、评估和修订有界循环，评估标准保持不变。

```mermaid
sequenceDiagram
    participant G as 生成器
    participant E as 评估器
    participant T as 测试器
    participant R as 产物网关
    G->>R: 读取证据与验收标准
    G->>E: 提交候选报告
    E->>T: 检查引用、版本和格式
    T-->>E: 返回确定性结果
    E->>E: 判断缺陷是否可修
    alt 标准满足
        E-->>G: 通过并锁定版本
        E->>R: 提交真实验收回执
        R->>R: 核对版本与授权后记录
    else 可修且仍有预算
        E-->>G: 返回具体缺陷
        G->>R: 提交修订候选
        R->>R: 核对写入范围后保存候选
        G->>E: 再次提交候选
    else 超限或无进展
        E-->>R: 保存剩余缺陷
    end
    R-->>G: 返回最终状态
    G-->>R: 提交交付候选或缺口说明
    R->>R: 核对验收回执后确定交付状态
```
