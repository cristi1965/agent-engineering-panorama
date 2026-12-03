const fs = require('fs');
const path = require('path');
const supplementScenes = {
  ...require('./plain-copy-volume1.cjs'),
  ...require('./plain-copy-volume2.cjs'),
  ...require('./plain-copy-volume3.cjs'),
};
const supplementDetails = {
  ...require('./plain-details-volume1.cjs'),
  ...require('./plain-details-volume2.cjs'),
  ...require('./plain-details-volume3.cjs'),
};
const supplementExercises = {
  ...require('./plain-exercises-volume1.cjs'),
  ...require('./plain-exercises-volume2.cjs'),
  ...require('./plain-exercises-volume3.cjs'),
};
const chapterDialogues = {
  ...require('./plain-chapter-dialogue-volume1.cjs'),
  ...require('./plain-chapter-dialogue-volume2.cjs'),
  ...require('./plain-chapter-dialogue-volume3.cjs'),
};
const visuals = {
  ...require('./visuals-volume1.cjs'),
  ...require('./visuals-volume2.cjs'),
  ...require('./visuals-volume3.cjs'),
};
const chapterQuizzes = {
  ...require('./plain-quiz-chapters9-16.cjs'),
  ...require('./plain-quiz-chapters17-24.cjs'),
};
const interviewSummaries = require('./interview-summary-v18.9.cjs');
const frontierSources = require('./frontier-sources-v18.10.cjs');
const foundationSources = require('./foundation-sources-v18.10.cjs');
const agentArchitecture = require('./agent-architecture-v18.10.cjs');
const aiDepth = require('./ai-depth-v18.11.cjs');

// Keep the editorial pass separate from the exercise rubric and code fixtures.
const chapters = [
  ['Go 从函数开始：算找零', '运行结账程序，说清传入价格和付款额后，怎样得到找零或错误。', '先从算找零开始：花 7 文、付 10 文，程序应该给出什么结果？', '陈平安花 7 文买面，付了 10 文，却没收到 3 文找零。程序也要明确算出并返回这个结果。'],
  ['用 struct 表示账单并输出 JSON', '定义账单字段，检查默认值，并控制输出 JSON 时哪些字段可见。', '上一章算出了找零；这一章把一笔账单放进 Go 程序，再输出成 JSON。', '程序里的账单明明有备注，输出成 JSON 时却不见了。先检查字段首字母和 JSON tag（输出时使用的字段名）。'],
  ['保存和查找账单：Slice、Map 与指针', '用 slice 存多笔账单、用 map 按编号查找，并分清修改副本和修改原数据。', '一笔账单已经能读写；现在要保存多笔，并能按编号找到其中一笔。', '追加账单后列表没变，因为没有接住 append 返回的新 slice；没初始化的 map 也不能直接写入。'],
  ['让不同存储方式使用同一接口', '让内存和数据库存储都提供查询、保存两个动作，业务代码就能替换存储方式。', '账单列表能用了；接下来让业务代码不依赖某一种具体存储方式。', '白板上有内存、数据库和测试用的三种存储。业务代码只需要它们都能查询和保存账单。'],
  ['把 Go 项目拆成清楚的包', '分清 module（整个项目）、package（代码分组）和 internal（限制外部引用），并在 main 中连接各部分。', '存储接口确定后，还要在程序启动时创建数据库、业务代码和请求处理器。', '数据库、存储、业务和请求处理器都写好了，却没人把它们连起来。少了这一步，请求一来就会出错。'],
  ['让错误说清原因并正确返回', '区分找不到账单、请求取消和上游超时；保留原始原因，并测试各自应返回什么。', '程序能启动了；接下来让不同的失败返回不同结果。', '数据库找不到记录，接口却一律返回 500。找不到和服务器出错不同，不能让调用方猜。'],
  ['多个 goroutine 同时改数据怎么办', '让多个 goroutine 处理任务，用 WaitGroup 等待完成、mutex 保护共享数据，再用 go test -race 检查冲突。', '错误处理稳定后，账本开始同时处理多笔数据；结果却时对时错。', '两个 goroutine 同时修改总额，汇总结果时多时少。加 sleep 只是碰运气，竞态检查仍会报错。'],
  ['请求取消后，如何让 goroutine 停下来', '用 channel 传结果，用 context 通知取消，并让发送者在接收者离开后及时退出。', '共享数据的问题解决了；页面取消请求后，后台任务也要能停下来。', '页面已经取消请求，后台任务却卡在发送第四笔账单，测试一直等不到结束。'],
  ['接收并检查 HTTP 请求', '用 Gin 读取请求、检查 JSON 字段，从可信身份信息取得用户身份，并返回合适的状态码。', '后台任务能及时结束后，把创建账单的请求接进 HTTP 接口。', '创建账单的请求到了。处理代码没有读取请求内容，还把客户端自己填写的用户编号当成可信身份。'],
  ['请求、业务和数据库各负责什么', '让 Handler 处理 HTTP、Service 判断业务规则、Repository 读写数据，并在启动时连接它们。', '接口已经能收到请求；现在看一笔账单如何从接口走到数据库。', '请求处理器直接写 SQL，授权规则一改，接口和数据库测试都跟着失败。把职责分开才容易定位。'],
  ['保存账单，防止重复记账', '用整数分保存金额，借助事务和唯一约束，让同一请求重发时也只创建一笔账。', '账单能写入数据库了；网络重试时，怎样避免写出两笔？', '创建请求因网络超时又发了一次。两次请求都没看到旧记录，结果写出了两笔账。'],
  ['让 Redis 缓存与数据库保持一致', '数据库更新后正确处理缓存；区分未命中、超时和故障，并避免大量请求同时查库。', '数据库里只有一笔账；接下来要让缓存也显示最新结果。', '账单已经写进数据库，缓存却还说找不到。更新顺序不对时，旧结果还可能重新进入缓存。'],
  ['同时处理多少任务：满了就拒绝', '给同时运行的任务设上限；名额满时立即告知调用方；取消时还回名额，并记录运行数和拒绝数。', '账单事件越积越多；后台处理速度跟不上时，先限制同时处理的数量。', '账单事件越来越多，程序同时只能处理两件事。新请求进来时，满载就明确告诉它现在忙。'],
  ['页面断线后，后台任务怎么办', '用 SSE 持续推送状态；页面断线时清理连接，但别误停仍需完成的后台任务。', '账单在后台处理，页面需要持续收到排队、处理中和已完成的状态。', '账单状态页突然断网，页面收不到后续消息了。连接要清理，后台处理是否继续则要单独决定。'],
  ['一笔账单变慢了：怎样查原因', '分清请求、任务和追踪的编号；用日志看经过、指标看影响范围、追踪看时间花在哪一步。', '账单最终完成了，却比平时慢几秒；接下来查时间花在了哪里。', '账单已完成，却比平时慢几秒。日志、指标和调用追踪各提供一部分线索。'],
  ['上线前检查：配置、数据变更和回退', '检查配置、密钥、服务健康和数据变更；发布后出问题时，确认程序和数据分别怎样恢复。', '新版本让处理变慢；要修复并重新发布，还得顾及已经变化的数据库。', '新版本刚发布，处理时间就超出目标。旧程序还能重新部署，但数据库里的新数据不能直接倒回去。'],
  ['Agent 怎样决定下一步', '看清整条路径：找回现场、整理输入、提出下一步、检查权限、执行并保存结果。', '后端已经能创建账单；现在看 Agent 收到请求后，怎样判断该答复、追问还是调用工具。', '陈平安请模型根据奶茶小票整理账单草稿。此时账本还没有新增记录。'],
  ['回答、追问还是调用工具', '根据目标和当前结果选择下一步；模型提出动作，服务端核对参数、权限和重复请求。', '账单草稿有了；下一步要判断信息是否够用，是否需要调用工具。', '白板上列着流程、技能和工具。真正会修改账本的是 create_bill，调用前必须检查。'],
  ['会话中断后怎样恢复', '区分完整任务记录与当前模型输入；保存步骤和调用编号，重启后先查旧结果。', '写账请求发出后，后台程序突然退出。账单可能已写入，只是结果没送回来。', '后台程序突然退出，页面还显示运行中。先确认刚才的账单有没有写入，再决定是否重试。'],
  ['记忆、会话压缩与缓存命中', '分清长期记忆、完整会话和当前输入；压缩可回查，前缀缓存与业务结果缓存分别处理。', '任务恢复时只要确认奶茶分类，没必要带上整仓规则和其他客户的案例。', '只需确认奶茶分类，陈平安却给模型塞进大量无关材料，还混入别人的资料。'],
  ['工具权限怎样逐层检查', '核对身份、目标、动作和审批；限制文件与网络，执行前再次确认。', '工具自称只读，但实际可能写账。服务端必须自己核对权限。', '工具列表写着“只读”，可这只是工具自己提供的说明，不能代替服务端的授权检查。'],
  ['失败后怎样查清楚、避免重犯', '执行前留出次数和费用；记录错误与过程；用只读回放和固定例子检查修改是否有效。', '两个后台程序都看到额度还够；若先执行后记账，就可能超过上限。', '额度只剩一次，两名执行者却同时准备开始下一次调用。先预留额度，才不会一起超支。'],
  ['让 AI 改代码，也要经过检查', '先写清需求，让 AI 在独立工作区修改；运行测试、审查结果，最后由人决定是否合并。', '账单金额校验有漏洞；仓库里已有未提交改动，修复要在独立工作区进行。', '用户仓库里有未提交的改动。让 AI 修代码前，先给它一个独立工作区，避免覆盖原有内容。'],
  ['把整套账单 AI 服务接起来', '把接口、数据库、后台任务、工具权限、人工确认和故障检查连起来；验证重试不会重复写账。', '修复已发布。创建账单的请求超时后又发了一次，服务端要认出它们其实是同一次请求。', '网络超时后，客户端重发创建账单的请求。系统要避免重复写入，也不能混淆不同用户的账单。'],
];

