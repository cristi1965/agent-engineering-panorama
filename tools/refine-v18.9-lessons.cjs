const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const lessonPath = path.join(root, 'source/v18.9-lessons.json');
const exercisePath = path.join(root, 'source/v18.9-exercises.json');
const lessons = JSON.parse(fs.readFileSync(lessonPath, 'utf8'));
const exercises = JSON.parse(fs.readFileSync(exercisePath, 'utf8'));

function replaceOnce(value, oldText, newText, label) {
  if (value.includes(newText)) return value;
  if (!value.includes(oldText)) throw new Error(`${label}: expected source missing`);
  return value.replace(oldText, newText);
}

exercises.subagent.test = replaceOnce(
  exercises.subagent.test,
  'func TestDrainOrder(t *testing.T){',
  'func TestBlankNodeIDs(t *testing.T) {\n for _,nodes:=range [][]AgentNode{{{"   ","",true}},{{"root","",true},{"child","   ",true}}} { if _,err:=DrainOrder(nodes);err==nil { t.Fatalf("blank ID or parent accepted: %#v",nodes) } }\n}\n\nfunc TestDrainOrder(t *testing.T){',
  'subagent test',
);
exercises.subagent.reference = replaceOnce(exercises.subagent.reference, 'import "errors"', 'import("errors";"strings")', 'subagent import');
exercises.subagent.reference = replaceOnce(
  exercises.subagent.reference,
  'if n.ID==""{return nil,errTree}',
  'if strings.TrimSpace(n.ID)=="" || n.Parent!="" && strings.TrimSpace(n.Parent)=="" {return nil,errTree}',
  'subagent validation',
);
exercises.spec.test = replaceOnce(
  exercises.spec.test,
  'func TestValidateChange(t *testing.T){',
  'func TestBlankNonGoals(t *testing.T) {\n good:=ChangeSpec{Why:"why",Scope:"scope",NonGoals:[]string{"not a migration"},Tasks:[]TaskSpec{{"name","input","accept","go test ./..."}}}\n for _,goals:=range [][]string{{"   "},{"not a migration"," "}} { good.NonGoals=goals; if len(ValidateChange(good))==0 { t.Fatalf("blank non-goal accepted: %#v",goals) } }\n}\n\nfunc TestValidateChange(t *testing.T){',
  'spec test',
);
exercises.spec.reference = replaceOnce(
  exercises.spec.reference,
  'if len(s.NonGoals)==0{v=append(v,"missing non-goals")};if len(s.Tasks)==0',
  'if len(s.NonGoals)==0{v=append(v,"missing non-goals")};for i,g:=range s.NonGoals{if strings.TrimSpace(g)==""{v=append(v,fmt.Sprintf("blank non-goal %d",i))}};if len(s.Tasks)==0',
  'spec validation',
);

