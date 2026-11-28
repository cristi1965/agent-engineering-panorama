'use strict';
// Explicit source patches: no generated files, executable examples or video units are changed.
const dialogue = {
32:['先建哪张表，才能知道顾客和订单的关系？','先建 customers，再建 orders；订单通过 customer_id 指向顾客。','样本为什么要先固定下来？','后面的查询都用同一组顾客与订单，才能逐行核对结果。'],
33:['只查加州且积分至少八十，查询从哪里开始？','先选 customers，用 WHERE 筛地区和积分，再排序并限制返回数量。'],
34:['要把没下单的顾客也列出来，连接该怎么选？','用 LEFT JOIN；匹配订单的顾客按订单展开，没有匹配的顾客保留一行。'],
35:['改积分前怎样确认 UPDATE 不会碰到别的顾客？','先用同一 WHERE 做 SELECT；确认目标后再修改，并复核影响行数。'],
36:['按顾客汇总消费时，没订单的人怎样显示为零？','保留 LEFT JOIN，按非空订单编号计数，再用 COALESCE 把金额空值归零。'],
37:['想找积分高于平均值的顾客，子查询先算什么？','内层先算 AVG(points)，外层再逐行比较；先分别运行两层，便于核对。'],
38:['按月份筛订单又想保留索引机会，日期条件怎么写？','对原始日期列写大于等于月初、小于下月月初，不要先给日期列套函数。'],
39:['连表汇总反复使用，怎样给它一个可复用的名字？','用 CREATE VIEW 保存查询定义；读取视图仍受底层数据和权限约束。'],
40:['固定订单查询想让数据库统一提供，怎样封装？','写存储过程并传入顾客编号；DELIMITER 只服务客户端，不是过程语句。'],
41:['订单状态改成 paid 后，怎样留下变化记录？','用触发器写审计表；先建日志表，并测试隐式副作用与执行顺序。'],
42:['订单状态和积分必须一起成功，失败时怎么办？','事务包住两次写入，成功提交、失败回滚；断线后先核对提交结果。'],
43:['金额和未知日期分别该怎样表达？','金额用 DECIMAL，日期未知用 NULL；再用非空、外键和 CHECK 约束守住边界。'],
44:['一单多商品、商品多订单，中间表要记录什么？','order_items 记录订单、商品、数量和成交价，历史价格不随商品资料改动。'],
45:['想知道查询是否真的用上索引，先看什么证据？','看 EXPLAIN 的 type、key 和 rows，再用真实数据量测耗时。'],
46:['Go 服务接收姓名和状态时，怎样避免输入变成 SQL？','SQL 写占位符并由驱动绑定；服务端仍检查权限、租户和结果读取错误。'],
};
const closing = {
32:'先固定表关系和样本，再逐步核对查询返回的行。',
33:'WHERE 筛行，ORDER BY 与 LIMIT 共同定义取数次序和数量。',
34:'LEFT JOIN 保留左表行；一对多匹配会扩行，没有匹配则让右表列为 NULL。',
35:'写入前复用 SELECT 条件核对范围，写入后复核影响行数。',
36:'LEFT JOIN 保留无订单顾客，非空编号计数后再把金额空值归零。',
37:'内层产出可比较的平均值，外层按每位顾客的积分筛选。',
38:'对日期列使用半开区间，既明确月份边界也保留索引机会。',
39:'视图保存查询定义，实际结果和访问范围仍受底层数据与权限约束。',
40:'存储过程集中参数和数据库动作，客户端分隔符不属于过程逻辑。',
41:'触发器隐式执行审计写入，必须同时验证定义、顺序和副作用。',
42:'事务让相关写入同成同败；提交结果未知时先对账再恢复。',
43:'类型和约束共同表达金额、空值与引用边界，避免用假值掩盖未知。',
44:'关联表保存多对多关系和成交事实，让历史订单不随商品改价。',
45:'EXPLAIN 解释一次计划，真实数据量与耗时才能验证索引收益。',
46:'参数绑定隔离输入与 SQL，业务权限和结果迭代仍由服务端负责。',
};
function applyEditorialCoherence(book) {
 for(let n=32;n<=46;n++) {
  const u=book.chapters.find(c=>c.id===`chapter-${n}`);
  if(!u||u.dialogue.length!==dialogue[n].length) throw Error(`Dialogue contract changed: ${n}`);
  u.dialogue=u.dialogue.map((turn,i)=>{
   if(Array.from(dialogue[n][i]).length>65) throw Error(`Long turn: ${n}/${i}`);
   return {...turn,text:dialogue[n][i]};
  });
  u.closing=closing[n];
  u.accept=u.accept.replace("这一页的示例结果", "本章 SQL 的返回结果与适用条件");
 }
 const u=book.chapters.find(c=>c.id==='chapter-34');
 const paragraphs=[
 '样本里 Ana 的 customer_id 对应订单 101、102，所以她在结果中出现两行；Bo 只对应订单 103，因此出现一行。',
 'Cy 没有匹配的 orders 行，但 LEFT JOIN 仍保留这位顾客；右侧 order_id 和 total 用 NULL 表示缺少订单。',
 ];
 const result='核对匹配关系，共有四行：Ana 对应 101、102，Bo 对应 103，Cy 的订单列为 NULL；未写 ORDER BY 时不保证返回顺序。';
 if(!u.engineeringArticle?.sections?.[0]) throw Error('Missing SQL34 article');
 u.engineeringArticle.lead='LEFT JOIN 的结果不是每位顾客一行：一对多匹配会扩行，没有匹配则补 NULL。';
 u.engineeringArticle.sections[0].paragraphs=paragraphs;
 u.engineeringArticle.sections[0].result=result;
 // sqlLesson is the authored counterpart of the article, not a video lesson.
 u.sqlLesson.sections[0].why=paragraphs.join('');
 u.sqlLesson.sections[0].result=result;
 return book;
}
module.exports={applyEditorialCoherence};
