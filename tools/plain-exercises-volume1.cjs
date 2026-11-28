module.exports = {
  'supplement-go-control-flow-declarations': {
    task: '给 classify 加一个判断：输入超过上限时单独处理。再用 := 在分支里创建一次同名变量，观察问题并改正。',
    accept: '测试负数、零、正常值和超过上限的值。正常处理时，分支里的同名变量不会盖住外面的变量。',
  },
  'supplement-go-real-test-file': {
    task: '新建 settle_test.go，在 TestSettle 中测试刚好付清、找零三文、付款不足和价格无效。',
    accept: '运行 go test ./... 时，四种情况都被测试。成功时核对找零金额；失败时分别认出 ErrInsufficientPayment 和 ErrInvalidPrice。',
  },
  'supplement-go-utf8-string-byte-rune': {
    task: '分别检查“Go”、“中国”和一个无效 UTF-8 字节串，比较它们的字节数、rune 数和截取结果。',
    accept: '能说明字节数与 rune 数为什么不同。截取前先确认位置不会切断文字，或先转成 []rune 再截取。',
  },
  'supplement-go-strict-json-contract': {
    task: '分别测试金额字段缺失、null、零、负数和正数，再测试未知字段、后面多出一份 JSON、重复的 amount_cents、键名大小写不同以及嵌套对象里的重复键。',
    accept: '只有金额为正且格式合格的请求能通过。缺失和 null 都被拒绝；未知字段、多出的 JSON、任意层的重复键以及仅大小写不同的键都被拒绝。',
  },
  'supplement-go-container-contracts': {
    task: '写一个返回独立副本的 Names 方法。再比较 nil slice 和空 slice 转成 JSON 后的结果。',
    accept: '调用方改动 Names 的返回值时，内部数据不变。排序后的输出每次相同，并有测试说明 nil 的含义。',
  },
  'supplement-go-interface-typed-nil': {
    task: '先让函数错误地返回值为 nil 的指针 p，用测试确认 err != nil。然后修改函数，让没有错误时直接返回 nil。',
    accept: '成功时返回的 error 接口确实等于 nil。无法确定类型是否匹配时，类型断言都检查 ok。',
  },
  'supplement-go-generics-when-useful': {
    task: '找两段确实重复的代码，判断它们做的是同一种算法，还是只是写法相似。',
    accept: '能指出类型参数具体省掉了哪段重复代码。类型约束只要求算法会用到的操作。',
  },
  'supplement-go-module-diagnostics': {
    task: '选一个间接依赖，也就是项目没有直接导入、却被其他依赖用到的模块。查清是谁引入它、版本从哪里来，以及现在是否还需要它。',
    accept: '能沿导入关系说明这个依赖从哪里来。运行 tidy 后，go.mod 和 go.sum 只出现预期的改动。',
  },
  'supplement-go-workspace-boundaries': {
    task: '建一个包含两个 Go 模块的临时工作区，让它们一起运行。再设置 GOWORK=off，分别测试两个模块。',
    accept: '两个模块在工作区里能一起运行和测试。设置 GOWORK=off 后，每个模块仍能独立找到依赖并通过测试。',
  },
  'supplement-go-error-chain': {
    task: '让 load 返回错误时带上当前在做什么，再用 errors.Is 检查原来的 ErrMissing 是否还在错误链中。',
    accept: '错误文字说明出错时正在做的操作。调用方用 errors.Is 就能识别 ErrMissing，不需要从错误文字里找关键词。',
  },
  'supplement-go-defer-panic-recover': {
    task: '让 next 分别正常返回、返回业务错误和触发 panic，观察这三种情况的结果。',
    accept: '业务错误按原样返回。panic 只在处理边界变成固定的错误；调用栈只写入内部日志，defer 中的清理也会执行。',
  },
  'supplement-go-testing-fuzz-cleanup': {
    task: '如果编解码器声称能处理任意 string，就给 fuzz 测试加入空串和中文作为起始输入。每次编码再解码，都检查操作成功且结果与原文相同。',
    accept: '普通测试每次都能得到相同结果。fuzz 测试没有靠忽略 panic 才通过；临时资源由 Cleanup 清理。',
  },
  'supplement-go-memory-model-race': {
    task: '把不断查看共享 bool 的代码改成通过 channel 发消息通知。分别运行普通测试和 race 检查。',
    accept: '能指出 channel 在哪里让两个 goroutine 同步。race 检查没有报告数据竞争；代码不靠 sleep 或碰巧合适的执行顺序才通过。',
  },
  'supplement-go-sync-tool-choice': {
    task: '分别为计数器和配置缓存选一个防止并发冲突的工具，并说明为什么适合。',
    accept: '每份共享数据都能说清由谁负责修改。所选工具能保证这份数据应遵守的规则，race 检查也通过。',
  },
  'supplement-go-goroutine-lifecycle': {
    task: '让消费者收到三个值后取消任务，再测试生产者能否在超时前退出。',
    accept: '测试能证明取消后 goroutine 已退出。代码不会重复关闭 channel、卡在发送操作中，也不会空转等待。',
  },
};
