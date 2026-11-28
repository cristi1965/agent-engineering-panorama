# 模型 API 全景图

这张表按“怎么接”整理，不按排行榜排。型号和价格会变，接入前要打开官方文档确认当前名称、上下文长度、工具调用和区域限制。

## 1. 原生云 API

| 厂商 | 入口 | 常见能力 | 接 Agent 时先看 |
|---|---|---|---|
| OpenAI | [API 文档](https://platform.openai.com/docs/api-reference) | 文本、推理、视觉、结构化输出、工具、Responses/Agents | Responses 事件、工具回执、后台任务、限流 |
| Anthropic | [Messages API](https://docs.anthropic.com/en/api/messages) | Claude 文本、视觉、工具、流式 | content blocks、tool_use/tool_result、thinking |
| Google | [Gemini API](https://ai.google.dev/gemini-api/docs) | 文本、视觉、音频、视频、长上下文、工具 | parts、function calling、流式和安全设置 |
| DeepSeek | [API 文档](https://api-docs.deepseek.com/) | 对话、推理、工具调用、前缀缓存 | reasoning_content、tool_calls、缓存命中、模型列表 |
| 阿里云 | [百炼/DashScope](https://help.aliyun.com/zh/model-studio/) | Qwen 文本、视觉、语音、Embedding、Reranker | OpenAI 兼容入口和原生入口的差异 |
| 智谱 | [开放平台](https://open.bigmodel.cn/dev/api) | GLM 文本、视觉、工具、知识库 | 函数调用格式、异步任务、限流 |
| 月之暗面 | [Moonshot API](https://platform.moonshot.cn/docs) | Kimi 长上下文、文件和工具 | 文件引用、长上下文费用、工具返回 |
| MiniMax | [开放平台](https://platform.minimaxi.com/document) | 文本、语音、视频、Agent 能力 | 流式事件、工具和多模态输入 |
| 百度 | [千帆大模型平台](https://cloud.baidu.com/doc/WENXINWORKSHOP/index.html) | ERNIE、Embedding、知识库 | 鉴权、模型部署、应用和原生 API 边界 |
| 字节跳动 | [火山方舟](https://www.volcengine.com/docs/82379) | Doubao、视觉、语音、推理 | endpoint、区域、限流和兼容层 |

## 2. OpenAI 兼容和模型聚合 API

这些入口通常能复用 `base_url + api_key + model` 的代码，但不能假定所有字段完全一样。

| 平台 | 入口 | 适合做什么 |
|---|---|---|
| OpenRouter | [文档](https://openrouter.ai/docs) | 一个接口切换多个厂商和路由模型 |
| Together AI | [文档](https://docs.together.ai/) | 开源模型托管和批量推理 |
| Groq | [文档](https://console.groq.com/docs) | 低延迟推理 |
| Fireworks AI | [文档](https://docs.fireworks.ai/) | 开源模型、微调和高吞吐 |
| SiliconFlow | [文档](https://docs.siliconflow.cn/) | 国内开源模型聚合和推理 |
| 云厂商兼容入口 | 各厂商文档 | 迁移旧 OpenAI SDK，仍需做契约测试 |

## 3. 本地和私有部署

| 方案 | 入口 | 适合做什么 |
|---|---|---|
| Ollama | [API](https://github.com/ollama/ollama/blob/main/docs/api.md) | 本机快速跑开源模型 |
| vLLM | [OpenAI-compatible server](https://docs.vllm.ai/en/latest/serving/openai_compatible_server.html) | GPU 服务、批量和高吞吐 |
| SGLang | [文档](https://docs.sglang.ai/) | 结构化生成和高性能服务 |
| llama.cpp | [服务器文档](https://github.com/ggml-org/llama.cpp/tree/master/tools/server) | CPU/GPU、本地量化模型 |
| LM Studio | [开发者文档](https://lmstudio.ai/docs/developer) | 桌面端本地模型和兼容 API |
| Hugging Face TGI | [文档](https://huggingface.co/docs/text-generation-inference) | 自托管文本生成服务 |

## 4. 不只是聊天模型的 API

Agent 通常要同时接这些模型：

- **Embedding**：把文本变成向量，用于相似检索。
- **Reranker**：对候选资料重新排序，减少“看起来相似但其实不相关”。
- **视觉/OCR**：读图片、扫描件、表格和 PDF。
- **语音识别**：把电话或录音转成文字。
- **语音合成**：把 Agent 的结果读出来。
- **安全和审核**：检查输入、工具参数和输出。
- **代码或专用模型**：代码补全、抽取、分类、排序等固定任务。

## 5. Go 统一接入方式

业务层只认识自己的接口：

```go
type Model interface {
    Decide(context.Context, []Message) ([]byte, error)
}
```

每个厂商单独实现适配器，负责：鉴权、请求转换、SSE 流、工具调用转换、结构化输出、超时、取消、限流、重试、错误归类和 request ID。Agent 循环、权限、会话、预算和审计不放进厂商适配器。

### 接入验收清单

1. 普通文本请求能返回。
2. 流式中断后能取消，不留下半条错误消息。
3. 工具调用能原样保留 `call_id`、工具名和参数。
4. 工具结果能回传后继续下一轮。
5. 坏 JSON、未知工具、429、5xx、超时和模型拒答都有测试。
6. 同一组录制请求能在不同厂商适配器上比较结果。
7. API key 不进浏览器、不进提示词、不写入会话正文。

## 6. 这轮 GitHub 补查后新增的工程点

- **压缩不是简单截断**：DeepSeek Harness 把压缩做成独立能力，记录 `start → summary → replacement → end`，工具调用和工具结果必须保持配对；失败也要留下可恢复的状态。见 [compaction 规范](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/subsystems/compaction.md)。
- **空闲不等于可以压缩**：后台子任务、收件箱和子 Agent 仍可能在工作。压缩前要检查这些账本，不能只看界面上“暂时没输出”。见 [idle compactor](https://github.com/QuanhuZeYu/dsh-idle-compactor)。
- **记忆要有“确认写入”动作**：ByteDance Traverse 把已验证事实、矛盾、失败假设、未探索线索和下一步计划分开保存，再重置活动上下文。见 [Traverse](https://github.com/ByteDance-BandAI/Traverse)。
- **评测要测运行过程**：不要只看最后答案，还要记录每一步模型输入、工具参数、工具回执、恢复动作、成本和最终证据。见 [OpenHarness](https://github.com/openharness-research/OpenHarness)。
- **上下文压缩也可以有无模型方案**：对工具结果做确定性裁剪，保留调用编号、摘要和回查指针；这样即使摘要模型失败，也能先减小请求。见 [dsh-hypercompact](https://github.com/mrbeandev/dsh-hypercompact)。