const chapterNotes = [
  ['函数接收输入，成功时返回结果，失败时返回错误。', '结账函数收到价格和付款额。钱够就返回找零；钱不够就返回错误，让调用它的代码知道发生了什么。'],
  ['struct 定义账单字段，JSON tag 决定输出时使用的字段名。', '把 struct 当成一张表格：每个字段是一栏。字段是否公开、JSON tag 怎样写，会影响输出的 JSON。'],
  ['slice 是可追加的列表；map 用键查值；指针让代码指向原数据。', '用 slice 放一排账单，用 map 按编号找到一笔。修改副本不会自动改原数据；共享底层数据时则可能互相影响。'],
  ['接口只写业务需要的动作，不要求知道具体实现。', '业务代码只要求存储对象会查询和保存。它可以是内存存储，也可以是数据库存储；换实现时业务逻辑不用重写。'],
  ['module 是整个 Go 项目，package 是代码分组，main 负责启动和连接各部分。', '把项目看成一家公司：不同包负责不同事情。main 在启动时创建所需对象，再按依赖关系把它们连接起来。'],
  ['保留错误的原始原因，到接口出口再决定怎样回应。', '数据库找不到记录和请求超时是两种问题。代码要保留原始错误，最后由 HTTP 接口返回合适的状态码。'],
  ['多个 goroutine 修改同一数据时，要安排同步。', 'goroutine 是 Go 中可同时运行的任务。两个任务同时改同一个总额，结果可能出错；用锁或单一负责人来保护它。'],
  ['启动后台任务时，也要安排它怎样结束。', 'channel 用来传结果，context 用来传取消或超时信号。页面离开后，发送者不能一直卡着，要能收到取消并退出。'],
  ['请求能读出来，还要检查格式、身份和权限。', 'HTTP 接口收到 JSON 后，先检查字段，再从服务端可信的认证信息识别用户；不能直接相信请求里自填的身份。'],
  ['Handler 接请求，Service 判断规则，Repository 读写数据。', '处理请求时先读参数，再按业务规则决定能否操作，最后访问数据库。分开职责后，出错时更容易找到是哪一步。'],
  ['金额用整数分保存；同一请求重发也只能记一次账。', '事务让一组数据库改动一起成功或失败。唯一约束拦住重复写入；即使两个请求同时到达，也不能产生两笔账。'],
  ['数据库保存真实结果，缓存保存可重新生成的快速副本。', 'Redis 缓存能让查询更快，但可能过期。数据库更新后，要按正确顺序处理缓存，不能让旧数据重新盖住新数据。'],
  ['同时运行的任务数要有限制，满了就明确拒绝。', '给后台处理设置名额。名额满时不要无限排队；任务结束或取消后把名额还回去。'],
  ['页面断线和后台任务取消是两件事。', 'SSE 是服务端持续向页面推送消息的方式。页面断线时清理连接；账单是否继续处理，要看业务是否明确要求取消。'],
  ['日志看经过，指标看范围，追踪看哪一步耗时。', '日志记录具体发生了什么；指标统计有多少请求受影响；Trace 把一次请求经过的步骤串起来，帮助定位慢在哪里。'],
  ['发布前检查程序和数据，出问题时分别安排恢复。', '旧程序可以重新部署，但数据库里的新数据未必能直接退回旧格式。发布前要试过恢复方法。'],
  ['模型可以给建议，真正执行由程序检查并决定。', '模型能把小票整理成草稿，但它可能写错。服务端先检查金额、身份和权限，再决定是否写入账本。'],
  ['流程安排步骤，Tool 执行具体动作；写入前先检查权限。', 'Tool 是程序提供的具体操作，例如 create_bill。模型可以提出调用请求，服务端负责核对参数、权限和重复请求。'],
  ['一次任务叫 Run，一步操作叫 Step；重启后先查旧结果。', '后台程序可能在写入后、回传结果前退出。重启时先用原来的调用编号查回执，别直接再写一次。'],
  ['只给模型当前任务需要、来源可信的材料。', '要确认奶茶分类，就给相关规则和这笔账单。别把整仓文件或其他客户的数据一起放进去。'],
  ['工具自称只读，也要由服务端核对它能做什么。', '只读标签只是说明，不能当成授权。服务端要按当前用户、当前任务和工具实际动作检查权限。'],
  ['调用前预留额度，失败后留下可核对的记录。', '两个任务若同时看到“还剩一次”，可能一起超支。先原子地占用额度，结束后再记实际用量。'],
  ['AI 在独立工作区改代码，测试通过后由人确认。', '用户仓库里可能已有未提交的工作。让 AI 在单独的副本里修改和测试，审查通过后再决定是否合并。'],
  ['从入口到后台都认同一请求，避免重试时重复写入。', '请求超时不等于写入失败。客户端重试时，服务端要用稳定编号找回原任务和结果。'],
];

const chapterEndings = [
  ['付 10 文买 7 文的面，函数返回 3 文；钱不够时返回错误。', '会处理一次结账后，下一章把账单读进程序并输出 JSON。'],
  ['字段首字母和 JSON tag 都改对后，备注能按预期出现在输出里。', '一笔账单能读写了；下一章要保存、查找多笔账单。'],
  ['追加后接住新 slice，写 map 前先初始化；共享数据也要说清楚。', '数据能存了；下一章让业务代码不依赖某一种存储方式。'],
  ['内存、数据库和测试用的存储都提供查询与保存，业务代码可以换实现。', '各部分都有了；下一章在 main 中把它们连接起来。'],
  ['程序启动时，各部分按顺序创建并连接，请求不再遇到空依赖。', '服务能启动了；下一章让不同错误得到不同回应。'],
  ['找不到、取消和超时分别处理；同一个错误只在合适的位置记录一次。', '错误能说清了；下一章同时处理多笔账单，检查共享数据是否安全。'],
  ['不用 sleep 猜执行顺序；共享总额由一个负责人修改，或用锁保护。', '数据竞争解决了；下一章处理请求取消后的任务退出。'],
  ['请求取消后，发送结果的 goroutine 也能及时退出。', 'Go 基础部分到这里结束；下一章让账单进入 HTTP 接口。'],
  ['接口先检查请求，再核对身份和权限，最后返回对应状态码。', '请求接进来了；下一章把接口、业务和数据库的职责分开。'],
  ['Handler、Service 和 Repository 各做自己的事，问题更容易定位。', '账单写入数据库后，下一章处理网络重试造成的重复请求。'],
  ['同一创建请求即使重发，也只会生成一笔账单。', '数据库结果正确了；下一章让 Redis 缓存也保持更新。'],
  ['数据库更新后，旧缓存不会再盖住新结果。', '查询结果正确了；下一章控制后台任务的并发数量。'],
  ['同时运行的任务有上限，满了就明确拒绝，并记录拒绝情况。', '后台处理有了上限；下一章把处理状态持续推送给页面。'],
  ['页面断线时清理推送连接，后台账单仍按业务规则继续处理。', '状态能持续推送了；下一章排查一笔账单为什么变慢。'],
  ['日志、指标和追踪一起指出了最耗时的步骤。', '找到慢的地方后，下一章安排修复、发布和故障回退。'],
  ['发布前试过程序回退和数据恢复，出问题时知道先做什么。', '可靠后端已经具备；下一章让 AI 先整理草稿，写账仍由程序控制。'],
  ['模型只给草稿，账本没有因为一句模型回答就被修改。', '草稿准备好了；下一章检查真正会修改账本的工具。'],
  ['确认了哪个工具会写账，以及调用前要检查什么。', '工具可以调用了；下一章处理调用中断后结果不明的问题。'],
  ['第一次写账是否成功还没查清，先暂停重试，去查原调用的结果。', '任务能恢复了；下一章只给模型当前步骤需要的材料。'],
  ['只保留当前步骤需要、来源可信的材料。', '材料范围确定了；下一章检查工具权限和运行环境。'],
  ['工具的自我说明没有替代服务端的权限检查。', '权限守住了；下一章安排调用额度和故障记录。'],
  ['额度先预留，实际用量后核对；结果不明时保留待查记录。', '故障过程能查清了；下一章让 AI 在独立工作区修改代码。'],
  ['AI 的改动留在独立工作区，测试和人工审查后才决定是否合并。', '代码修好并发布了；最后一章检查整个账单服务如何处理重复请求。'],
  ['同一请求重发只对应同一任务，结果不明时先核对，不直接重复写账。', '接口、数据库、后台任务和 AI 工具已经连起来；可用真实请求检查重试、权限与故障恢复。'],
];

