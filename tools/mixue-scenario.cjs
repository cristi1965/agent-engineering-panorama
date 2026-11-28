const preservedKeys=new Set(['id','url','href','path','source','sourceUrl','videoUrl','referenceCode','correctAnswer','runnableCode']);
const codeKeys=new Set(['code','sql','referenceCode']);
const businessText=input=>{
 let s=input;
 if(/usage|计费|供应商|模型费用|输入用量|输出用量/i.test(s)&&!/原账单 API/.test(s))s=s.replace(/(?<!供应商)账单/g,'供应商账单');
 return s.replace(/供应商账单|模型账单|API账单|云账单|计费账单|费用账单/g,m=>m.replace('账单','\uE000')).replace(/账单/g,'订单').replace(/\uE000/g,'账单').replace(/笔记本/g,'柠檬水').replace(/水杯/g,'奶茶').replace(/加州顾客/g,'CA 区域会员').replace(/加州/g,'CA 区域').replace(/餐饮订单/g,'饮品订单').replace(/奶茶的 color 是 blue/g,'奶茶包装的 color 是 blue');
};
// Keep executable payloads/IDs unchanged; only comments can change in Go source.
const codeText=s=>s.replace(/笔记本/g,'柠檬水').replace(/水杯/g,'奶茶').split('\n').map(line=>{const pos=line.indexOf('//');return pos>=0?line.slice(0,pos)+businessText(line.slice(pos)):line;}).join('\n');
function applyMixueScenario(book){
 const walk=(value,key='',inSource=false,inCode=false)=>{
  if(typeof value==='string'){
   if(preservedKeys.has(key)||inSource)return value;
   if(inCode||codeKeys.has(key))return codeText(value);
   return businessText(value);
  }
  if(Array.isArray(value))return value.map(v=>walk(v,key,inSource,inCode));
  if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,walk(v,k,inSource||['sourceRefs','officialRefs','sources'].includes(k),inCode||['code','referenceCode'].includes(k))]));
  return value;
 };
 // Preserve quoted source titles; edit only the authored instructional content.
 const transformed=walk(book);Object.assign(book,transformed);
 const units=book.chapters.flatMap(c=>[c,...c.supplements]);
 for(const unit of units){
  if(unit.sqlLesson||unit.sqlVideoPart||/订单|Bill|ledger/i.test(JSON.stringify({...unit,supplements:undefined,sourceRefs:undefined}))){
   unit.businessScenario={name:'蜜雪冰城门店',note:'本例使用蜜雪冰城虚构门店数据，价格与流程仅作示例。'};
  }
  if(unit.sqlLesson||unit.sqlVideoPart){unit.businessScenario.detail='Ana、Bo、Cy 是三位会员的演示别名；CA、NY 是演示区域代码。60、50、30 表示虚构团购订单金额，不是单杯标价。商品示例为柠檬水和奶茶；JSON 例子的 color 表示包装颜色。表名、编号和查询结果保持前后统一。';}
 }
 book.businessScenario={name:'蜜雪冰城门店',revision:'19.10.1',note:'虚构门店示例，不代表品牌官方内部系统、菜单价格或实际经营规则。',codeCompatibility:'Bill、ledger、餐饮/交通等既有接口与枚举保留兼容；业务讲解将 Bill 视作门店收款订单，分类示例分别对应饮品消费与配送费用。'};
}
module.exports={applyMixueScenario,businessText};
