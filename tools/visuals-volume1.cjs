module.exports = {
  'chapter-1': { type: 'branch', title: '算出该找多少钱', nodes: [
    { label: '付款够吗', detail: '函数收到价格和付款额，先判断付款额是否足够。' },
    { label: '钱不够', detail: '立即返回错误，不计算找零。' },
    { label: '钱够了', detail: '付款额减去价格，返回找零金额。' },
  ] },
  'chapter-2': { type: 'sequence', title: '账单备注怎样进 JSON', nodes: [
    { label: '定义字段', detail: '账单的备注字段首字母要大写，才能被 JSON 编码读取。' },
    { label: '写字段名', detail: 'json tag 指定输出时使用的字段名。' },
    { label: '检查输出', detail: '编码后核对备注是否出现在 JSON 中。' },
  ] },
  'chapter-3': { type: 'roles', title: '列表和查找表各做什么', nodes: [
    { label: '保存账单', detail: '需要连续保存和按序查看账单。' },
    { label: 'slice 列表', detail: '追加后接住 append 返回的新 slice。' },
    { label: 'map 查找表', detail: '写入前先 make，读取时检查键是否存在。' },
  ] },
  'chapter-4': { type: 'roles', title: '业务怎样换存储', nodes: [
    { label: '账单业务', detail: '业务只要求查询和保存账单。' },
    { label: '最小接口', detail: '接口只列业务实际需要的方法。' },
    { label: '内存实现', detail: '具有这些方法的内存类型可以用于测试。' },
    { label: '数据库实现', detail: '具有这些方法的数据库类型可以用于运行。' },
  ] },
  'chapter-5': { type: 'sequence', title: '启动时把组件接起来', nodes: [
    { label: '选存储', detail: 'main 先创建实际使用的存储实现。' },
    { label: '建业务', detail: '把存储交给 Service，避免空依赖。' },
    { label: '接请求', detail: '把 Service 交给 Handler 后再启动服务。' },
  ] },
  'chapter-6': { type: 'sequence', title: '错误怎样传到接口', nodes: [
    { label: '底层报错', detail: 'Repo 返回找不到记录等具体原因。' },
    { label: '补充背景', detail: 'Service 用 %w 包住原错误，保留原因。' },
    { label: '分类响应', detail: 'Handler 用 errors.Is 或 As 判断类别，再给出对应响应。' },
  ] },
  'chapter-7': { type: 'branch', title: '多个任务怎样碰同一份数据', nodes: [
    { label: '数据怎么用', detail: '先确认任务是在共享变量，还是在交接数据。' },
    { label: '共享变量', detail: '用互斥锁保护同时读写的状态。' },
    { label: '交接数据', detail: '用 channel 在任务之间传递数据或事件。' },
  ] },
  'chapter-8': { type: 'sequence', title: '取消后让任务退出', nodes: [
    { label: '发出取消', detail: '消费者提前离开时，通知生产者停止发送。' },
    { label: '发送时检查', detail: '生产者等待发送时也监听取消信号。' },
    { label: '等待结束', detail: '确认任务退出，再结束请求或测试。' },
  ] },
  'supplement-go-control-flow-declarations': { type: 'payment', title: '付款后会走哪条路', nodes: [
    { label: '先算差额', detail: '付款额减去价格。' },
    { label: '钱不够', detail: '差额小于 0，返回错误。' },
    { label: '刚好付清', detail: '差额等于 0，找零为 0。' },
    { label: '需要找零', detail: '差额大于 0，返回差额。' },
  ] },
  'supplement-go-real-test-file': { type: 'sequence', title: '让找零规则被测试', nodes: [
    { label: '写测试文件', detail: '把测试函数放进以 _test.go 结尾的文件。' },
    { label: '列四种输入', detail: '检查付清、找零、付款不足和价格无效。' },
    { label: '运行测试', detail: '用 go test ./... 确认用例真的执行。' },
  ] },
  'supplement-go-utf8-string-byte-rune': { type: 'branch', title: '前两个字该怎样取', nodes: [
    { label: '要数什么', detail: '先分清要取两个字节还是两个 Unicode 码点。' },
    { label: '数存储字节', detail: 'len 和字符串切片按 UTF-8 字节计算，可能截断汉字。' },
    { label: '数两个码点', detail: '确认 UTF-8 有效后转成 []rune；组合字符另行处理。' },
  ] },
  'supplement-go-strict-json-contract': { type: 'sequence', title: '接收账单时逐项检查', nodes: [
    { label: '限制大小', detail: '先限制请求体大小并检查重复字段名。' },
    { label: '只收约定字段', detail: '拒绝未知字段，并确认 JSON 后没有第二个值。' },
    { label: '核对金额', detail: '区分缺失、null 和零，并要求金额大于零。' },
  ] },
  'supplement-go-container-contracts': { type: 'roles', title: '账单容器的三个约定', nodes: [
    { label: '返回账单', detail: '先约定空列表输出为 [] 还是 null。' },
    { label: 'slice', detail: '需要隔离调用方修改时，复制元素再返回。' },
    { label: 'map', detail: '按固定顺序展示时，先给键排序。' },
  ] },
  'supplement-go-interface-typed-nil': { type: 'branch', title: 'error 什么时候真是 nil', nodes: [
    { label: '有错误吗', detail: '返回前检查是否真的有错误。' },
    { label: '没有错误', detail: '直接 return nil，不把 nil 指针装进接口。' },
    { label: '确有错误', detail: '返回具体错误指针，让调用方检查。' },
  ] },
  'supplement-go-generics-when-useful': { type: 'branch', title: '哪些代码适合泛型', nodes: [
    { label: '算法相同吗', detail: '先比较实际规则，而不只比较步骤数量。' },
    { label: '业务规则不同', detail: '创建和撤销账单分别保留自己的函数。' },
    { label: '算法真正相同', detail: '取不同 map 的键可以复用一个泛型算法。' },
  ] },
  'supplement-go-module-diagnostics': { type: 'sequence', title: '查清依赖从哪里来', nodes: [
    { label: '核对路径', detail: '查看 go.mod 的 module 路径、导入路径和版本。' },
    { label: '追查来源', detail: '用 go mod why -m 和 go mod graph 查依赖关系。' },
    { label: '检查改动', detail: '运行 tidy 后看差异；verify 只核对下载内容未被改动。' },
  ] },
  'supplement-go-workspace-boundaries': { type: 'sequence', title: '本地能跑，发布也要查', nodes: [
    { label: '查看工作区', detail: '用 go env GOWORK 确认是否启用 go.work。' },
    { label: '单独测试', detail: '用 GOWORK=off 分别测试每个模块。' },
    { label: '核对依赖', detail: '确认依赖版本可获取，replace 没指向本机目录。' },
  ] },
  'supplement-go-error-chain': { type: 'sequence', title: '保留找不到账单的原因', nodes: [
    { label: '底层返回', detail: '查找失败时返回 ErrMissing。' },
    { label: '加上背景', detail: '用 %w 包住原错误，并说明加载哪笔账单失败。' },
    { label: '识别类别', detail: '调用方用 errors.Is 判断是否找不到。' },
  ] },
  'supplement-go-defer-panic-recover': { type: 'roles', title: '错误、清理和意外中断', nodes: [
    { label: '处理函数', detail: '无效金额属于可预料输入，应返回 error。' },
    { label: 'defer', detail: '函数退出时执行已登记的清理动作。' },
    { label: 'recover', detail: '在任务自己的顶层边界接住意外 panic 并记录堆栈。' },
  ] },
  'supplement-go-testing-fuzz-cleanup': { type: 'sequence', title: '找出没想到的输入', nodes: [
    { label: '定一条规则', detail: '支持的字符串编码再解码后应等于原文。' },
    { label: '自动试输入', detail: '给出空串、中文等种子，再让 fuzz 试更多情况。' },
    { label: '留下反例', detail: '发现失败输入后，加入固定回归用例。' },
  ] },
  'supplement-go-memory-model-race': { type: 'sequence', title: '让读写先后有保证', nodes: [
    { label: '发现共用数据', detail: '两个任务同时读写 total 会发生数据竞争。' },
    { label: '建立同步', detail: '用锁保护数据，或通过 channel 传递数据。' },
    { label: '检查运行', detail: 'go test -race 可发现本次运行碰到的竞争。' },
  ] },
  'supplement-go-sync-tool-choice': { type: 'roles', title: '按数据用途选同步工具', nodes: [
    { label: '谁能修改', detail: '先确定每份共享数据由谁修改。' },
    { label: '只做一次', detail: '初始化只执行一次时使用 sync.Once。' },
    { label: '独立计数', detail: '单个数值的原子操作可使用 atomic。' },
    { label: '多个字段', detail: '多个字段要一起满足规则时使用 Mutex。' },
  ] },
  'supplement-go-goroutine-lifecycle': { type: 'sequence', title: '提前停止接收后怎么办', nodes: [
    { label: '通知停止', detail: '消费者不再接收时，先发送取消信号。' },
    { label: '生产者退出', detail: '生产者发送时监听取消，确定停发后关闭通道。' },
    { label: '等待结束', detail: '消费者等待生产者退出，避免留下卡住的任务。' },
  ] },
};