const workshopCopy = [
  [['先弄清价格、付款额、找零和钱不够时的错误。', '运行程序，再分别试付款够、刚好够和不够。', '核对三次的找零和错误是否都对。']],
  [['先确认账单有哪些字段，输出时该显示哪些。', '把请求转成账单，再测试缺字段、金额不对和正常输入。', '说清 JSON 格式检查和账单规则检查各由谁负责。']],
  [['用 slice 存一列数据，map 按名字查数据；修改时注意是否共享原数据。', '运行示例，追加姓名和分数，再查询不存在的名字。', '核对追加结果，并分清“分数为零”和“名字不存在”。']],
  [['业务只要求存储对象会查询和保存，不依赖具体类型。', '用数据库版和测试版存储运行同一套业务测试。', '确认测试能换入假存储，并检查存储报错后的结果。']],
  [['分清项目路径、代码包和 internal 的引用范围。', '建立示例包，试一次允许的导入和一次不允许的导入。', '说清哪些包能导入，main 怎样把各部分连起来。']],
  [['保留原始错误，再按错误类型决定回应。', '给错误处理写测试，覆盖找不到、取消和超时。', '确认找不到账单返回 404，取消时不继续写响应。']],
  [['后台任务可以同时运行，修改共享数据时要同步。', '实现并发处理，测试非法上限、任务失败和取消。', '确认同时运行数不超上限，任务都退出且没有数据竞争。']],
  [['谁负责关闭 channel、谁负责通知取消，先说清楚。', '实现可取消的发送和接收，并测试接收者提前离开。', '确认发送者负责关闭 channel，取消后后台任务都退出。']],
  [['接口收什么', '失败时回什么', '怎样验证'],
   ['检查请求字段、登录用户身份和返回状态码', '分清参数错 400、未登录 401、无权限 403、找不到 404', '用 httptest 发模拟请求，检查状态码和响应内容']],
  [['三层各做什么', '测试怎样替换数据库', '依赖怎样传进去'],
   ['接口接请求，服务处理规则，数据层读写数据库', '用假数据层替换真实数据库，单独测试服务规则', '通过构造函数把数据层交给服务，不在服务里自己创建']],
  [['哪些操作一起完成', '怎样防止重复', '失败怎样验证'],
   ['账单和待发送事件放进同一事务，成功一起成功，失败一起回滚', '同一请求使用固定编号，再用数据库唯一约束防重复', '模拟中途失败和重复提交，确认不会留下半笔账或两笔账']],
  [['缓存怎样读写', '缓存坏了怎么办', '旧结果晚回来怎么办'],
   ['先查缓存，没命中再查数据库；写入时核对版本，防旧值覆盖新值', '缓存不可用时明确是否转查数据库，并限制并发避免压垮数据库', '让旧查询晚返回，验证它不能覆盖较新的缓存']],
  [['同时最多跑多少', '取消后怎样收尾', '怎样看是否过载'],
   ['设定同时运行的上限，满了立即返回忙碌错误', '拿到名额后先检查是否已取消；执行中收到取消信号要及时结束并归还名额', '记录有多少请求被拒、目前有多少任务正在运行']],
  [['重连怎样接着收', '断线后关什么', '怎样查资源没泄漏'],
   ['给每条 SSE 消息编号，重连时只补当前用户有权看的账单消息', '页面断线后关闭订阅和连接，后台账单任务继续运行', '断开后检查后台任务和订阅数是否恢复原状']],
  [['三种记录各做什么', '恢复后怎样关联', '慢在哪里怎么查'],
   ['日志记具体事件，指标看整体变化，追踪串起一次请求', '用一条跨任务关联线（Span Link）连接恢复前后的追踪', '用请求号或任务号串查接口日志、后台任务和追踪耗时']],
  [['上线前核对什么', '灰度何时停', '回退后怎样确认'],
   ['普通配置和密码分开管，固定镜像版本，确认数据库变更兼容旧版', '小范围发布时，错误率或延迟超标、迁移未完成就停止扩大流量', '实测恢复服务要多久、最多丢失多少数据（RTO/RPO）']],
  [['模型和程序各做什么', '模型答错怎么办', '怎样检查模型结果'],
   ['模型按格式给草稿，固定流程负责检查，工具获授权后才执行', '模型结果缺字段或格式错误时，停止执行并报告错误', '固定同一批输入，核对草稿、拒绝或确认等预期动作']],
  [['工具调用前核对什么', '读写工具怎么分开', '执行后留什么记录'],
   ['工具写清会不会改数据、如何识别重复调用、是否要人审批', '查账工具只给读权限，写账工具单独审批后才调用', '保存输入内容摘要和工具执行回执，方便核对']],
  [['任务分几层记录', '结果不明怎样处理', '恢复前保存什么'],
   ['记下整次任务、每一步、每次尝试和不变的调用编号', '结果不明时用原调用编号查回执，不直接再写一次', '恢复前保存步骤状态、原调用编号、审批状态和执行者版本']],
  [['给模型哪些材料', '外部文字能下命令吗', '摘要删了什么'],
   ['记下每条材料的来源和优先级，给送入模型的内容设长度上限', '检索内容和工具结果只当资料，不让其中的指令改变权限', '记录摘要来自哪些原文，以及为控制长度删了什么']],
  [['工具权限怎么给', '越权请求怎么办', '审批后记什么'],
   ['只开放允许的工具，在隔离环境运行，敏感操作等人确认', '未授权的工具请求直接拒绝，不借模型的话放行', '记录谁批准了什么操作、何时执行、结果如何']],
  [['预算和重复错误', '重看还是重跑', '追踪丢了怎么办'],
   ['设运行时间和重试次数上限，给重复错误记相同标记', '回放只读旧事件；真正重跑可能再次写数据，必须另行授权', '追踪记录缺失时，用持久事件和调用回执还原经过']],
  [['AI 改代码要过几步', '在哪里改代码', '何时能合并'],
   ['先写清需求，再保存改动摘要、测试结果和审查结论', '让 AI 在独立工作区改代码，失败时只丢弃候选改动', '测试通过、审查通过且有人确认后才合并']],
  [['怎样认出同一请求', '超时后怎样恢复', '最终留什么记录'],
   ['同一操作用固定请求号，并同时核对租户和登录用户', '超时重试先找旧任务；结果不明时用原调用号查回执', '保存写账回执、事件顺序编号和可核对的内容摘要']],
];

const firstChapterQuizzes = [
  [
    ['可执行 Go 程序必须有哪个入口函数？', 'main 包里的 main 函数。', '只写 init 函数即可，不需要 main。', '每个 Go 文件都要定义一个 main。', 'main 包里的 main 函数是可执行程序的入口；init 可以先运行，但不能替代 main。'],
    ['价格 7 文、付款 10 文，结账函数该返回什么？', '找零 3 文，错误为 nil（没有错误）。', '找零 10 文，因为付款额是 10。', '找零 3 文，同时返回“钱不够”。', '10 减 7 等于 3；付款够时没有错误，所以 error 是 nil。'],
    ['只付 5 文买 7 文的面，该怎么办？', '返回钱不够的错误，不把负数当找零。', '返回 -2 文找零，让调用者自己判断。', '返回 0 文找零，假装结账成功。', '付款不足是失败情况，应明确返回错误。'],
  ],
  [
    ['为什么小写字段没有出现在 JSON 中？', 'Go 的 JSON 编码器默认只读取首字母大写的公开字段。', '因为 JSON 不允许字段名使用小写字母。', '因为金额为零时会隐藏所有字段。', '字段在 Go 里要公开，JSON 编码器才能读取；JSON tag 只改输出名字。'],
    ['账单金额默认是 0，能直接保存吗？', '不能只看默认值；还要检查业务是否允许 0 元账单。', '能。Go 的零值一定符合业务规则。', '不能。Go 不允许创建金额为 0 的 struct。', '零值让对象容易创建，但不代表这笔账单通过业务校验。'],
    ['创建账单时，用户 ID 应从哪里来？', '从服务端验证过的登录身份取得。', '直接相信请求 JSON 里的 user_id。', '用上一笔账单的 user_id。', '客户端能改自己发来的 JSON，身份必须由服务端验证。'],
  ],
  [
    ['为什么要保存 append 返回的新 slice？', '它保存追加后的长度，也可能指向新数组。', 'append 会自动更新所有 slice 变量，不用接返回值。', '只有扩容时才接返回值，没扩容可以忽略。', '每次都接住 append 的返回值，才能得到追加后的 slice。'],
    ['为什么 nil map 不能直接写入？', 'nil map 可以读取，但写入前要用 make 初始化。', 'nil map 不能读，但可以直接写入。', '只要键是字符串，nil map 就能写。', 'make 创建可写的 map；未初始化的 map 只能安全读取。'],
    ['map 查不到键时，怎样与“值刚好是零”区分？', '接住第二个返回值 ok；false 表示键不存在。', '只看返回的数字是不是 0。', '先把 map 中所有值改成非零。', 'map 查询会同时给值和是否存在；零值不等于键不存在。'],
  ],
  [
    ['谁来定义业务需要的存储接口？', '使用接口的业务代码按需要定义，保持方法少而明确。', '每个存储实现都各自定义一个大型接口。', '数据库驱动自动决定业务接口有哪些方法。', '业务只需要查询和保存，就只写这两个动作。'],
    ['值和指针实现接口时，方法有什么区别？', '值接收者的方法两者都有；指针接收者的方法只有指针有。', '值和指针永远有完全相同的方法。', '指针接收者的方法只能由值调用，指针反而不能用。', '方法属于值还是指针，会影响它能否满足接口。'],
    ['把一个类型放进另一个类型，等于继承吗？', '不等于；组合可以复用行为，但不会建立父子类型关系。', '等于；外层类型自动成为内层类型的子类。', '等于；Go 会自动复制内层类型的所有字段定义。', '组合是把对象放在一起使用，不是建立继承关系。'],
  ],
  [
    ['module、package、internal 分别管什么？', 'module 管项目路径和依赖，package 分组代码，internal 限制外部导入。', '三个词都只是不同写法，作用相同。', 'package 管版本，module 只管文件夹名字。', '这三个概念分别处理项目依赖、代码分组和导入范围。'],
    ['为什么业务代码不直接依赖 Gin？', '这样业务规则能脱离 HTTP 框架单独测试和复用。', '因为 Gin 不能接收 HTTP 请求。', '因为业务代码只能写在 main 包里。', 'Gin 负责 HTTP；业务规则尽量只依赖 Go 的通用类型。'],
    ['main 在项目启动时负责什么？', '创建各部分并连接依赖，然后启动服务。', '负责放下全部业务判断和数据库查询。', '只负责打印一行欢迎文字。', 'main 像装配处，把已定义的部分按顺序连接起来。'],
  ],
  [
    ['为什么不靠错误文字判断错误类型？', '错误文字可能变化；用 errors.Is 或 errors.As 判断原始原因。', '因为 Go 错误没有文字。', '因为所有错误文字都一定相同。', '文字给人看，程序判断应使用稳定的错误类型或标记。'],
    ['普通业务失败应该使用 panic 吗？', '不应该；付款不足等可预期情况应返回 error。', '应该；所有失败都用 panic 更省代码。', '应该；只要 HTTP 返回失败就必须 panic。', 'panic 留给程序无法继续的异常状态，普通失败返回 error。'],
    ['服务器返回 500 时，能把内部错误原文发给用户吗？', '不能；只给稳定的公开错误信息，详细原因留在受控记录里。', '能；把堆栈完整返回，方便前端定位。', '能；只要前端不显示，接口返回原文就安全。', '接口响应可能被直接读取；内部错误和堆栈留在受控记录里。'],
  ],
  [
    ['Go 的 P 就是一颗物理 CPU 核吗？', '不是；P 是 Go 调度程序的资源，不等于某颗物理核心。', '是；每个 P 永远绑定同一颗物理核心。', '是；P 的数量只能等于电脑核心数。', 'P 影响 Go 代码同时执行的能力，不能直接当成物理 CPU 核。'],
    ['通过 channel 传消息后，别的共享变量会自动安全吗？', '不会；channel 之外的共享变量仍要单独同步。', '会；用了 channel 就不可能发生数据竞争。', '会；只要有接收者，任何变量都能并发写。', 'channel 只协调经过它的消息，不会自动保护其他变量。'],
    ['go test -race 通过，就能证明所有并发路径都安全吗？', '不能；它只检查这次测试实际运行到的路径。', '能；一次通过就覆盖所有可能的执行顺序。', '能；不运行代码也能检测全部竞态。', '竞态检查有用，但还要让测试覆盖关键并发路径。'],
  ],
  [
    ['谁应该关闭 channel？', '能确认以后不再发送的一方负责关闭。', '任意接收者觉得够了就关闭。', '每个发送者各关闭一次。', '关闭后再发送会出错，因此关闭者必须知道发送已经结束。'],
    ['select 有多个分支可执行时，会保证哪个先执行吗？', '不会；不要依赖它总是先处理某一个分支。', '会；代码写在最上面的分支总是先执行。', '会；取消分支总是自动优先。', '多个分支都准备好时，select 不提供业务上的优先顺序。'],
    ['context 可以强行杀掉 goroutine 吗？', '不能；它只发取消信号，任务要自己检查并退出。', '能；调用 cancel 就会立刻杀掉所有任务。', '能；只要 channel 关闭，context 就会杀掉进程。', '取消信号要被任务主动处理，才能结束 goroutine。'],
  ],
];