const feedback = {
  'supplement-dewu-agent-gateway': [
    ['Gateway 只管模型入口，读取日志要交给受控 Tool。', '职责分清后，Agent 才能编排有证据的诊断。', 'Chat 没有读取日志，猜测不能当根因。'],
    ['Gateway 不替工具执行写操作，写权限仍由工具边界控制。', 'Gateway 管接入、路由、预算和观测。', '原始数据不该为了路由而全部送入模型。'],
  ],
  'supplement-deepseek-plugin-effects': [
    ['逆序释放是为了依赖关系，不是为了遍历速度。', '先拆后启动的依赖者，先启动的服务才能安全退出。', '清理运行时 effect 不等于回滚数据库写入。'],
    ['清理函数不代表插件获得额外权限。', 'disposer 说明运行时 effect 有清理路径。', '进程退出不会自动撤销已经发生的远端动作。'],
  ],
  'supplement-deepseek-subagent-drain': [
    ['封入口不能撤销已经执行的工具调用。', '先停止创建新孩子，树才能逐步收束。', '孩子仍在运行时先释放父节点会丢失所有权。'],
    ['中断一轮不会自动删除整棵 Agent 树。', '持久会话、已发布结果和外部副作用仍需分别处理。', '中断不会把已经写出的数据自动撤销。'],
  ],
  'supplement-deepseek-compaction-transaction': [
    ['未闭合 start 不是摘要正确的证明。', 'end 写入失败或硬崩溃才会留下 orphan start。', '未闭合状态不能证明原始证据已经安全删除。'],
    ['字符数不能决定工具调用与结果能否拆开。', '调用和结果成对保留，模型才能理解因果。', '问题在语义完整性，不是 token 一定变多。'],
  ],
  'supplement-dewu-data-minimum': [
    ['手机号可以序列化，问题是这次叙事根本用不到。', '只传汇总值，才符合最小披露。', '风险不能说成必然泄露，仍应减少无关数据。'],
    ['没有样本时写 0 会伪造一个平均值。', 'AverageKnown=false 明确表示没有分母。', '借上周数据估算会把猜测混进本周事实。'],
  ],
  'supplement-dewu-log-evidence': [
    ['到上限只表示停止读取，不表示证据读全。', '标记 Incomplete，并保留已读证据与原因。', '模型不能补写没有读取到的日志。'],
    ['Skill 定步骤，不该直接拿生产库权限；Tool 提供只读日志。', '固定步骤和动态只读数据分工清楚。', 'Skill 和 Tool 还承担步骤约束与真实取数。'],
  ],
  'supplement-dewu-ai-review-gate': [
    ['用例条数没有固定上限，也不能代表覆盖。', '去重后按正常、边界、失败路径核对证据。', '人工写得多也不能代替按类别检查。'],
    ['缺证据的 AI 结论不能直接决定上线。', 'AI 提候选，测试和人工复核确认结论。', 'AI CR 不能替代确定性测试。'],
  ],
  'supplement-dewu-spec-harness': [
    ['NonGoals 是范围边界，不会授予模型权限。', '写清不做什么，才能阻止任务顺手扩张。', '非目标应公开约束范围，不能藏失败测试。'],
    ['参考实现可能不符合当前需求，不能照抄。', '先明确本次取舍，再借鉴参考实现。', '编译通过只证明语法和部分行为，不等于需求正确。'],
  ],
};

lessons.forEach((lesson, lessonIndex) => {
  const reasons = feedback[lesson.id];
  if (!reasons || reasons.length !== lesson.selfCheck.length) throw new Error(`feedback missing: ${lesson.id}`);
  lesson.selfCheck.forEach((quiz, questionIndex) => {
    const wrong = quiz.choices.filter((choice) => choice !== quiz.answer);
    if (wrong.length !== 2) throw new Error(`unexpected choices: ${lesson.id}/${questionIndex}`);
    const position = (lessonIndex * 2 + questionIndex) % 3;
    const ordered = [...wrong];
    ordered.splice(position, 0, quiz.answer);
    const originalFeedback = reasons[questionIndex];
    const lookup = new Map([[wrong[0], originalFeedback[0]], [quiz.answer, originalFeedback[1]], [wrong[1], originalFeedback[2]]]);
    quiz.choices = ordered;
    quiz.correctIndex = position;
    quiz.feedback = ordered.map((choice) => lookup.get(choice));
  });
});

const subagent = lessons.find((lesson) => lesson.id === 'supplement-deepseek-subagent-drain');
subagent.projectExercise.testIntent = '稳定顺序、缺父、环、空白或重复 ID、空白父 ID 和 inactive。';
const spec = lessons.find((lesson) => lesson.id === 'supplement-dewu-spec-harness');
spec.projectExercise.testIntent = 'Why、范围、非目标逐条非空白、任务完整性和完整规格通过。';

fs.writeFileSync(lessonPath, JSON.stringify(lessons, null, 2) + '\n');
fs.writeFileSync(exercisePath, JSON.stringify(exercises, null, 2) + '\n');
console.log('Updated 2 fixed exercises and 16 contextual self-checks.');
