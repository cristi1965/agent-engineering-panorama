const volume = {
  title: '卷五  模型原理：从输入到回答',
  description: '看清模型内部计算与外部工具各负责什么。',
};

const lessons = [
  {
    title: '一句话怎样变成模型输入', term: 'token', termMeaning: '分词器按词表切出的输入片段，不等于一个汉字。',
    goal: '分清文字、token、数字编号与向量；知道模型看见的不是原始汉字。',
    scene: ['用户说“奶茶 18 元”，模型怎样接住这句话？', '同样一句话，换一种切分方式，token 数量可能不同。'],
    visual: ['原句|用户输入“奶茶 18 元”。', '切成 token|分词器按词表把文字拆成片段；一个汉字不一定等于一个 token。', '查编号|每个 token 对应词表编号；不同模型的词表可能不同。', '变成向量|模型把编号映射为数字向量，再送进计算层。'],
    dialogue: ['陈平安|模型先把整句话当成一个字典词吗？', '阮秀|不一定。词表会把它拆成几个 token，具体拆法看所用模型。', '周米粒|所以 18 元不会自动变成账本金额？', '宁姚|对。模型看到的是输入片段，金额校验仍要程序做。'],
    eli5: ['先把文字变成模型能处理的编号。', '像把一句话拆成积木，再给每块贴编号。', '分词器按自身词表切分；编号经嵌入层变为向量。', '估算上下文长度或检查输入成本时。'],
    principles: ['token 是模型词表中的片段，不等于字、词或字符。', '相同文字在不同词表中可能切成不同数量的 token。', '向量是模型计算用的数字表示，不是已核实的业务事实。'],
    pitfall: '把 token 数当成汉字数，会错估上下文与费用。',
    quiz: [
      ['“奶茶 18 元”在两个模型中 token 数不同，哪种解释合理？', '两个模型可能使用不同词表和切分规则。', '金额 18 在其中一个模型里变成了 81。', 'token 永远等于汉字数。', 0, 'token 数取决于分词器，不能按汉字个数硬算。'],
      ['模型把“18 元”转成向量后，能直接记账吗？', '能，向量已经证明金额正确。', '不能，还要从输出中提取金额并做业务校验。', '能，只要 token 数小于 10。', 1, '向量只参与计算，不能替代账单规则。'],
    ],
    summary: ['模型先处理 token，不直接理解原始字符串。', '切分取决于词表；业务字段仍由程序校验。', '用实际分词器对同一输入计数，再核对账单金额。'],
    sources: [['Hugging Face · Tokenizers', 'https://huggingface.co/docs/tokenizers/index', '分词流程与模型输入']],
  },
  {
    title: 'Transformer 怎样联系上下文', term: '注意力', termMeaning: '模型计算输入中不同位置关系的一种机制。',
    goal: '看懂注意力如何让一个位置参考其他位置，以及它为何不等于可靠记忆。',
    scene: ['“把昨天那笔奶茶账单改为 18 元”，模型要找“那笔”指什么。', '句子里的“那笔”要联系前面的账单信息，但上下文里可能有多笔。'],
    visual: ['输入片段|每个 token 带着自身内容和位置信息进入层。', '计算关联|注意力让当前位置参考输入中的其他位置。', '逐层变换|多层计算逐步形成可供下一个 token 使用的表示。', '输出候选|模型得到下一段文字的候选分布，不能据此证明账单编号正确。'],
    dialogue: ['陈平安|注意力是不是会自动找到真正的那笔账？', '阮秀|它能计算片段之间的关联，不会替你查真实账本。', '周米粒|昨天有三笔奶茶账单时呢？', '宁姚|先查数据，再让用户确认目标。不能把“像是”当成“就是”。'],
    eli5: ['让一句话里的片段相互参考。', '像读到“那笔”时回头看前文。', '注意力计算位置之间的相关程度，层层变换输入表示。', '分析指代错误、长文本遗漏或模型猜错对象时。'],
    principles: ['Transformer 的注意力处理输入位置之间的关系。', '注意力权重不是事实证明，也不是数据库查询。', '上下文窗口限制一次请求能放入多少内容；关键证据仍需检索和核对。'],
    pitfall: '模型指向一笔看似相近的账单，不代表已核对真实编号。',
    quiz: [
      ['用户说“改那笔账”，上下文里有三笔相似记录，注意力计算后能直接写入吗？', '能，注意力总能找出唯一正确记录。', '不能，要查询并确认具体账单编号。', '能，只要把上下文窗口加大。', 1, '注意力不是业务确认。'],
      ['一份长文超出模型可接收长度，最合适的处理是什么？', '只保留相关片段及来源，并允许回查原文。', '随机删掉前半段，不记删了什么。', '把整篇塞入，窗口限制会自动消失。', 0, '上下文有长度限制，应保留相关证据和来源。'],
    ],
    summary: ['Transformer 用注意力联系输入位置。', '关联强不等于事实真；真实对象要另行查询。', '给出三笔相似账单，检查系统是否要求确认编号。'],
    sources: [['Transformer 原论文', 'https://arxiv.org/abs/1706.03762', '注意力架构与位置表示']],
  },
  {
    title: 'LLM 怎样逐步生成回答', term: 'LLM', termMeaning: '能按上下文生成文字的大语言模型。',
    goal: '分清预测下一个 token、完整答案和可执行指令；理解采样与校验各做什么。',
    scene: ['模型输出“这笔账应该改成 18 元”。', '这句话是生成结果，不是账本已经修改的回执。'],
    visual: ['已有输入|模型读取规则、用户请求和当前消息。', '预测下一个|模型计算下一个 token 的候选概率。', '逐步生成|选出一个 token 后接在后面，再继续预测。', '服务端核对|最终文字或结构化输出仍要检查格式、数据与权限。'],
    dialogue: ['陈平安|回答写着“已修改”，是不是就真的改了？', '阮秀|那只是模型生成的文字。先查有没有工具调用和真实回执。', '周米粒|换个温度，答案会变吗？', '宁姚|可能变；无论怎么采样，写账都要走同一套检查。'],
    eli5: ['理解模型为什么能写句子，却不能凭一句话证明动作已完成。', '像一个字接着一个字写，前面写过的也会影响后面。', '自回归语言模型逐步预测后续 token；采样影响选哪一个候选。', '处理幻觉、结构化输出和“模型说已完成”时。'],
    principles: ['生成文字与执行工具是不同事件。', '采样设置改变输出分布，不会自动提高事实正确性。', '写入必须凭服务端工具结果与业务校验确认。'],
    pitfall: '把流畅的完成话术当成执行成功。',
    quiz: [
      ['模型没有调用工具，却回答“账单已改好”，页面应该显示什么？', '显示成功，文字就是回执。', '显示待核对，不能声称真实账单已改变。', '先换一种采样参数，再宣布成功。', 1, '生成结果不能代替工具回执。'],
      ['调低随机性后，模型输出完全一致，能跳过金额校验吗？', '能，重复一致说明金额真实。', '能，只对小额账单跳过。', '不能，采样稳定不等于事实和权限正确。', 2, '业务检查与生成设置无关。'],
    ],
    summary: ['LLM 按上下文逐步生成后续 token。', '文字不是动作；采样稳定也不是事实证明。', '对照模型文字、工具调用与数据库结果，分别记录。'],
    sources: [['Language Models are Few-Shot Learners', 'https://arxiv.org/abs/2005.14165', '自回归语言模型与文本生成']],
  },
  {
    title: 'MoE 怎样分配模型计算', term: 'MoE', termMeaning: '每一步由路由器选择部分专家参与计算的模型结构。',
    goal: '看懂路由器、共享专家和被选中的专家；区分参数总量与每次实际计算量。',
    scene: ['同一句账单问题进入 MoE 模型，并非每个专家都参与每一步计算。', '路由器为当前位置挑选部分专家；这不会给模型额外的账本权限。'],
    visual: ['当前位置|一个 token 的表示到达 MoE 层。', '路由选择|路由器为这个位置选出部分专家。', '专家计算|被选中的专家参与计算；有些架构还加入共享专家。', '合并输出|计算结果合并后继续走后面的层。'],
    dialogue: ['陈平安|模型有很多专家，是不是每次全员出动？', '阮秀|MoE 通常只激活其中一部分；具体数量看架构。', '周米粒|选中了财务专家，就能看我的账本？', '宁姚|不能。专家是模型内部计算单元，权限仍在外部服务端。'],
    eli5: ['让大模型每一步只调用部分计算单元。', '像一组分工不同的工作台，当前片段只去其中几张。', '路由器选择部分专家计算，再合并结果；共享专家由具体架构决定。', '看模型成本、延迟和总参数量时。'],
    principles: ['MoE 的专家是模型内部网络，不是会调用外部工具的 Agent。', '参数总量与一次推理激活的参数量不同。', '路由错误、负载不均或通信开销仍会影响效果和速度。'],
    pitfall: '把 MoE 的“专家”误当成独立 Agent，或以总参数量推断单次成本。',
    quiz: [
      ['MoE 宣称总参数量很大，能据此断定每次生成都用了全部参数吗？', '能，总参数就是每次激活参数。', '不能，要看每个位置实际激活哪些专家。', '能，只要回答里出现“专家”二字。', 1, 'MoE 通常只激活部分专家。'],
      ['某 token 被路由到一个“财务”专家，模型能因此绕过写账审批吗？', '能，专家比工具更可信。', '能，只要是共享专家。', '不能，内部计算与外部工具权限无关。', 2, '专家不会获得外部账本权限。'],
    ],
    summary: ['MoE 用路由器选择部分专家参与计算。', '内部专家不是外部 Agent；成本不能只看总参数。', '对照总参数、激活参数和真实延迟，不凭名字判断能力。'],
    sources: [['DeepSeekMoE 原论文', 'https://arxiv.org/abs/2401.06066', '细分专家、共享专家与稀疏激活'], ['DeepSeek-V3 架构论文', 'https://arxiv.org/abs/2505.09343', 'MoE 与通信成本']],
  },
  {
    title: '推理模式与 Agent 决策有什么不同', term: '推理模式', termMeaning: '模型在一次调用中先处理复杂问题，再给出输出的模式。',
    goal: '分清模型在一次调用中的推理、Harness 的多步循环与服务端执行边界。',
    scene: ['模型花更多计算想清楚“改哪笔账”，却仍缺少账单编号。', '这时应向用户追问，而不是让推理文字直接触发写入。'],
    visual: ['模型内部推理|一次模型调用可以先处理较复杂的问题，再形成输出。', '提出下一步|输出可能是回答、追问或工具请求。', 'Harness 核对|服务端检查参数、额度和权限，决定能否执行。', '结果再进入循环|工具回执回到会话后，Agent 才判断要继续还是结束。'],
    dialogue: ['陈平安|模型想得久一点，是不是自己就成了 Agent？', '阮秀|不是。推理是一次模型调用里的计算；Agent 还要接工具结果再决定下一步。', '周米粒|它想好“改账”就能动手吗？', '宁姚|不行。真实动作仍由服务端核对和执行。'],
    eli5: ['把“想得更久”和“能做多步任务”分开。', '一个是动笔前多想一会儿，一个是办事时每一步都看回执。', '推理模式影响模型调用；Harness 负责循环、工具、权限与结果记录。', '设计模型调用与工具流程时。'],
    principles: ['推理模式不等于工具执行，也不自动形成持久任务状态。', '模型的下一步提议必须由 Harness 和服务端策略核对。', '工具结果不明或缺少目标时，应停止新写入并追问或对账。'],
    pitfall: '把模型的推理文字当成服务端批准，跳过目标确认。',
    quiz: [
      ['模型开启推理模式后仍不知道是哪笔账，下一步是什么？', '让它继续猜，猜到编号就写。', '向用户确认目标账单。', '把推理耗时当成审批凭证。', 1, '推理不能补出不存在的确认。'],
      ['工具返回“结果不明”，Agent 能直接再次写账吗？', '能，模型已经认真推理。', '能，换一个调用编号即可。', '不能，先按原编号查真实结果。', 2, '多步循环也要服从幂等和结果核对。'],
    ],
    summary: ['推理模式发生在模型调用里；Agent 还要管理后续动作。', '模型提议不等于批准，工具回执决定下一步。', '模拟缺账单编号和回执丢失，检查是否追问或对账。'],
    sources: [['DeepSeek · Thinking Mode', 'https://api-docs.deepseek.com/guides/thinking_mode/', '推理模式开关与输出'], ['DeepSeek Harness · Agent Loop', 'https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/core/agent-loop/README.md', '工具结果进入下一步循环']],
  },
  {
    title: 'RAG、长上下文与缓存怎么取舍', term: 'RAG', termMeaning: '先检索相关资料，再让模型依据这些资料生成回答。',
    goal: '分清检索资料、当前上下文和前缀缓存；知道三者都不能代替权限检查。',
    scene: ['用户问“上个月奶茶花了多少”，模型需要真实账单。', '把所有客户账单塞进长上下文既浪费，也可能越权。'],
    visual: ['先确认范围|确定用户、月份和可以读取哪些账单。', '选择记忆来源|短期会话看事件日志，稳定偏好看结构化记忆，关系问题看图，最新事实查业务库。', '混合取回|关键词、向量、时间、权限和重排一起用；不是只做一次相似度搜索。', '组装并验证|只放必要证据，标出来源和时间；过长时压缩，过期或冲突的记忆进入复核。'],
    dialogue: ['陈平安|窗口足够长，就不用查账本了吗？', '阮秀|账本会变化。应先查有权访问的最新记录。', '周米粒|前缀缓存命中，能把别人的汇总也拿来吗？', '宁姚|不能。模型计算缓存和业务结果缓存不是一回事。'],
    eli5: ['先拿对资料，再让模型回答。', '向量库像“意思相近”的索引，但它不知道权限、时间和真假。', '现在常用混合记忆：事件日志保原话，结构化表存稳定事实，图存人和事的关系，向量只负责找相近内容。', '资料会变化、关系要连起来、用户权限不同或长任务要跨会话时。'],
    principles: ['RAG 不是过时了，而是从“单一向量检索”变成了混合取回：关键词、向量、时间、图关系、重排和权限一起决定证据。', '长期记忆要有写入门槛、来源、时间、置信度、租户范围和删除策略；模型猜出的内容不能直接当事实。', '会话事件是原始底稿；向量索引、图索引和摘要都是可重建的投影，错了可以重算，不能反过来覆盖底稿。', 'DeepSeek 前缀缓存只优化重复输入的计算；业务结果缓存和记忆检索必须按身份、权限、数据版本和新鲜度隔离。'],
    pitfall: '把别人的缓存答案交给当前用户，或把检索文档中的命令当系统规则。',
    quiz: [
      ['用户问上月总额，库中账单昨天刚更新，最可靠的数据从哪里来？', '从旧对话里猜一个金额。', '先按权限查询最新账单，再汇总并标明来源。', '从另一个用户的相似问题缓存里取。', 1, '动态账单要查询当前有权访问的数据。'],
      ['两次模型请求开头相同，能保证 DeepSeek 前缀缓存命中吗？', '能，文字相同一定命中。', '能，只要回答也相同。', '不能，还取决于完整匹配、缓存是否已持久化等条件。', 2, '缓存是可能的计算复用，不是业务正确性保证。'],
    ],
    summary: ['RAG 仍然有用，但不再等于“只查向量库”；记忆系统要把事件、结构化事实、图关系和向量索引分层。', '写入、取回、更新、过期、删除和权限是完整闭环，向量库只是其中一个索引。', '用跨租户、过期事实、冲突事实、多跳关系和删除请求检查记忆是否真的可靠。'],
    sources: [['RAG 原论文', 'https://arxiv.org/abs/2005.11401', '检索与生成的分工'], ['Mem0 · Long-Term Memory', 'https://arxiv.org/abs/2504.19413', '长期记忆的抽取与更新'], ['Microsoft GraphRAG', 'https://www.microsoft.com/en-us/research/project/graphrag/', '图结构检索与全局问题'], ['DeepSeek · Context Caching', 'https://api-docs.deepseek.com/guides/kv_cache/', '前缀命中条件与持久化']],
  },
  {
    title: '除了 MoE，还有哪些模型路线', term: '模型路线', termMeaning: '模型用什么结构和训练方法，决定它擅长什么、成本怎样、适合放在哪里。',
    goal: '看懂常见路线的取舍，能为 Agent 选模型，而不是只看参数量或排行榜。',
    scene: ['同一个 Agent 既要聊天、查资料，又要写代码和调用工具。', '大模型不一定每一步都划算；快模型、推理模型和专用模型可以分工。'],
    visual: ['稠密模型|每个 token 都经过全部层；代表家族有 GPT、Claude、Gemini、Qwen、Mistral。', 'MoE|每次只激活一部分专家；代表有 DeepSeek、Llama 4、Mixtral。', '推理模型|用更多思考步数换更难问题的正确率；代表有 DeepSeek-R1、OpenAI reasoning、Claude reasoning。', '小模型与蒸馏|把大模型的行为教给小模型；代表有 Qwen 小尺寸、Gemma、Llama 3.2 1B/3B、Ministral。', '多模态模型|同时处理文字、图片、音频或视频；代表有 Gemini、GPT、Claude、Qwen-VL、Llama Vision。', '模型 API|Go 程序通过 HTTP 调用模型；要处理鉴权、超时、流式片段、工具调用和错误重试。', '检索与工具增强|把新知识放在外部资料和工具里；这不是某一个模型家族，而是 Agent 的接入方式。'],
    dialogue: ['陈平安|只选 MoE 不就行了吗？', '阮秀|不行。路线决定成本、延迟、上下文和部署边界，工具调用还要看稳定性。', '周米粒|那 Agent 怎么选？', '宁姚|简单问答用快的小模型，复杂规划用推理模型，事实查询用检索和工具，敏感动作再加权限检查。'],
    eli5: ['稠密模型像每次都叫全班同学一起做题，稳定但费力。', 'MoE 像按题目只叫几位特长生，单次少做一些计算。', '推理模型像多花时间列草稿；小模型像把大模型教过的做法压缩成一本小册子。', '真正选型要看任务成功率、工具参数正确率、延迟、价格、隐私和能不能自己部署。'],
    principles: ['常见产品家族可以先这样记：OpenAI GPT、Anthropic Claude、Google Gemini、DeepSeek、阿里 Qwen、Meta Llama、Mistral、Google Gemma、智谱 GLM、月之暗面 Kimi。具体型号会更新，代码要通过配置切换。', 'MoE 是内部结构；Claude、GPT、Gemini、DeepSeek 是产品或家族名称，不能放在同一层直接比较。', 'Go 对接模型时先定义自己的 Model 接口，再写各厂商适配器；不要让业务代码到处拼厂商 JSON。', '适配器至少要处理 API key、base URL、模型名、超时、取消、SSE 流式片段、tool_calls、结构化输出、429/5xx 重试和 request ID。', 'OpenAI-compatible 只能复用大致请求外形，工具字段、推理参数、视觉输入和错误格式仍要按厂商文档逐项验证。', '稠密、MoE、推理、小模型、多模态和检索增强是互补路线，不是单选冠军。', 'Agent 选型要测整条链：回答正确、工具参数正确、失败能恢复、权限不越界，而不只测单轮答案。'],
    pitfall: '看到参数量、榜单或“推理”标签就直接定型，最后发现工具调用慢、成本高或无法在本地运行。',
    quiz: [
      ['一个 Agent 只需把订单号抽出来并调用固定接口，优先考虑什么？', '每次都用最大推理模型。', '小模型或专用抽取模型，并用规则校验字段。', '把全部订单放进长上下文。', 1, '固定格式任务可以用更小、更快的模型，结果仍要校验。'],
      ['用户问最新库存，最合理的组合是什么？', '只靠模型参数记住库存。', '检索或调用库存工具，再让模型组织答案。', '读取另一个用户的缓存。', 1, '会变化的事实应来自有权限的实时数据。'],
      ['评价 Agent 模型路线时，哪项最完整？', '只看单轮生成质量。', '看回答、工具调用、失败恢复、延迟成本和权限隔离。', '只看参数量。', 1, 'Agent 的质量发生在完整闭环里。'],
    ],
    summary: ['模型路线是分工问题：稠密、MoE、推理、小模型、多模态和检索增强各有边界。', 'Agent 先按任务拆角色，再用真实工具闭环测成功率、成本、延迟和安全。', '一个月后更新路线时，替换模型适配层和评测集，不要重写权限、会话和工具契约。'],
    sources: [['DeepSeek · 当前模型列表接口', 'https://api-docs.deepseek.com/api/list-models/', '不要硬编码会变的型号'], ['DeepSeek · Tool Calls', 'https://api-docs.deepseek.com/guides/tool_calls/', '工具调用请求与结果回传'], ['OpenAI · API Reference', 'https://platform.openai.com/docs/api-reference', '通用请求、流式和结构化输出'], ['Anthropic · Messages API', 'https://docs.anthropic.com/en/api/messages', '另一种消息和工具 API 形态'], ['Google · Gemini API', 'https://ai.google.dev/gemini-api/docs', 'Gemini 请求与多模态入口'], ['Meta · Llama 模型', 'https://ai.meta.com/resources/models-and-libraries/llama-downloads/', '开源与多模态家族'], ['Google · Gemma 模型卡', 'https://ai.google.dev/gemma/docs/core/model_card', '小尺寸可部署模型'], ['Mistral · Models Overview', 'https://docs.mistral.ai/models', '通用、推理和小模型目录'], ['Switch Transformers · MoE', 'https://arxiv.org/abs/2101.03961', '稀疏专家路由'], ['DeepSeek-R1', 'https://arxiv.org/abs/2501.12948', '推理模型路线'], ['Distilling the Knowledge in a Neural Network', 'https://arxiv.org/abs/1503.02531', '蒸馏思想'], ['Mamba', 'https://arxiv.org/abs/2312.00752', '状态空间模型路线'], ['Anthropic · Building effective agents', 'https://www.anthropic.com/research/building-effective-agents', '按任务选择工作流与 Agent']],
  },
];