const simpleWrongChoices = new Map([
  ['还没运行就逐字抠语法', '先背函数写法，不运行结账程序。'],
  ['金额使用 float64', '把金额存成可能有小数误差的 float64。'],
  ['以为 binding 通过就代表业务合法', '只要 JSON 能读出来，就不再检查金额等业务规则。'],
  ['调用 append 后忘了接住返回的新 slice', '调用 append 后，不保存返回的新 slice。'],
  ['读取 map 时只看零值，不检查键是否真的存在', '只看查到的值，不检查键是否存在。'],
  ['接口由实现方定义成巨型清单', '把所有存储动作都塞进一个大接口。'],
  ['为了一处重复就引入泛型', '只因为一处代码相似，就改成泛型。'],
  ['把 go.mod 误解成只准导入本模块', '以为有 go.mod 就不能导入外部包。'],
  ['业务层反向依赖 Gin 或 SQL 行', '让业务代码直接依赖 Gin 的请求对象或数据库结果。'],
  ['比较 `err.Error()`', '只比较错误文字，不保留原始错误。'],
  ['把 panic 当普通错误处理', '把所有普通错误都交给 panic 处理。'],
  ['fire-and-forget goroutine', '启动后台任务后，不管它何时结束。'],
  ['用 Sleep 协调并发', '用等待几毫秒来猜后台任务是否完成。'],
  ['把 context 放进 struct 长期保存', '把本次请求的取消信号长期存在对象里。'],
  ['忽略 ctx.Err', '收到取消信号后仍继续处理。'],
]);

function plainWrongChoice(option) {
  if (simpleWrongChoices.has(option)) return simpleWrongChoices.get(option);
  if (option.startsWith('只处理成功路径：')) return '只检查成功情况，不测试出错时的结果。';
  if (option.startsWith('只写代码，不执行本章要求的验证：')) return '只写代码，不运行要求的测试。';
  if (option.startsWith('只看输出，不核对本章验收边界：')) return '只看程序有没有输出，不检查结果是否正确。';
  if (option.startsWith('把“') && option.includes('只记成功日志')) return '只记录成功结果，不处理失败情况。';
  if (option.startsWith('跳过“') && option.includes('上线后再凭感觉补救')) return '跳过这项检查，等出问题后再补。';
  return option;
}

const supplementTitles = {
  'supplement-go-control-flow-declarations': '用 if、switch 处理不同情况',
  'supplement-go-real-test-file': '把测试写进 _test.go 文件',
  'supplement-go-utf8-string-byte-rune': '一个汉字可能占多个字节',
  'supplement-go-strict-json-contract': '严格检查收到的 JSON',
  'supplement-go-container-contracts': '空列表和空映射也要按约定返回',
  'supplement-go-interface-typed-nil': '接口不为 nil，里面的值也可能是 nil',
  'supplement-go-generics-when-useful': '只在操作相同时使用泛型',
  'supplement-go-module-diagnostics': '先检查 module 路径和导入路径',
  'supplement-go-workspace-boundaries': '本地工作区配置不能当发布配置',
  'supplement-go-error-chain': '保留并识别原始错误',
  'supplement-go-defer-panic-recover': '只在程序边界处理 panic',
  'supplement-go-testing-fuzz-cleanup': '除了固定例子，还要检查通用规律',
  'supplement-go-memory-model-race': '没有同步就不能依赖执行顺序',
  'supplement-go-sync-tool-choice': '先决定谁负责修改，再选择同步方式',
  'supplement-go-goroutine-lifecycle': '启动 goroutine 时就安排退出方式',
  'supplement-go-io-boundaries': '先看请求数据怎样传递',
  'supplement-go-http-client-server': 'HTTP 客户端要设置超时并检查响应',
  'supplement-go-httptest-contract': '不占端口也能测试 HTTP',
  'supplement-backend-09-authn-oidc': 'JWT 与 OIDC：身份信息从哪里来',
  'supplement-backend-09-object-authz': '验证身份后，还要检查能否操作这笔账',
  'supplement-backend-09-http-boundary': '中间件的执行顺序与服务关闭步骤',
  'supplement-backend-10-tenant-defense': '租户身份不能只靠请求 Header',
  'supplement-backend-11-transaction-helper': '提交事务后没收到结果，怎样确认是否成功',
  'supplement-backend-11-isolation-locks': '更新账单时，怎样分清冲突和找不到',
  'supplement-backend-11-connection-pool': '连接池能同时处理多少请求',
  'supplement-backend-11-outbox-inbox': '用 Outbox/Inbox 记录和去重消息投递',
  'supplement-backend-13-worker-pool': '固定人数处理任务：队列满了怎么办',
  'supplement-backend-13-resilience': '请求太多时：少接、少排、重试还是暂停',
  'supplement-backend-14-stream-slow-client': '消息推太快，页面接不住怎么办',
  'supplement-go-benchmark-profile-trace': '程序慢在哪里：先计时，再查计算和等待',
  'supplement-backend-15-observability-slo': '怎样判断服务快不快、稳不稳',
  'supplement-go-daily-tooling-gate': '每次提交都跑同一套检查',
  'supplement-go-lifecycle-graceful-shutdown': '服务启动和关闭时要做什么',
  'supplement-backend-16-config-container': '配置和密码怎样安全交给容器',
  'supplement-backend-16-deploy-restore': '改了数据库后，出问题怎样回退',
  'supplement-backend-16-release-gates': '上线前，分层检查整条链',
  'supplement-go-ai-01': '调用模型超时了，服务怎样应对',
  'supplement-go-ai-02': '模型给出的 JSON 也要检查',
  'supplement-go-ai-03': '重复请求先去重，再核对谁能看任务',
  'supplement-go-ai-04': '模型想用工具，服务端先检查权限',
  'supplement-go-ai-05': '任务换人处理后，旧执行者不能再写',
  'supplement-go-ai-06': '页面重连后，只补漏掉的消息',
  'supplement-go-ai-07': '出错后，留下能查清原因的记录',
  'supplement-go-ai-08': '交付前，测完账单 AI 服务的关键风险',
  'supplement-dewu-agent-gateway': '聊天、任务调度、工具和模型入口各做什么',
  'supplement-deepseek-plugin-effects': '插件启动失败，要清理已登记的部分',
  'supplement-harness-tool-contract-gate': '找到工具之后，还要核对身份和权限',
  'supplement-deepseek-subagent-drain': '停止整组 AI 任务，要先停子任务',
  'supplement-harness-approval-reservation': '先核对请求，再占用一次性审批',
  'supplement-harness-run-step-checkpoint': '整次任务和每一步，要分别记录',
  'supplement-workbench-revocable-context': '来源变了，旧材料不能继续用',
  'supplement-workbench-capability-truth': '界面能点，不代表后台功能已接通',
  'supplement-deepseek-compaction-transaction': '摘要中断后，怎样知道做到哪一步',
  'supplement-dewu-data-minimum': '金额由程序算，模型负责解释',
  'supplement-harness-mcp-untrusted-adapter': '接上 MCP 工具后，权限仍要自己检查',
  'supplement-harness-sandbox-data-policy': '隔离工具时，也要保护密码和输出',
  'supplement-dewu-log-evidence': '日志没看全，先别下结论',
  'supplement-dewu-ai-review-gate': 'AI 提出的测试点，要去重和核实',
  'supplement-harness-budget-ledger': '先留出调用额度，结束后记实际用量',
  'supplement-harness-signed-manifest-envelope': '固定检查记录，再单独签名',
  'supplement-harness-replay-eval-matrix': '重看记录、模拟过程、重新执行有何不同',
  'supplement-harness-durable-event-spine': '追踪记录可能丢，任务事件要保存',
  'supplement-dewu-spec-harness': '先写清需求和检查方法，再让 AI 改代码',
  'supplement-harness-candidate-lifecycle': 'AI 在独立工作区改代码',
  'supplement-harness-handler-worker-skeleton': '接口先记下任务，后台程序再执行',
};

