const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');

const root = path.resolve(__dirname, '..');
const book = JSON.parse(fs.readFileSync(path.join(root, 'interactive/data/book.json'), 'utf8'));
const exercises = JSON.parse(fs.readFileSync(path.join(root, 'runner/exercises.json'), 'utf8'));
const references = JSON.parse(fs.readFileSync(path.join(root, 'runner/reference-solutions-v18.9.json'), 'utf8'));
const expected = [
  'supplement-dewu-agent-gateway',
  'supplement-deepseek-plugin-effects',
  'supplement-deepseek-subagent-drain',
  'supplement-deepseek-compaction-transaction',
  'supplement-dewu-data-minimum',
  'supplement-dewu-log-evidence',
  'supplement-dewu-ai-review-gate',
  'supplement-dewu-spec-harness',
];

const adversarialCases = {
  'supplement-dewu-agent-gateway': [{
    name:'ignores-empty-goal-and-negative-token',
    code:'package main\n\ntype RouteRequest struct{Goal,Tool string;EstimatedTokens int};type GatewayPolicy struct{AllowedTools map[string]bool;TokenBudget int};type RouteDecision struct{Layer,Reason string;Allowed bool}\nfunc RouteRequestToLayer(r RouteRequest,p GatewayPolicy)RouteDecision{if r.EstimatedTokens>p.TokenBudget{return RouteDecision{}};if r.Tool==""{return RouteDecision{Layer:"model",Allowed:true}};if !p.AllowedTools[r.Tool]{return RouteDecision{}};return RouteDecision{Layer:"agent",Allowed:true}}\n',
  }],
  'supplement-deepseek-subagent-drain': [{
    name:'ignores-empty-and-duplicate-id',
    code:'package main\n\nimport "errors"\ntype AgentNode struct{ID,Parent string;Active bool};var errTree=errors.New("invalid agent tree")\nfunc DrainOrder(nodes []AgentNode)([]string,error){by:=map[string]AgentNode{};kids:=map[string][]string{};for _,n:=range nodes{by[n.ID]=n};for _,n:=range nodes{if n.Parent!=""{if _,ok:=by[n.Parent];!ok{return nil,errTree};kids[n.Parent]=append(kids[n.Parent],n.ID)}};state:=map[string]int{};out:=[]string{};var visit func(string)error;visit=func(id string)error{if state[id]==1{return errTree};if state[id]==2{return nil};state[id]=1;for _,c:=range kids[id]{if err:=visit(c);err!=nil{return err}};state[id]=2;if by[id].Active{out=append(out,id)};return nil};for _,n:=range nodes{if n.Parent==""{if err:=visit(n.ID);err!=nil{return nil,err}}};if len(state)!=len(by){return nil,errTree};return out,nil}\n',
  }, {
    name:'accepts-whitespace-node-id',
    code:references['supplement-deepseek-subagent-drain'].code.replace('strings.TrimSpace(n.ID)=="" || n.Parent!="" && strings.TrimSpace(n.Parent)==""', 'n.ID==""'),
  }],
  'supplement-deepseek-compaction-transaction': [{
    name:'treats-summary-failure-as-orphan',
    code:'package main\n\ntype Event struct{ID,Kind,Pair string};type CompactResult struct{Events []Event;Started,Ended,Incomplete bool;EndError string}\nfunc Compact(events []Event,retain int,failAt string)CompactResult{original:=append([]Event(nil),events...);r:=CompactResult{Events:original,Started:true};if failAt!=""{r.Incomplete=true;return r};if retain<0{retain=0};start:=len(events)-retain;if start<0{start=0};if start<len(events)&&events[start].Kind=="tool_result"&&start>0&&events[start-1].Kind=="tool_call"&&events[start-1].Pair==events[start].Pair{start--};r.Events=append([]Event{{ID:"summary",Kind:"summary"}},events[start:]...);r.Ended=true;return r}\n',
  }],
  'supplement-dewu-log-evidence': [{
    name:'swallows-query-errors-and-mixes-traces',
    code:'package main\n\ntype LogRecord struct{TraceID,Service,Message string};type Page struct{Records []LogRecord;Next string};type LogSource interface{QueryPage(string,string)(Page,error)};type EvidenceReport struct{Records []LogRecord;Complete bool;Reason string}\nfunc CollectTraceEvidence(src LogSource,traceID string,maxPages int)EvidenceReport{r:=EvidenceReport{};seen:=map[string]bool{};cursor:="";for page:=0;page<maxPages;page++{if seen[cursor]{r.Reason="cursor loop";return r};seen[cursor]=true;p,_:=src.QueryPage(traceID,cursor);r.Records=append(r.Records,p.Records...);if p.Next==""{r.Complete=true;return r};cursor=p.Next};r.Reason="page limit";return r}\n',
  }],
  'supplement-dewu-ai-review-gate': [{
    name:'ignores-candidate-evidence',
    code:'package main\n\ntype Candidate struct{ID,Kind,Evidence string;HumanConfirmed bool};type GateReport struct{Passed bool;Missing,Rejected []string}\nfunc GateCandidates(cs []Candidate,req []string)GateReport{r:=GateReport{};seen:=map[string]bool{};covered:=map[string]bool{};for _,c:=range cs{if c.ID==""||seen[c.ID]||!c.HumanConfirmed{r.Rejected=append(r.Rejected,c.ID);continue};seen[c.ID]=true;covered[c.Kind]=true};for _,k:=range req{if !covered[k]{r.Missing=append(r.Missing,k)}};r.Passed=len(r.Missing)==0&&len(r.Rejected)==0;return r}\n',
  }],
  'supplement-dewu-spec-harness': [{
    name:'accepts-whitespace-non-goal',
    code:references['supplement-dewu-spec-harness'].code.replace('for i,g:=range s.NonGoals{if strings.TrimSpace(g)==""{v=append(v,fmt.Sprintf("blank non-goal %d",i))}};', ''),
  }],
};