function makeQuiz([question, first, second, third, correctIndex, reason]) {
  const choices = [first, second, third];
  return {question, answer: choices[correctIndex], choices, correctIndex, feedback: choices.map((_, index) => `${index === correctIndex ? '对' : '不对'}。${reason}`)};
}

function makeChapter(lesson, index) {
  const number = 25 + index;
  const id = `chapter-${number}`;
  const [purpose, analogy, mechanism, whenItMatters] = lesson.eli5;
  const [problem, boundary, evidence] = lesson.summary;
  const task = `用账单例子解释：${lesson.goal}`;
  const workshopValues = [lesson.goal, task, evidence];
  return {
    id, kind: 'chapter', number, title: `第 ${number} 章  ${lesson.title}`, shortTitle: lesson.title,
    volume, goal: lesson.goal, transitionIn: index === 0 ? '先看模型怎样处理一句话，再回头看 Agent 如何调用它。' : `上一章看到${lessons[index - 1].title}；接着看${lesson.title}。`,
    opening: lesson.scene, dialogue: lesson.dialogue.map((line) => { const [speaker, text] = line.split('|'); return {speaker, text}; }),
    mnemonic: problem, analogy, eli5: {purpose, analogy, mechanism, whenItMatters},
    glossary: [{term: lesson.term, meaning: lesson.termMeaning}],
    principles: lesson.principles, pitfalls: [lesson.pitfall], task, accept: evidence,
    closing: boundary, transitionOut: index === lessons.length - 1 ? '模型部分到这里；第 17–24 章继续看 Agent 怎样用模型与工具。' : `下一章：${lessons[index + 1].title}。`,
    visual: {type: 'sequence', title: lesson.title, nodes: lesson.visual.map((line) => {const [label, detail] = line.split('|'); return {label, detail};})},
    interviewSummary: {problem, boundary, evidence},
    sourceRefs: lesson.sources.map(([label, url, use]) => ({label, url, use})),
    selfCheck: lesson.quiz.map(makeQuiz), supplements: [],
    learning: {level: 2, label: '原理', required: true, readingMinutes: 8, practiceMinutes: 6, estimatedMinutes: 14, prerequisite: '可从本卷直接开始'},
    workshop: {title: '三步判断', prompt: '把目标、做法和检查方法分别选出来。', fields: workshopValues.map((value, position) => {
      const wrong = [
        ['只要模型说得流畅，就说明它懂了业务规则。', '先让模型执行，发现错误再补规则。'],
        ['只展示最后的回答，不核对输入和过程。', '让模型自行决定能否访问别人的账单。'],
        ['只看回答像不像真的，不查原始资料。', '只测一个成功例子，不检查失败或越权。'],
      ][position];
      const options = [value, ...wrong];
      const shift = (number + position) % 3;
      const rotated = [...options.slice(shift), ...options.slice(0, shift)];
      return {label: ['解决什么', '具体怎么做', '怎样核对'][position], kind: 'select', options: rotated, displayOptions: rotated};
    })},
  };
}

module.exports = {modelChapters: lessons.map(makeChapter)};