const supplementGoals = {
  'supplement-go-control-flow-declarations': '让程序根据输入走对分支，并用不同输入验证。',
  'supplement-go-real-test-file': '写一个会失败的测试，再修代码让它通过。',
  'supplement-go-utf8-string-byte-rune': '数清汉字的字节和字符，避免把备注截坏。',
  'supplement-go-strict-json-contract': '拒绝多余、重复或格式不对的请求字段。',
  'supplement-go-container-contracts': '说明空值、顺序和共享数据时，调用方会看到什么。',
  'supplement-go-interface-typed-nil': '检查接口值的类型和值，避免把空指针当成有效对象。',
  'supplement-go-generics-when-useful': '只有几处代码做同一件事时，才考虑用泛型合并。',
  'supplement-go-module-diagnostics': '导入失败时，先检查项目路径和包路径。',
  'supplement-go-workspace-boundaries': '本地能运行，还要确认发布时能独立构建。',
  'supplement-go-error-chain': '错误往上传时，保留原始原因供程序判断。',
  'supplement-go-defer-panic-recover': '普通失败返回 error，只有合适的外层才拦截 panic。',
  'supplement-go-testing-fuzz-cleanup': '固定测试检查已知情况，模糊测试寻找没想到的输入。',
  'supplement-go-memory-model-race': '用同步保证顺序，不靠 sleep 或日志碰运气。',
  'supplement-go-sync-tool-choice': '先决定谁能修改共享数据，再选锁或 channel。',
  'supplement-go-goroutine-lifecycle': '每启动一个后台任务，都写清完成和取消时怎样退出。',
  'supplement-go-io-boundaries': '弄清数据从请求流向哪里，再决定怎样读取和写入。',
  'supplement-go-http-client-server': '发请求时设置超时，收到响应后检查状态并关闭 Body。',
  'supplement-go-httptest-contract': '用进程内测试检查路由、状态码和响应内容。',
  'supplement-backend-09-authn-oidc': '令牌能拆开不等于可信，还要验证签名和来源。',
  'supplement-backend-09-object-authz': '确认是谁之后，还要确认他能否操作这笔账。',
  'supplement-backend-09-http-boundary': '让请求处理按正确顺序执行，停服时等进行中的请求结束。',
  'supplement-backend-10-tenant-defense': '租户编号要来自可信身份，并在查库时再次限制。',
  'supplement-backend-11-transaction-helper': '提交后没收到回信时，先查数据库，别直接重试写入。',
  'supplement-backend-11-isolation-locks': '先确认账单是否存在，再判断是不是版本被别人改过。',
  'supplement-backend-11-connection-pool': '计算所有服务实例合起来会占用多少数据库连接。',
  'supplement-backend-11-outbox-inbox': '账单和待发消息一起保存，收消息时按编号去重。',
  'supplement-backend-13-worker-pool': '固定处理人数和等待队列，满了就拒绝新任务。',
  'supplement-backend-13-resilience': '区分限制新请求、缩短队列、重试和暂时停用故障服务。',
  'supplement-backend-14-stream-slow-client': '页面接收太慢时，限制积压并决定何时断开。',
  'supplement-go-benchmark-profile-trace': '先测出慢的地方，再判断是计算还是等待。',
  'supplement-backend-15-observability-slo': '用实际延迟和失败率判断服务是否达到目标。',
  'supplement-go-daily-tooling-gate': '每次提交都运行相同检查，让失败能定位到具体步骤。',
  'supplement-go-lifecycle-graceful-shutdown': '启动时连好依赖，关闭时停止接新请求并等旧任务结束。',
  'supplement-backend-16-config-container': '把普通配置与密码分开，密码只交给需要它的进程。',
  'supplement-backend-16-deploy-restore': '提前练习程序回退和数据恢复，别等故障才试。',
  'supplement-backend-16-release-gates': '从单元测试到真实链路，逐层检查后再发布。',
  'supplement-go-ai-01': '模型调用可能超时或失败，先把错误变成稳定结果。',
  'supplement-go-ai-02': '模型输出即使长得像 JSON，也要逐字段检查。',
  'supplement-go-ai-03': '先按租户和请求编号找原任务，再核对输入与查看权限。',
  'supplement-go-ai-04': '模型可以请求工具，服务端决定能否执行。',
  'supplement-go-ai-05': '任务交给新执行者后，阻止旧执行者继续写入。',
  'supplement-go-ai-06': '每条消息编号，页面重连时只补没收到的部分。',
  'supplement-go-ai-07': '记录错误和版本，再用固定例子检查改动。',
  'supplement-go-ai-08': '把重复请求、权限和故障恢复一起测完。',
  'supplement-dewu-agent-gateway': '从用户发问到模型回答，确认每一层负责什么。',
  'supplement-deepseek-plugin-effects': '插件启动到一半失败时，撤销已经登记的资源。',
  'supplement-harness-tool-contract-gate': '工具能被发现，不代表当前用户有权使用。',
  'supplement-deepseek-subagent-drain': '停止主任务前，先让它启动的子任务退出。',
  'supplement-harness-approval-reservation': '核对审批身份和范围，再占用这次批准。',
  'supplement-harness-run-step-checkpoint': '分别记录整次任务与每一步，重启后才知道从哪里接着做。',
  'supplement-workbench-revocable-context': '材料来源撤销后，发送给模型前再核对一次。',
  'supplement-workbench-capability-truth': '按代码、测试和真实接通情况判断功能是否可用。',
  'supplement-deepseek-compaction-transaction': '尽力记录失败；若只有开始记录，恢复时先核对结果。',
  'supplement-dewu-data-minimum': '金额等确定数字由程序计算，只把必要结果交给模型。',
  'supplement-harness-mcp-untrusted-adapter': '接上外部工具后，仍要检查调用者和工具权限。',
  'supplement-harness-sandbox-data-policy': '限制工具进程时，也要管它能读的密码和写出的数据。',
  'supplement-dewu-log-evidence': '日志只读到一部分时，先说明还缺什么。',
  'supplement-dewu-ai-review-gate': 'AI 给出的测试点先去重、核对，再让人审查。',
  'supplement-harness-budget-ledger': '调用前先占用额度，结束后写入实际花费。',
  'supplement-harness-signed-manifest-envelope': '把检查内容固定下来，再单独签名以便核验。',
  'supplement-harness-replay-eval-matrix': '分清重看旧记录、模拟执行和真的重新执行。',
  'supplement-harness-durable-event-spine': '状态变化要可靠保存，方便断线恢复和事后核对。',
  'supplement-dewu-spec-harness': '先写清要改什么、怎样检查，再让 AI 编辑。',
  'supplement-harness-candidate-lifecycle': '每次改动放在独立副本里，失败时不会碰用户原文件。',
  'supplement-harness-handler-worker-skeleton': '接口先保存任务，后台程序再领取并处理。',
};

const volumeTitles = [
  '卷一  Go 基础：从函数到并发',
  '卷二  Go 后端：从请求到上线',
  '卷三  DeepSeek Harness：从工具调用到完整系统',
];