const all = book.chapters.flatMap((chapter) => [chapter, ...chapter.supplements]);
for (const id of expected) {
  const item = all.find((unit) => unit.id === id);
  if (!item) throw new Error('missing lesson: ' + id);
  if (!item.eli5 || !['purpose','analogy','mechanism','whenItMatters'].every((key) => item.eli5[key])) throw new Error('bad eli5: ' + id);
  if (!item.sourceRefs || item.sourceRefs.length === 0 || item.sourceRefs.some((source) => !source.url.startsWith('https://'))) throw new Error('bad sources: ' + id);
  if (item.dialogue.length !== 4 || item.selfCheck.length !== 2 || !item.projectExercise || !item.projectExercise.code) throw new Error('bad learning contract: ' + id);
}
const actualStats = {
  chapters: book.chapters.length,
  supplements: book.chapters.reduce((sum, chapter) => sum + chapter.supplements.length, 0),
  dialogueTurns: book.chapters.reduce((sum, chapter) => sum + chapter.dialogue.length + chapter.supplements.reduce((n, item) => n + item.dialogue.length, 0), 0),
  codeBlocks: book.chapters.reduce((sum, chapter) => sum + (chapter.code ? 1 : 0) + chapter.supplements.reduce((n, item) => n + (item.code ? 1 : 0), 0), 0),
};
if (JSON.stringify(actualStats) !== JSON.stringify(book.stats)) throw new Error('stale stats');
if (JSON.stringify(book).includes('补页')) throw new Error('visible legacy term remains in book data');

const results = [];
for (const id of expected) {
  const exercise = exercises[id];
  const reference = references[id];
  if (!exercise || !reference) throw new Error('missing exercise/reference: ' + id);
  const run = (code) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'manga-go-v189-'));
    fs.writeFileSync(path.join(dir, 'go.mod'), 'module verify.local/exercise\n\ngo 1.22\n');
    fs.writeFileSync(path.join(dir, 'exercise.go'), code);
    fs.writeFileSync(path.join(dir, 'exercise_test.go'), exercise.test);
    const output = cp.spawnSync('go', ['test', './...'], {cwd:dir, encoding:'utf8', timeout:30000});
    fs.rmSync(dir, {recursive:true, force:true});
    return {status:output.status, signal:output.signal, output:(output.stdout || '') + (output.stderr || '')};
  };
  const starter = run(exercise.code);
  if (starter.status === 0) throw new Error('starter unexpectedly passed: ' + id);
  const solved = run(reference.code);
  if (solved.status !== 0) throw new Error('reference failed: ' + id + '\n' + solved.output);
  const rejected = [];
  for (const adversarial of adversarialCases[id] || []) {
    const result = run(adversarial.code);
    if (result.status === 0) throw new Error('adversarial implementation passed: ' + id + ' / ' + adversarial.name);
    rejected.push(adversarial.name);
  }
  results.push({id, starter:'failed-as-expected', reference:'passed', adversarialRejected:rejected});
}
console.log(JSON.stringify({version:book.version, stats:actualStats, exercises:results}, null, 2));