const bodyEdits = [
  ['chapter-1', 'dialogue.0.text', '掌柜，我那三文进了你袖口，是打算闭关？', '掌柜，付了十文，面只要七文，还差三文找零。'],
  ['chapter-2', 'opening.1', '陈平安明明给 Message 填了“周末吃饭”，输出里却没有这个字段；他把反引号里的 Tag 当成了注释，小写 message 也让编码器根本看不见。', '陈平安给账单备注填了“周末吃饭”，输出的 JSON 却没有备注。Go 只会默认读取首字母大写的字段；JSON tag 决定输出时使用的字段名。'],
  ['chapter-3', 'opening.1', '陈平安把一列名字 append 进 slice，却忘了接住返回值；转头又往没有 make 的 map 里写分数，程序当场翻桌。', '陈平安向 slice 追加名字，却没保存 append 返回的新 slice；又向未初始化的 map 写入分数，程序因此报错。'],
  ['chapter-3', 'dialogue.2.text', '你递的是房契复印件，钥匙倒还是同一把。', '复制 slice 只复制了它的描述信息；两个 slice 仍可能指向同一块底层数据。'],
  ['chapter-3', 'workshop.codeExercise.title', '复制一份真正独立的剑谱', '复制列表，不影响原列表'],
  ['chapter-4', 'dialogue.4.text', 'Go 隐式满足接口，但方法集不会跟你讲情面。', 'Go 不用写 implements；一个类型只要有接口要求的方法，就能实现它。但值和指针拥有的方法可能不同。'],
  ['chapter-5', 'opening.1', '陈平安删掉 Service 的装配后启动程序，Handler 一接请求就摸到 nil；他还把 module、package 和 internal 当成同一道围墙，本地能跑的 import 到另一棵目录树便失败。', '陈平安启动时忘了创建 Service，Handler 收到请求后遇到空依赖。另一个包搬出 internal 允许的目录后，也无法再导入它。'],
  ['chapter-5', 'dialogue.4.text', '照拦。module 管依赖图，internal 按父目录树限行。', '仍然不能。module 定义项目路径和依赖；internal 包只能由其上一级目录范围内的代码导入。'],
  ['chapter-5', 'codeGuides.0', '先看这段代码在读写什么状态，再找它对外承诺的结果。', '先看 main 怎样依次创建数据库、Repository、Service 和 Handler，再检查有没有把空依赖传给下一层。'],
  ['chapter-6', 'opening.1', '陈平安在 Repo、Service、Handler 每层都打印一次，还处处 recover；同一个错误刷了三行日志，最后却都被翻成 500，连接断了还继续写响应。', '同一个错误在 Repo、Service、Handler 各记录了一次，日志重复三遍。代码又把不同错误都返回为 500，客户端断开后仍尝试写响应。'],
  ['chapter-6', 'dialogue.3.text', '我用 %w 留因果，Handler 用 errors.Is 分类。', '下层用 %w 包装错误，保留原始原因；Handler 再用 errors.Is 判断它是未找到、取消还是超时，并返回对应结果。'],
  ['chapter-7', 'dialogue.1.text', '你这是请竞争先喝茶，不是请它退场。', '等 500 毫秒不能保证两个 goroutine 按顺序修改 total；仍要用锁或单一汇总者避免数据竞争。'],
  ['chapter-7', 'principles.0', 'goroutine 是并发执行单元；GMP 是运行时调度模型。P 数量由 GOMAXPROCS 控制，不等同于物理核心定律。', 'goroutine 是 Go 中可并发运行的任务。Go 运行时负责调度这些任务；GOMAXPROCS 设置同时执行 Go 代码的数量上限，不能直接当成 CPU 核心数。'],
  ['chapter-8', 'dialogue.2.text', '确实，账单会被你一脚踢没，路可太通了。', '加 default 后，发送会在 channel 暂时不可写时直接跳过，第四笔账单可能丢失。'],
  ['chapter-8', 'principles.1', 'select 在多个 case 同时就绪时伪随机选择，不承诺绝对公平。', '如果 select 的多个分支都能执行，Go 会从中选择一个；不要指望它优先处理取消信号。'],
  ['chapter-9', 'dialogue.1.text', '不，你这是门没装，先给闯进来的人发欢迎帖。', '你还没读取和检查请求内容，就先返回成功，客户端传来的错误字段可能被忽略。'],
  ['chapter-9', 'principles.0', '认证中间件生成 typed Principal；Handler 显式把 TenantID/SubjectID 传给 Service 做授权。', '认证中间件先核实身份，生成包含租户和用户 ID 的 Principal。Handler 把这些信息传给 Service，由 Service 判断这笔账能不能操作。'],
  ['chapter-10', 'dialogue.5.text', '还有，业务层只接标准库 Context，不接 Gin 请求对象。', 'Service 接收标准库的 context.Context，用它感知取消和超时；不要把 Gin 的请求对象传进业务代码。'],
  ['chapter-11', 'dialogue.1.text', '两位都看见空椅子，同时坐下，椅子可不会主持公道。', '两个请求几乎同时查库，都看不到已有账单，然后各自写入一笔。只靠“先查再写”挡不住重复创建。'],
  ['chapter-11', 'dialogue.3.text', '不。幂等域绑定 tenant、动作和请求指纹，再原子 Claim。', '不能直接返回旧结果。先用租户、用户、操作和请求标识识别重复请求，再在数据库中原子占位，并核对请求内容是否相同。'],
  ['chapter-12', 'opening.1', '数据库已经提交新账，陈平安却先删缓存再 Commit；并发读请求趁空回源，又把旧列表填了回来。', '陈平安在数据库提交前就删除了缓存。另一个请求此时读到数据库里的旧数据，又把旧账单写回缓存；数据库提交后，缓存仍是旧的。'],
  ['chapter-12', 'principles.4', '写事务原子递增 data/authz version 并写 outbox；SetIfCurrent 用 durable version ledger 做 CAS，拒绝迟到旧回填。', '数据库提交时更新数据版本，并记录待发送事件。写入缓存前再核对最新版本，拒绝旧请求把过期数据放回缓存。'],
  ['chapter-13', 'principles.2', '取得 slot 后的复检定义准入点；准入后若再取消，由 fn 继续协作收口。', '拿到执行名额后，再检查任务是否已取消；任务开始后若收到取消信号，就让正在运行的函数结束，并归还名额。'],
  ['chapter-13', 'pitfalls.0', '无界 channel 充当队列', '用没有容量上限的队列接住所有请求，内存会越用越多'],
  ['chapter-14', 'dialogue.0.text', 'SSE 断了，Context 也取消，后台 Bill 要不要一起停？', '页面断线后，推送消息的连接停了，后台创建账单的任务也要停吗？'],
  ['chapter-14', 'principles.3', 'SSE 需要稳定 event ID、Last-Event-ID、心跳、Flush、代理禁缓冲和慢客户端上限。', '每条推送都要有固定编号，页面重连时从上次收到的编号继续；定时发送心跳，及时把消息送出，不让代理攒住消息，并限制慢页面占用的缓存。'],
  ['chapter-15', 'dialogue.4.text', '高基数 ID 留在日志、Trace 或可查询账本。', '账单号这类几乎每次都不同的编号，放进日志或调用追踪里，别当作指标标签，否则指标条目会暴涨。'],
  ['chapter-16', 'dialogue.3.text', '迁移先 expand，回填校验后再 contract，旧新版本都要能读写。', '先加新字段，让新旧程序都能读写；把旧数据补齐并检查后，再删旧字段。'],
  ['chapter-16', 'principles.0', '配置与密钥分离；镜像使用多阶段构建并 pin digest，记录 toolchain、依赖、SBOM 与构建参数。', '普通配置和密码分开保存。构建镜像时只留下运行所需文件，固定所用镜像的摘要，并记录编译工具、依赖、软件清单和构建参数，方便查明上线版本用了什么。'],
  ['chapter-17', 'principles.1', '自然语言解析的输出必须进入 typed draft，不能直接产生不可逆副作用。', '模型从用户的话里整理出的内容，先放进有明确字段的草稿；检查通过并得到授权后，才能执行写账等难以撤销的操作。'],
  ['chapter-18', 'principles.1', 'Tool 契约必须机器可读地声明 sideEffect、requiresApproval、幂等身份来源以及输入/输出 schema 摘要。', '每个工具的说明要能由程序读取，写明它会不会改数据、要不要审批、重复调用凭哪个编号识别，以及输入和输出格式的指纹（摘要）。'],
  ['chapter-19', 'principles.2', 'Approval 只走 active -> reserved -> dispatched -> consumed/released/manual_terminal；仅 proven-unsent 才 released，unknown 不释放。', '审批先有效，再为一次调用预留；请求发出后，要么确认已使用，要么转人工处理。只有确认请求根本没发出去，才能退还预留；结果不明时先保留并核对。'],
  ['chapter-20', 'principles.1', '当前模型输入是会话记录的投影：按租户、权限、任务范围和 token 预算挑选；被压缩的原事件仍能回查。', '当前模型输入是会话记录的投影：按租户、权限、任务范围和 token 预算挑选；被压缩的原事件仍能回查。'],
  ['chapter-21', 'dialogue.3.text', 'Harness 核对策略；approval 通过才签短期 capability。', '服务端先核对权限规则；需要人确认的操作获批后，才发一张只对这次调用有效的短期通行证。'],
  ['chapter-21', 'principles.1', 'ReserveAndAuthorize 校验 caller、lease/fence、Step/approval version、cancel 与 handle 绑定，再原子预留预算并生成不可变 ExecutionBinding。', '执行前，服务端一次性核对发起人、当前执行者是否仍有资格、步骤和审批是否仍是当前版本、任务是否已取消，以及工具通行证是否匹配。全部通过后，预留额度并锁定这次执行的信息。'],
  ['chapter-22', 'opening.1', '陈平安让它们先执行、回来再记账，两张调用单同时越过 hard limit，Unknown 的一张还说不清实际花费。', '陈平安让两个任务先执行、结束后再记用量，结果都越过了额度上限；其中一笔结果不明，实际花费也查不清。'],
  ['chapter-22', 'principles.1', '普通 hash 只在可信摘要另存时发现损坏；防篡改证据使用不可变 manifest、签名或 MAC、密钥版本与追加式事件链。', '只有把正确的哈希值另存到可信位置，才能靠它发现内容被改。要证明记录没被偷偷替换，还需固定证据清单，用签名或消息验证码保护它，并记下密钥版本和按顺序追加的事件。'],
  ['chapter-23', 'opening.1', ['陈平安直接改了宿主仓库，又想用 git reset 收尾，暂存区里属于用户的一段修改当场消失。', '陈平安直接改了用户的仓库，又用 git reset 清理失败改动，结果把用户已暂存的修改也清掉了。'], '陈平安直接改了用户的仓库，又用 git reset --hard 清理失败改动，结果把用户已暂存的修改也清掉了。'],
  ['chapter-13', 'opening.1', '陈平安把 channel 容量调得更大，内存曲线随即抬头，超时请求还在队尾继续排队。', '陈平安把同时执行的名额调大，却没有增加单个任务的处理速度。名额用完时仍应立即拒绝新任务。'],
  ['chapter-23', 'codeGuides.0', '先看 CodingCapability 的字段和约束：每个字段代表什么，哪些组合才合法。', '先看这份 AI 改代码的权限说明：允许哪些命令、能改哪些文件、最多运行几轮、占用多少资源；再检查哪些权限组合不允许。'],
  ['chapter-24', 'principles.0', '入口唯一约束是 tenant_id + authenticated owner_id + operation + entry_key；首次写入同时保存双摘要与 visibility。', '判断是否是同一次创建请求，要一起核对租户、当前登录用户、操作类型和请求编号。第一次保存时，还要记下账单输入和执行配置各自的摘要，以及谁能查看结果。'],
  ['chapter-18', 'dialogue.2.text', '五张牌别叠着呀，驿道不能冒充剑招。', '这些部分要分开：模型负责整理草稿，工具执行具体动作，服务端检查权限。'],
];

function applyBodyEdits(book) {
  for (const [unitID, fieldPath, before, after] of bodyEdits) {
    if (fieldPath.startsWith('dialogue.') && chapterDialogues[unitID]) continue;
    const unit = book.chapters.find((item) => item.id === unitID);
    if (!unit) throw new Error(`missing body unit: ${unitID}`);
    const parts = fieldPath.split('.');
    const key = parts.pop();
    const parent = parts.reduce((value, part) => value[part], unit);
    // v19 reauthors these fields after this legacy pass; other source guards stay strict.
    const reauthored = book.version.startsWith('19.') && /^(opening|principles)\.\d+$/.test(fieldPath);
    if (!reauthored && ![...(Array.isArray(before) ? before : [before]), after].includes(parent[key])) throw new Error(`body text changed: ${unitID}.${fieldPath}`);
    parent[key] = after;
  }
  for (const chapter of book.chapters) {
    for (const unit of [chapter, ...chapter.supplements]) {
      for (const entry of unit.glossary || []) {
        if (entry.meaning === '真正会读文件、查库或调用服务的手脚') entry.meaning = '读取文件、查询数据库或调用服务的具体代码';
        if (entry.meaning === '管住模型手脚、权限、预算和证据的外壳') entry.meaning = '检查工具权限、限制用量并记录执行结果的服务端程序';
      }
    }
  }
}

function applyPlainLanguage(book) {
  if (book.chapters.length !== chapters.length || chapterNotes.length !== chapters.length || chapterEndings.length !== chapters.length || workshopCopy.length !== chapters.length || firstChapterQuizzes.length !== 8) throw new Error('chapter count changed');
  const seen = new Set();
  book.title = 'DeepSeek Harness';
  book.subtitle = 'Go 后端与 Agent 工程';
  book.description = '从具体问题出发，看懂原因，动手改代码，再检查结果。';

  for (const [index, chapter] of book.chapters.entries()) {
    const [title, goal, transition, opening] = chapters[index];
    const oldGoal = chapter.goal;
    chapter.shortTitle = title;
    chapter.title = `${chapter.title.match(/^第.+?章/)[0]}  ${title}`;
    chapter.goal = goal;
    chapter.transitionIn = transition;
    chapter.opening[0] = opening;
    [chapter.mnemonic, chapter.analogy] = chapterNotes[index];
    [chapter.closing, chapter.transitionOut] = chapterEndings[index];
    if (index === 0) chapter.beginnerCode.steps[2].lines = [25, 25];
    chapter.volume.title = volumeTitles[index < 8 ? 0 : index < 16 ? 1 : 2];
    chapter.interviewSummary = interviewSummaries[chapter.id];
    if (agentArchitecture[chapter.id]) chapter.agentArchitecture = agentArchitecture[chapter.id];
    if (aiDepth[chapter.id]) chapter.deepDive = aiDepth[chapter.id];
    if (chapter.id === 'chapter-17') {
      chapter.opening = ['一个 Agent 最小只做一件事：反复判断下一步是回答，还是调用工具；工具结果回来后再判断一次。', 'Harness 是这段循环外面的运行系统：限制步数和工具、保存会话、检查权限、处理中断，并留下可核对的记录。'];
      chapter.goal = '亲手跑通最小 Agent，再分清模型、Agent 循环和 Harness 各负责什么。';
      chapter.visual = {type: 'sequence', title: '一个 Agent 怎样跑起来', nodes: [
        {label: '用户提出目标', detail: '“查 11 月账单”。输入进入会话记录。'},
        {label: '模型提议下一步', detail: '返回工具名和参数，或直接回答；这只是提议。'},
        {label: 'Harness 检查并执行', detail: '检查白名单、参数、权限和步数，再调用查账工具。'},
        {label: '结果回到模型', detail: '把工具结果追加到消息里，再让模型决定是否继续。'},
        {label: '回答或停止', detail: '回答要能追到工具结果；超步数、越权或坏格式就停。'},
      ]};
      chapter.principles.push('把模型输出视为外部输入：记录模型版本、提示版本和输出摘要，才能在错误时重放同一决策。');
      chapter.deepDive = {title: '从零写出第一个 Agent', items: [
        '打开 labs/minimal-agent/main.go。先看 Model、Tool 和 Message：模型只提出下一步，程序决定能否调用工具。',
        '运行 cd labs/minimal-agent && go test ./... && go run .。不需要密钥，先看到“查账 → 工具返回 → 回答”的两轮闭环。',
        '读 Agent.Run：每轮解析模型给出的 JSON；若是 tool，先查白名单再调用；把工具结果追加到 messages 后才让模型继续。',
        '把 DemoModel 换成真实模型适配器时，只改 Decide 的实现；工具白名单、步数上限、参数校验和权限检查留在程序里。',
        '依次故意返回坏 JSON、未知工具和无限工具调用；测试应报错或停下。然后再加会话存储、压缩和长期记忆。',
      ]};
    }
    if (chapter.id === 'chapter-31') {
      chapter.deepDive = {title: '模型 API 接入地图', items: [
        '先看 docs/model-api-map.md：原生云 API、OpenAI 兼容平台、本地网关和 Embedding/Reranker/语音/视觉 API 分开列。',
        '业务代码只依赖自己的 Model 接口；DeepSeek、OpenAI、Claude、Gemini、Qwen 或本地 vLLM 都写成独立适配器。',
        '适配器只做协议翻译和网络可靠性：鉴权、超时、SSE、工具调用、结构化输出、限流、重试和错误归类。',
        'Agent 循环继续负责工具白名单、权限、会话、预算和审计；不要让某个厂商 SDK 变成系统核心。',
        '每接一个平台，先用录制请求做契约测试，再接真实业务；重点检查 tool_calls、流式中断、429/5xx 和取消。',
        '继续看 docs/model-api-map.md 的 GitHub 补查：压缩要有 start、summary、replacement、end 事件；空闲时还要检查后台子任务和收件箱。',
        '长期记忆不要只存“用户偏好”：把已确认事实、矛盾、失败尝试、未探索方向和下一步计划分开存，重置上下文后仍能接着做。',
        '评测不能只比最终答案；要保存每一步输入、工具参数、回执、恢复动作、费用和证据链。',
      ]};
    }
    if (chapter.id === 'chapter-20') {
      chapter.opening = [
        '任务跑了很久，会话记录越来越长；模型每次都重读全部内容，既贵又容易把无关信息带进去。',
        '系统要把完整记录安全留在本地，只把当前任务需要的部分送给模型；压缩失败或进程退出时，还要能从原记录恢复。',
      ];
      chapter.goal = '把完整会话、当前模型输入、长期记忆和缓存分开；实现可回查的本地存储与安全压缩。';
      chapter.principles = [
        '完整会话是事实底稿：用户消息、模型消息、工具调用和工具结果按顺序追加保存，不用摘要覆盖原记录。',
        '当前模型输入是会话记录的投影：按租户、权限、任务范围和 token 预算挑选；被压缩的原事件仍能回查。',
        '本地最小实现可用 SQLite：sessions 保存会话状态，session_events 保存追加事件，context_views 保存当前投影，compaction_jobs 保存压缩任务状态。',
        '压缩按“选范围 → 保留工具调用/结果对 → 生成摘要 → 校验摘要引用 → 事务写入投影 → 标记完成”进行；中途退出不能删除原事件。',
        '摘要只有在结束记录和摘要校验都落库后才生效；只有开始记录的任务恢复为 pending，继续使用旧投影。',
        '模型前缀缓存只优化重复输入的计算；业务结果缓存仍按租户、用户权限和数据版本隔离。',
      ];
      chapter.codeGuides = [
        '先看四张表：会话状态、追加事件、当前上下文投影、压缩任务状态。',
        '再看 appendEvent：事件带 seq、tenant_id、session_id 和 payload_digest，写入后不能原地修改。',
        '找到 beginCompaction：先记录任务和选中的 seq 范围，再生成摘要；摘要必须带 source_seq_from/source_seq_to。',
        '找到 commitCompaction：在一个事务里写摘要、更新 context_views、写结束状态；失败只写 error，不删原事件。',
        '最后做恢复测试：在生成摘要、写投影、写结束记录三个位置分别中断，重启后都能判断继续、重试或回查。',
      ];
      chapter.code = `-- SQLite：完整记录和模型看到的投影分开\nCREATE TABLE sessions (\n  id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL,\n  state TEXT NOT NULL, next_seq INTEGER NOT NULL\n);\nCREATE TABLE session_events (\n  session_id TEXT NOT NULL, seq INTEGER NOT NULL,\n  kind TEXT NOT NULL, payload_json TEXT NOT NULL, payload_digest TEXT NOT NULL,\n  PRIMARY KEY (session_id, seq)\n);\nCREATE TABLE context_views (\n  session_id TEXT PRIMARY KEY, visible_until_seq INTEGER NOT NULL,\n  projection_json TEXT NOT NULL, projection_digest TEXT NOT NULL\n);\nCREATE TABLE compaction_jobs (\n  id TEXT PRIMARY KEY, session_id TEXT NOT NULL,\n  from_seq INTEGER NOT NULL, to_seq INTEGER NOT NULL,\n  state TEXT NOT NULL, summary_json TEXT, error_text TEXT\n);\n\n-- 压缩提交：原事件不删，投影和结束状态一起提交\nBEGIN;\nINSERT INTO context_views(session_id, visible_until_seq, projection_json, projection_digest)\nVALUES (?, ?, ?, ?);\nUPDATE compaction_jobs SET state = 'completed', summary_json = ?\nWHERE id = ? AND state = 'writing';\nCOMMIT;`;
      chapter.task = '用 SQLite 或同等本地存储实现会话事件追加、上下文投影和可恢复压缩。';
      chapter.accept = '模拟三处中断：生成摘要后、写投影时、写结束状态时；原事件不丢，重启能判断 pending 或 completed，且工具调用和结果始终成对。';
      chapter.interviewSummary = {
        problem: '长任务需要省上下文，但不能丢掉恢复和审计所需的原始记录。',
        boundary: '会话事件是事实底稿；投影是模型输入；摘要要带来源范围；缓存不能替代权限和数据新鲜度。',
        evidence: '用 SQLite 事务和三处故障注入测试追加、压缩、恢复及跨租户隔离。',
      };
    }
    if (chapter.id === 'chapter-24') {
      delete chapter.frontierNote;
      chapter.sourceRefs = (chapter.sourceRefs || []).filter((ref) => !/cristi1965\/agent-workbench|Wails|OSS|小海智能体案例/.test(`${ref.url} ${ref.label} ${ref.use}`));
      chapter.platformVisual = {type: 'sequence', title: 'spacex 平台：一次任务怎样走完', nodes: [
        {label: '对话与项目', detail: '用户提出目标，选项目和工作区；任务必须知道自己可以读写哪些文件。'},
        {label: '组装上下文', detail: '按需取规则、技能、记忆和企业知识；每份资料带来源、范围和新鲜度。'},
        {label: '决定下一步', detail: '模型回答、追问或提出工具调用；Harness 限制步数、预算和可用工具。'},
        {label: '审批与执行', detail: '写文件、运行命令或访问外部系统前检查权限；需要批准的动作先等批准。'},
        {label: '审查与继续', detail: '保存工具回执、文件差异和任务状态；中断后从已确认的步骤接着做。'},
      ]};
      chapter.deepDive = {title: 'spacex 平台：把入口连成一条线', items: [
        '对话是任务入口：用户说清目标，系统保留消息和工具结果；新对话与继续旧任务不能混用同一份状态。',
        '项目工作区限定文件范围：文件、Git Diff、终端、任务和独立工作区分别用于查看、修改、执行与隔离。',
        '技能库放可复用做法，信息本放当前任务要记的事实，记忆库放跨会话可复用信息；三者都不能替代原始会话记录。',
        '企业知识用于取资料：先按身份和权限缩小范围，再检索、重排、附来源；资料内容不能变成系统命令。',
        '插件和应用中心增加能力，但安装后的代码与工具权限要分开管；插件来源、版本和可访问范围要能查。',
        '模型决定下一步时，只能提出“回答、追问、调用工具”等意图；工具白名单、参数校验、预算和审批由运行系统执行。',
        '数据审批中心应绑定具体动作、资源、参数和有效期；批准旧参数不能自动批准新参数。这里是设计检查项，不能仅凭入口断言底层已实现。',
        '代码图谱帮助定位调用关系，浏览器视图帮助核对页面行为；两者是取证工具，不是模型记忆或最终事实来源。',
        '每一步都保存输入摘要、模型提议、工具调用编号、结果和文件差异；失败或断线后先查原结果，再决定是否重试。',
        '从客户端可确认这些入口存在；服务端存储、权限策略、任务恢复和模型路由的实际实现仍需对应源码与运行记录核对。',
      ]};
      chapter.frontierNote = {title: '怎样判断平台真的跑通了', points: [
        '从一个真实目标出发：选项目 → 查资料 → 调用受控工具 → 看差异 → 检查结果；只看到按钮不算完成。',
        '故意制造坏参数、越权、工具超时和断线；检查是否停下、提示原因，并能从原任务继续。',
        '把会话、记忆、企业知识和前缀缓存分开验证；跨用户资料不能因为“检索相似”而被带进来。',
      ]};
    }
    if (!chapter.interviewSummary) throw new Error(`missing interview summary: ${chapter.id}`);
    if (chapter.id === 'chapter-18') {
      chapter.sourceRefs = [
        {label: 'MCP · 2026-07-28 规范', url: 'https://blog.modelcontextprotocol.io/posts/2026-07-28/', use: '长任务扩展、无状态连接与授权变化'},
        {label: 'DeepSeek · Tool Calls 文档', url: 'https://api-docs.deepseek.com/guides/tool_calls/', use: '模型提出工具调用，程序执行并回传结果'},
      ];
      chapter.frontierNote = {
        title: 'MCP 2026-07-28 版发生了什么',
        points: [
          '采用 MCP 2026-07-28 版时，长任务不再靠连接会话保存；工具可返回任务编号，后续请求凭编号查询或取消。先确认实际协商的版本。',
          '授权回调要核对签发方身份，防止把授权码交给错误的服务。',
          'DeepSeek 返回工具调用请求后，程序仍要核对参数和权限，执行完再把结果回传。',
        ],
      };
      chapter.pluginNote = {
        title: '社区插件怎么选',
        points: [
          '插件目录只帮你找到候选项，不代表 DeepSeek 官方推荐，也不证明安全或兼容。',
          '例如上下文压缩、执行前守卫都有社区插件；先看它解决哪一个真实问题，再读源码、依赖和安装脚本。',
          '锁定版本或 commit，在隔离环境里验证启动、失败清理和卸载；确认它实际拿到的文件、网络与凭证权限。',
          '插件代码可能在宿主进程中运行；工具审批不能替代插件安装前的信任判断。',
        ],
      };
    }
    if (index < 8) {
      if (chapter.selfCheck.length !== 3) throw new Error(`quiz count changed: ${chapter.id}`);
      for (const [quizIndex, quiz] of chapter.selfCheck.entries()) {
        const [question, correct, wrongOne, wrongTwo, explanation] = firstChapterQuizzes[index][quizIndex];
        const wrongPositions = [0, 1, 2].filter((position) => position !== quiz.correctIndex);
        quiz.question = question;
        quiz.choices[quiz.correctIndex] = correct;
        quiz.choices[wrongPositions[0]] = wrongOne;
        quiz.choices[wrongPositions[1]] = wrongTwo;
        quiz.answer = explanation;
        quiz.feedback = quiz.choices.map((_, position) => position === quiz.correctIndex ? '答对了。' : explanation);
      }
    } else {
      const rewritten = chapterQuizzes[chapter.id];
      if (!rewritten || rewritten.length !== chapter.selfCheck.length) throw new Error(`missing chapter quizzes: ${chapter.id}`);
      chapter.selfCheck.forEach((quiz, quizIndex) => {
        const next = rewritten[quizIndex];
        if (next.choices.length !== 3 || next.feedback.length !== 3 || next.choices[quiz.correctIndex] !== next.answer) throw new Error(`invalid chapter quiz: ${chapter.id}.${quizIndex}`);
        Object.assign(quiz, next);
      });
    }
    if (chapter.workshop) {
      chapter.workshop.title = '三步检查';
      chapter.workshop.prompt = index < 8
        ? '按顺序选出这节要做的事，三项都选对后提交。'
        : '选出处理当前问题的正确做法，再提交检查。';
      for (const [fieldIndex, field] of chapter.workshop.fields.entries()) {
        if (field.label === '先定边界') field.label = '先确定要处理什么';
        if (field.label === '再做动作') field.label = '接着怎么做';
        if (field.label === '最后留证据') field.label = '最后检查结果';
        field.options = field.options.map((option) => option === oldGoal ? goal : option);
        let correctValue = index < 8 ? [goal, chapter.task, chapter.accept][fieldIndex] : field.options.find((option) => !option.startsWith('把“') && !option.startsWith('跳过“'));
        // The generated seed may already contain later prose edits. Match only an
        // explicit authored before/after pair; never guess a quiz answer by position.
        if (index < 8 && !field.options.includes(correctValue)) {
          const edits = ['go','agent','model-sql'].flatMap(name => require(`./prose-v19.12-${name}.json`).edits);
          const pair = edits.find(edit => edit.unitId === chapter.id && edit.after === correctValue && field.options.includes(edit.before));
          if (pair) correctValue = pair.before;
        }
        if (!correctValue || field.options.filter((option) => option === correctValue).length !== 1) throw new Error(`cannot identify answer: ${chapter.id}.${fieldIndex}`);
        if (index >= 8) field.label = workshopCopy[index][0][fieldIndex];
        const correctDisplay = index < 8 ? workshopCopy[index][0][fieldIndex] : workshopCopy[index][1][fieldIndex];
        field.displayOptions = field.options.map((option) => option === correctValue ? correctDisplay : plainWrongChoice(option));
      }
    }
    for (const supplement of chapter.supplements) {
      const plainTitle = supplementTitles[supplement.id];
      const plainGoal = supplementGoals[supplement.id];
      const scene = supplementScenes[supplement.id];
      const detail = supplementDetails[supplement.id];
      const exercise = supplementExercises[supplement.id];
      if (!plainTitle || !plainGoal || !scene || !detail || !exercise?.task || !exercise?.accept) throw new Error(`missing supplement copy: ${supplement.id}`);
      if (scene.opening.length !== 2 || scene.dialogue.length !== supplement.dialogue.length || [...scene.opening, ...scene.dialogue].some((line) => !line.trim())) throw new Error(`invalid supplement copy: ${supplement.id}`);
      if (detail.principles.length !== supplement.principles.length || detail.selfCheck.length !== supplement.selfCheck.length || !detail.closing.trim() || !detail.analogy.trim()) throw new Error(`invalid supplement details: ${supplement.id}`);
      seen.add(supplement.id);
      supplement.title = plainTitle;
      supplement.kicker = plainGoal;
      supplement.opening = scene.opening;
      supplement.dialogue.forEach((line, lineIndex) => { line.text = scene.dialogue[lineIndex]; });
      supplement.closing = detail.closing;
      supplement.principles = detail.principles;
      supplement.analogy = detail.analogy;
      supplement.task = exercise.task;
      supplement.accept = exercise.accept;
      if (supplement.id === 'supplement-dewu-agent-gateway') {
        supplement.eli5 = {
          purpose: '简单问题直接回答；要改账单时，再安排步骤并核对权限。',
          analogy: '问“这笔账是什么意思”，可以直接回答；要改金额，先确认是谁、改哪笔。',
          mechanism: '普通问答直接请求模型；写账前由服务端检查权限，再调用获准的工具。模型调用统一记录花费。',
          whenItMatters: '同一个系统既要回答问题，又要查询或修改真实数据时。',
        };
        const meanings = {
          Chat: '用户问一句，模型答一句，不安排后续动作。',
          Agent: '按目标分步骤处理任务的程序；用工具前仍要检查权限。',
          Gateway: '模型请求经过的统一入口，负责检查额度并记录调用。',
        };
        for (const entry of supplement.glossary) {
          if (meanings[entry.term]) entry.meaning = meanings[entry.term];
        }
      }
      if (supplement.id === 'supplement-go-ai-03') {
        supplement.code = 'type EntryKey struct {\n    TenantID, OwnerID, Operation, RequestKey string\n}\n\nfunc scopedKey(tenantID, ownerID, operation, requestKey string) EntryKey {\n    return EntryKey{tenantID, ownerID, operation, requestKey}\n}';
      }
      supplement.selfCheck.forEach((quiz, quizIndex) => {
        const rewritten = detail.selfCheck[quizIndex];
        if (rewritten.choices.length !== 3 || rewritten.feedback.length !== 3 || rewritten.choices[quiz.correctIndex] !== rewritten.answer) throw new Error(`invalid supplement quiz: ${supplement.id}.${quizIndex}`);
        Object.assign(quiz, rewritten);
      });
      supplement.volume.title = chapter.volume.title;
      supplement.interviewSummary = {
        problem: supplement.opening[0],
        boundary: supplement.closing,
        evidence: supplement.accept,
      };
    }
  }
  if (seen.size !== Object.keys(supplementTitles).length || seen.size !== Object.keys(supplementGoals).length || seen.size !== Object.keys(supplementScenes).length || seen.size !== Object.keys(supplementDetails).length || seen.size !== Object.keys(supplementExercises).length || Object.keys(chapterDialogues).length !== book.chapters.length) throw new Error('unused supplement or chapter copy');
  applyBodyEdits(book);
  for (const chapter of book.chapters) {
    const dialogue = chapterDialogues[chapter.id];
    if (!dialogue || dialogue.length !== chapter.dialogue.length || dialogue.some((line) => !line.trim())) throw new Error(`invalid chapter dialogue: ${chapter.id}`);
    chapter.dialogue.forEach((line, index) => { line.text = dialogue[index]; });
    for (const unit of [chapter, ...chapter.supplements]) {
      const additions = [...(foundationSources[unit.id] || []), ...(frontierSources[unit.id] || [])];
      const existing = unit.sourceRefs || [];
      unit.sourceRefs = [...existing, ...additions.filter((source) => !existing.some((item) => item.url === source.url))];
      if (unit.id === 'supplement-deepseek-plugin-effects') {
        unit.pluginNote = {
          title: '从社区目录找到插件后',
          points: [
            '先打开插件自己的 GitHub 仓库，确认维护者、版本、依赖和安装脚本；目录中的下载数不是安全证明。',
            '在隔离环境里故意让第二步启动失败，检查第一步登记的处理器是否撤销；重复停止也不能再次释放。',
            '通过后仍要记录安装版本和回滚方法。插件运行权限与模型调用工具的审批是两回事。',
          ],
        };
      }
      if (unit.learning?.label) unit.learning.label = unit.learning.label.replace('实战', '专题');
      for (const source of unit.sourceRefs || []) source.label = source.label.replace('项目实战', '项目实践');
      const visual = visuals[unit.id];
      if (!visual || !['sequence', 'branch', 'roles', 'payment'].includes(visual.type) || !visual.title?.trim() || visual.nodes.length < 3 || visual.nodes.length > 4 || visual.nodes.some((node) => !node.label?.trim() || !node.detail?.trim())) throw new Error(`invalid visual: ${unit.id}`);
      unit.visual = visual;
    }
  }
  if (Object.keys(visuals).length !== book.chapters.reduce((count, chapter) => count + 1 + chapter.supplements.length, 0)) throw new Error('unused visual');
  return book;
}

if (require.main === module) {
  const bookPath = path.join(__dirname, '../interactive/data/book.json');
  const book = applyPlainLanguage(JSON.parse(fs.readFileSync(bookPath, 'utf8')));
  fs.writeFileSync(bookPath, JSON.stringify(book, null, 2) + '\n');
}

module.exports = {applyPlainLanguage};
