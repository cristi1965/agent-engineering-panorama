const videoIndex = require('../source/mosh-sql-video-index.json');
const {sqlPageLesson} = require('./sql-page-lessons-v18.16.cjs');

const fills = [
  ['只看加州顾客：WHERE ____ = \'CA\'', 'state'],
  ['按积分从高到低：ORDER BY points ____', 'DESC'],
  ['只取前 3 行：____ 3', 'LIMIT'],
  ['把订单和顾客连起来：ON o.customer_id = c.____', 'customer_id'],
  ['按顾客分组：GROUP BY c.____', 'customer_id'],
  ['只看总额超过 100 的组：____ SUM(o.total) > 100', 'HAVING'],
  ['更新前开启事务：START ____', 'TRANSACTION'],
  ['看查询计划：____ SELECT * FROM orders WHERE customer_id = 1', 'EXPLAIN'],
  ['只找有订单的顾客：WHERE ____ (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id)', 'EXISTS'],
  ['把两次查询的结果合成一列且去重：SELECT state FROM customers ____ SELECT state FROM customers', 'UNION'],
  ['空值显示为 0：____(SUM(o.total), 0)', 'COALESCE'],
  ['给查询结果起一个可重用的名字：CREATE ____ customer_spending AS ...', 'VIEW'],
  ['给一组 SQL 起名并按需调用：CREATE ____ get_customer_orders(...)', 'PROCEDURE'],
  ['只有金额大于零才能存入：CHECK (total ____ 0)', '>'],
  ['订单状态改变时自动记录日志：CREATE ____ orders_audit ...', 'TRIGGER'],
  ['事务失败时撤销尚未提交的修改：____', 'ROLLBACK'],
  ['修改两行前，先锁住要改的行：SELECT ... FOR ____', 'UPDATE'],
  ['按顾客和订单编号建联合索引：CREATE INDEX ... ON orders(customer_id, ____)', 'order_id'],
  ['让账号只能读订单：GRANT ____ ON sql_store.orders TO ...', 'SELECT'],
  ['Go 查询后检查遍历错误：return rows.____()', 'Err'],
  ['建立商店数据库：CREATE ____ sql_store', 'DATABASE'],
  ['修改 Bo 的积分：____ customers SET points = 30 WHERE customer_id = 2', 'UPDATE'],
  ['每行都要有不重复的编号：customer_id BIGINT ____ KEY', 'PRIMARY'],
];

const sections = [
  {title:'1. 先认表', why:'一张表存一类东西，编号用来把表连起来。', sql:'CREATE DATABASE sql_store;\nUSE sql_store;\nCREATE TABLE customers (\n  customer_id BIGINT PRIMARY KEY,\n  first_name VARCHAR(50) NOT NULL,\n  state CHAR(2),\n  points INT NOT NULL DEFAULT 0\n);\nCREATE TABLE orders (\n  order_id BIGINT PRIMARY KEY,\n  customer_id BIGINT NOT NULL,\n  total DECIMAL(10,2) NOT NULL,\n  status VARCHAR(20) NOT NULL,\n  FOREIGN KEY (customer_id) REFERENCES customers(customer_id)\n);', result:'customers 存顾客；orders 存订单；customer_id 把两表连起来。'},
  {title:'2. 放入可核对的数据', why:'每个后续查询都用这几行，结果可以自己算出来。', sql:"INSERT INTO customers VALUES\n  (1, 'Ana', 'CA', 80), (2, 'Bo', 'NY', 20),\n  (3, 'Cy', 'CA', 120);\nINSERT INTO orders VALUES\n  (101, 1, 60.00, 'paid'), (102, 1, 50.00, 'paid'),\n  (103, 2, 30.00, 'draft');", result:'Ana 有两单共 110；Bo 有一单 30；Cy 暂无订单。'},
  {title:'3. 查一张表', why:'SELECT 选列，WHERE 过滤行，ORDER BY 排序，LIMIT 限制返回量。', sql:"SELECT customer_id, first_name, points\nFROM customers\nWHERE state = 'CA' AND points >= 80\nORDER BY points DESC\nLIMIT 3;", result:'先看到 Cy（120），再看到 Ana（80）。'},
  {title:'3A. 常用筛选写法', why:'IN 选几个值，BETWEEN 包含两端，LIKE 找固定模式；没有值要用 IS NULL，不能写 = NULL。', sql:"SELECT DISTINCT state FROM customers WHERE state IN ('CA', 'NY');\nSELECT first_name FROM customers WHERE points BETWEEN 30 AND 100;\nSELECT first_name FROM customers WHERE first_name LIKE 'A%';\nSELECT first_name FROM customers WHERE state IS NULL;", result:'第一条返回 CA、NY；第二条返回 Ana；第三条返回 Ana；第四条当前为空。'},
  {title:'4. 改和删要先缩小范围', why:'UPDATE、DELETE 没有 WHERE 可能影响整张表。先用同一条件 SELECT 核对目标。', sql:"SELECT * FROM customers WHERE customer_id = 2;\nUPDATE customers SET points = points + 10 WHERE customer_id = 2;\n-- 删除订单前先查：SELECT * FROM orders WHERE order_id = 103;\n-- DELETE FROM orders WHERE order_id = 103;", result:'Bo 的积分由 20 变 30；删除示例留作手动确认。'},
  {title:'5. 把两张表连起来', why:'INNER JOIN 只要有订单的顾客；LEFT JOIN 还会保留没下单的 Cy。', sql:'SELECT c.first_name, o.order_id, o.total\nFROM customers AS c\nLEFT JOIN orders AS o ON o.customer_id = c.customer_id\nORDER BY c.customer_id, o.order_id;', result:'Ana 两行；Bo 一行；Cy 一行且订单列为 NULL。'},
  {title:'6. 按人汇总', why:'GROUP BY 分组；HAVING 过滤汇总后的组。LEFT JOIN 配合 COALESCE，让没订单的人显示 0。', sql:'SELECT c.customer_id, c.first_name,\n       COALESCE(SUM(o.total), 0) AS spent\nFROM customers AS c\nLEFT JOIN orders AS o ON o.customer_id = c.customer_id\nGROUP BY c.customer_id, c.first_name\nHAVING COALESCE(SUM(o.total), 0) > 100;', result:'只返回 Ana，spent = 110.00。'},
  {title:'6A. 没有订单时怎么计数', why:'LEFT JOIN 会给 Cy 留一行空订单。COUNT(*) 会数这行；COUNT(o.order_id) 只数真实订单编号。', sql:'SELECT c.first_name, COUNT(o.order_id) AS order_count,\n       COALESCE(SUM(o.total), 0) AS spent\nFROM customers AS c\nLEFT JOIN orders AS o ON o.customer_id = c.customer_id\nGROUP BY c.customer_id, c.first_name;', result:'Ana 是 2，Bo 是 1，Cy 是 0；Cy 的 spent 是 0。'},
  {title:'7. 子查询回答“谁比平均值高”', why:'内层先算平均积分，外层筛顾客。先分别运行内层和外层，错误更好找。', sql:'SELECT first_name, points\nFROM customers\nWHERE points > (SELECT AVG(points) FROM customers);', result:'平均积分约 73.33；Ana（80）和 Cy（120）符合。'},
  {title:'8. 多步修改放进事务', why:'需要同成同败的写入放在事务里；失败 ROLLBACK，成功 COMMIT。', sql:"START TRANSACTION;\nUPDATE orders SET status = 'paid' WHERE order_id = 103;\nUPDATE customers SET points = points + 5 WHERE customer_id = 2;\nCOMMIT;\n-- 任一步失败时改用 ROLLBACK;", result:'订单状态和积分一起提交；断线时不要只靠客户端猜提交结果。'},
  {title:'8A. 两人同时改同一行', why:'并发时先锁定目标行，检查当前状态，再写入；锁等待、死锁和超时都要处理。', sql:"START TRANSACTION;\nSELECT status FROM orders WHERE order_id = 103 FOR UPDATE;\nUPDATE orders SET status = 'paid'\nWHERE order_id = 103 AND status = 'draft';\nCOMMIT;", result:'只有原状态仍是 draft 时才更新；代码还要检查受影响行数。锁不能替代权限检查。'},
  {title:'9. 给常用过滤建索引', why:'索引像目录，能减少扫描，但写入要维护它；先测查询再决定。', sql:'CREATE INDEX idx_orders_customer_id ON orders(customer_id);\nEXPLAIN SELECT * FROM orders WHERE customer_id = 1;', result:'看 EXPLAIN 的访问类型、key 和 rows；小样本可能不走索引，不能凭三行数据判断性能。'},
  {title:'9A. 分页要稳定排序', why:'LIMIT/OFFSET 简单，但数据新增时可能重复或漏行；大量数据时可用上次看到的编号继续取。', sql:'SELECT order_id, total FROM orders\nWHERE order_id > 101\nORDER BY order_id\nLIMIT 2;', result:'返回 102、103；用稳定且唯一的排序键继续翻页。'},
  {title:'10. Go 调用要传参数', why:'用户输入不能拼进 SQL 字符串；占位符由驱动绑定，权限和租户条件仍要由服务端决定。', sql:'rows, err := db.QueryContext(ctx,\n  "SELECT order_id, total FROM orders WHERE customer_id = ?",\n  customerID)\nif err != nil { return err }\ndefer rows.Close()', result:'这是 Go 代码，不直接贴进 MySQL 控制台；真实项目还要处理 Scan 错误和 rows.Err()。'},
  {title:'11. 两张表之外：给订单加商品', why:'订单和商品是多对多：一单可买多件商品，一件商品也可出现在多单。中间的 order_items 记录数量和成交单价。', sql:'CREATE TABLE products (\n  product_id BIGINT PRIMARY KEY,\n  name VARCHAR(80) NOT NULL\n);\nCREATE TABLE order_items (\n  order_id BIGINT NOT NULL,\n  product_id BIGINT NOT NULL,\n  quantity INT NOT NULL,\n  unit_price DECIMAL(10,2) NOT NULL,\n  PRIMARY KEY (order_id, product_id),\n  FOREIGN KEY (order_id) REFERENCES orders(order_id),\n  FOREIGN KEY (product_id) REFERENCES products(product_id)\n);', result:'order_items 的一行表示“某订单买了某商品几件”；成交价存这里，避免商品改价后旧订单金额跟着变。'},
  {title:'12. 连三张表', why:'先从想要的结果反推：要顾客名和商品名，就沿订单、订单明细走到商品。先补入这三行样本。', sql:"INSERT INTO products VALUES (1, '笔记本'), (2, '水杯');\nINSERT INTO order_items VALUES\n  (101, 1, 2, 20.00), (101, 2, 1, 20.00), (102, 2, 1, 50.00);\nSELECT c.first_name, o.order_id, p.name, i.quantity\nFROM customers AS c\nJOIN orders AS o ON o.customer_id = c.customer_id\nJOIN order_items AS i ON i.order_id = o.order_id\nJOIN products AS p ON p.product_id = i.product_id\nORDER BY o.order_id, p.product_id;", result:'返回 Ana 的三条商品明细；Bo 的订单 103 没有商品明细，不会出现在 INNER JOIN 结果里。'},
  {title:'13. 先问“有没有”：EXISTS', why:'只想知道顾客是否下过单，不需要把所有订单都连出来。EXISTS 找到一条匹配就够。', sql:'SELECT c.first_name\nFROM customers AS c\nWHERE EXISTS (\n  SELECT 1 FROM orders AS o\n  WHERE o.customer_id = c.customer_id\n);', result:'Ana 和 Bo；Cy 没有订单。NOT EXISTS 则能找出 Cy。'},
  {title:'14. 合并同一种名单', why:'UNION 把两组同列数、相容类型的结果接起来并去重；需要保留重复行用 UNION ALL。', sql:"SELECT first_name AS name FROM customers WHERE state = 'CA'\nUNION\nSELECT first_name AS name FROM customers WHERE points < 30;", result:'得到 Ana、Cy、Bo 三个名字；UNION 的结果顺序不保证，需排序就给最外层加 ORDER BY。'},
  {title:'15. 日期和条件表达式', why:'营业报表常要按月份筛选、把空值改成可读结果。范围条件尽量直接写在原始列上，便于利用索引。', sql:"SELECT order_id,\n  CASE WHEN status = 'paid' THEN '已付款' ELSE '待付款' END AS state_name,\n  COALESCE(total, 0) AS amount\nFROM orders\nWHERE order_id >= 101 AND order_id < 103;", result:'101 和 102 都是已付款。当前表没有日期列；真实按月查询可用 created_at >= 月初 AND created_at < 下月月初。'},
  {title:'16. 视图：给常用查询起名', why:'同一段连表汇总常被多处读取，可以做成视图；视图通常保存的是查询定义，不是自动同步的结果缓存。', sql:'CREATE VIEW customer_spending AS\nSELECT c.customer_id, c.first_name,\n       COALESCE(SUM(o.total), 0) AS spent\nFROM customers AS c\nLEFT JOIN orders AS o ON o.customer_id = c.customer_id\nGROUP BY c.customer_id, c.first_name;\nSELECT * FROM customer_spending WHERE spent > 100;', result:'返回 Ana 和 110.00；视图权限也要单独考虑，不能把它当安全边界的唯一保证。'},
  {title:'17. 存储过程：把数据库操作封起来', why:'有些固定查询需要由数据库提供统一入口。下面示例要在 MySQL 命令行或支持 DELIMITER 的工具执行。', sql:'DELIMITER //\nCREATE PROCEDURE get_customer_orders(IN p_customer_id BIGINT)\nBEGIN\n  SELECT order_id, total FROM orders\n  WHERE customer_id = p_customer_id\n  ORDER BY order_id;\nEND //\nDELIMITER ;\nCALL get_customer_orders(1);', result:'返回 Ana 的 101、102 两笔订单；DELIMITER 是客户端指令，不属于存储过程本身。Go 服务的业务规则仍需明确归属。'},
  {title:'18. 触发器和审计表', why:'触发器适合记录数据库层面的变化，但它是隐式动作；团队要能查到定义并测试副作用。先建日志表，再建触发器。', sql:"CREATE TABLE order_audit (\n  audit_id BIGINT AUTO_INCREMENT PRIMARY KEY,\n  order_id BIGINT NOT NULL,\n  old_status VARCHAR(20) NOT NULL,\n  new_status VARCHAR(20) NOT NULL\n);\nDELIMITER //\nCREATE TRIGGER orders_audit AFTER UPDATE ON orders\nFOR EACH ROW\nBEGIN\n  IF OLD.status <> NEW.status THEN\n    INSERT INTO order_audit(order_id, old_status, new_status)\n    VALUES (NEW.order_id, OLD.status, NEW.status);\n  END IF;\nEND //\nDELIMITER ;", result:'之后把订单 103 从 draft 改为 paid，会新增一条审计记录；这段要在支持 DELIMITER 的客户端运行。'},
  {title:'19. 类型与约束：挡住坏数据', why:'金额要用 DECIMAL，不能用会出现舍入误差的浮点数。NOT NULL、外键和 CHECK 在写入时守住底线。', sql:'CREATE TABLE payments (\n  payment_id BIGINT PRIMARY KEY,\n  order_id BIGINT NOT NULL,\n  amount DECIMAL(10,2) NOT NULL,\n  paid_at DATETIME NULL,\n  FOREIGN KEY (order_id) REFERENCES orders(order_id),\n  CONSTRAINT positive_payment CHECK (amount > 0)\n);', result:'金额为 0 或负数会被拒绝；日期未知时用 NULL，不要用假日期。请用支持 CHECK 约束的 MySQL 8.4。'},
  {title:'20. 事务隔离：两个人同时看账', why:'隔离级别决定事务之间何时看见对方的修改。MySQL InnoDB 默认 REPEATABLE READ；先弄清读到旧值是否允许。', sql:'SET TRANSACTION ISOLATION LEVEL READ COMMITTED;\nSTART TRANSACTION;\nSELECT total FROM orders WHERE order_id = 103;\n-- 另一连接提交修改后，这里再 SELECT 可能看到新值。\nCOMMIT;', result:'READ COMMITTED 的两次普通 SELECT 可能读到不同值；需要“读后再改”时仍要设计条件更新或锁。'},
  {title:'21. 联合索引与查询计划', why:'按顾客查订单并按编号排序时，联合索引可以同时服务过滤和顺序。列顺序要跟常见查询一起判断。', sql:'CREATE INDEX idx_orders_customer_order\nON orders(customer_id, order_id);\nEXPLAIN SELECT order_id, total FROM orders\nWHERE customer_id = 1\nORDER BY order_id;', result:'看 EXPLAIN 的 key、rows 和 Extra；三行样本太小，优化器可能仍选全表扫描。真实决策要用接近线上规模的数据。'},
  {title:'22. 权限：给服务账号最小范围', why:'应用账号只拿工作所需权限。先创建专用账号，再按表授权；真实密码从安全配置提供，别写进书里的命令。', sql:"-- 在有账号管理权限的环境里执行；把密码换成安全生成的值。\nCREATE USER 'shop_reader'@'localhost' IDENTIFIED BY '<strong-password>';\nGRANT SELECT ON sql_store.orders TO 'shop_reader'@'localhost';\nSHOW GRANTS FOR 'shop_reader'@'localhost';", result:'shop_reader 能读 orders，但不能直接改它；连库所需的其他表权限需要逐项补齐。不要在共享数据库随手执行账号管理命令。'},
  {title:'23. Go 把结果读完', why:'QueryContext 返回的是逐行读取的结果；每行 Scan，最后检查 rows.Err。查询超时和连接池也由服务管理。', sql:'rows, err := db.QueryContext(ctx,\n  "SELECT order_id, total FROM orders WHERE customer_id = ?", customerID)\nif err != nil { return err }\ndefer rows.Close()\nfor rows.Next() {\n  var id int64\n  var total float64 // 示例简化；金额应用定点表示\n  if err := rows.Scan(&id, &total); err != nil { return err }\n}\nreturn rows.Err()', result:'这是 Go 代码；实际金额应使用分/整数或可靠的 decimal 类型，避免 float64 精度问题。'},
  {title:'24. 正则筛选和条件优先级', why:'LIKE 适合简单前缀；REGEXP 适合更复杂的文字模式。AND 比 OR 先算，组合条件时用括号写清意图。', sql:"SELECT first_name FROM customers\nWHERE first_name REGEXP '^(Ana|Bo)$'\n  AND (state = 'CA' OR points < 30);", result:'返回 Ana 和 Bo。正则通常比精确匹配更费力；编号和状态优先用 = 或 IN。'},
  {title:'25. 一张表也能自己连自己', why:'如果顾客有推荐人，推荐人也是顾客；同一张表起两个别名，就能把编号变成名字。', sql:"ALTER TABLE customers ADD COLUMN referrer_id BIGINT NULL;\nUPDATE customers SET referrer_id = 1 WHERE customer_id = 2;\nSELECT c.first_name AS customer, r.first_name AS referrer\nFROM customers AS c\nLEFT JOIN customers AS r ON r.customer_id = c.referrer_id\nORDER BY c.customer_id;", result:'Bo 的推荐人是 Ana；Ana 和 Cy 没有推荐人，推荐人列为 NULL。此例会修改表，需在自己的示例库执行。'},
  {title:'26. 汇总后再加一行总计', why:'报表除了每个人花了多少，常要最后一行总额。ROLLUP 能加总计行，但要识别那一行不是某个顾客。', sql:'SELECT customer_id, SUM(total) AS spent\nFROM orders\nGROUP BY customer_id WITH ROLLUP;', result:'顾客 1 是 110，顾客 2 是 30，末尾 customer_id 为 NULL 的行是总计 140。'},
  {title:'27. JSON 放在需要灵活扩展的地方', why:'偶尔变化的附加信息可以放 JSON；常要筛选和关联的核心字段仍应单独成列。', sql:"ALTER TABLE products ADD COLUMN details JSON NULL;\nUPDATE products SET details = JSON_OBJECT('color', 'blue')\nWHERE product_id = 2;\nSELECT name, JSON_UNQUOTE(JSON_EXTRACT(details, '$.color')) AS color\nFROM products WHERE product_id = 2;", result:'水杯的 color 是 blue。这个例子要先执行第 11、12 节；不要用 JSON 代替整个关系模型。'},
  {title:'28. 改表先想旧数据', why:'新增非空列时，已有行必须有值。先加带默认值的列，再逐步让服务写入新数据，最后收紧约束。', sql:"ALTER TABLE orders\nADD COLUMN currency CHAR(3) NOT NULL DEFAULT 'CNY';\nSELECT order_id, currency FROM orders ORDER BY order_id;", result:'三笔旧订单都得到 CNY。真实项目改大表前，要评估锁表、回填时间和回滚办法。'},
];

const chapter = {
  id:'chapter-32', kind:'chapter', number:32,
  title:'第 32 章  MySQL：用一家小店讲透 SQL', shortTitle:'MySQL：用一家小店讲透 SQL',
  volume:{title:'卷六  数据库与 SQL', description:'从表、查询到事务和索引。'},
  goal:'用一家小店的数据，写出查询和修改语句，并说清数据设计、事务、性能与权限各解决什么问题。',
  transitionIn:'前面讲 Agent 怎样使用数据；这里把 MySQL 查询从头走一遍。',
  opening:['这章按 15 个主题分开：先用三位顾客、三笔订单讲清查询，再给小店加商品、付款和审计。','下面两段先建立 sql_store 数据库和初始数据。后面每页都以这组初始数据为准；改动数据后，重建示例库再核对预期结果。','先让查询返回对的行，再考虑写入安全、事务、性能和权限。'],
  dialogue:[{speaker:'陈平安',text:'我想查加州顾客，先背所有 SQL 语法吗？'},{speaker:'阮秀',text:'不用。先选表、选列，再写筛选条件。'},{speaker:'周米粒',text:'顾客和订单分开存，怎样知道谁买了什么？'},{speaker:'宁姚',text:'用 customer_id 连接；没下单的人要看见，就用 LEFT JOIN。'}],
  mnemonic:'从表到行，再从行到关系、汇总和安全写入。', analogy:'像整理小店账簿：先分册，再按条件翻页，最后合账。',
  eli5:{purpose:'能自己写 SQL 查账、改账和检查慢查询。',analogy:'像整理小店账簿：先分册，再按条件翻页，最后合账。',mechanism:'SELECT 查，WHERE 筛，JOIN 连，GROUP BY 汇总；事务管同成同败，索引帮忙定位。',whenItMatters:'Go 服务需要读取或修改 MySQL 数据时。'},
  glossary:[{term:'主键',meaning:'一行的稳定编号。'},{term:'外键',meaning:'指向另一张表某行的编号。'},{term:'事务',meaning:'一组写入要么一起提交，要么一起撤销。'},{term:'索引',meaning:'帮助数据库定位记录的目录。'}],
  principles:['写查询先说清要哪几列、哪几行，再加排序和数量限制。','JOIN 的 ON 写两张表的关联条件；LEFT JOIN 会保留左表没有匹配的行。','WHERE 在分组前筛行，HAVING 在分组后筛汇总结果。','UPDATE 和 DELETE 先用相同 WHERE 做 SELECT 预览；跨表写入用事务。','索引要用 EXPLAIN 和真实数据验证；Go 使用参数绑定，不拼接用户输入。'],
  pitfalls:['把 LEFT JOIN 写成 INNER JOIN，漏掉没有订单的顾客。','忘记 WHERE 导致整表更新。','把用户输入直接拼进 SQL。'],
  task:'按示例预测结果，再完成二十处 SQL 填空。',
  accept:'二十处填空全部正确；能说出 Ana 的订单总额、Cy 为什么出现在 LEFT JOIN 结果里，以及事务失败时怎么处理。',
  closing:'SQL 的主线是：取对数据、改对数据，再用事务和索引保证可靠与效率。',
  transitionOut:'完成这章后，可回到第 11 章把 SQL 放进 Go 服务。',
  visual:{type:'sequence',title:'一条 SQL 怎样变成结果',nodes:[{label:'选表',detail:'FROM customers 或 orders。'},{label:'筛行',detail:'WHERE 先保留符合条件的记录。'},{label:'关联与汇总',detail:'JOIN 连表，GROUP BY 合账。'},{label:'排序和限制',detail:'ORDER BY 决定顺序，LIMIT 决定数量。'}]},
  interviewSummary:{problem:'服务要从关系表中取对数据，并安全写入。',boundary:'查询条件、JOIN、事务和索引各解决不同问题。',evidence:'用固定三位顾客和三笔订单核对返回行；用 EXPLAIN 和事务失败场景检查行为。'},
  sourceRefs:[{label:'Code with Mosh · Complete SQL Mastery',url:'https://members.codewithmosh.com/p/complete-sql-mastery',use:'公开课程目录的覆盖范围参考；本章示例和题目原创'},{label:'Code with Mosh · SQL Cheat Sheet',url:'https://res.cloudinary.com/codewithmosh/image/upload/v1702943687/cheat-sheets/sql.pdf',use:'商店场景与 SQL 讲解顺序参考'},{label:'MySQL 8.4 Reference Manual',url:'https://dev.mysql.com/doc/refman/8.4/en/',use:'语法、事务与 EXPLAIN 的官方依据'},{label:'Go database/sql',url:'https://go.dev/doc/database/querying',use:'Go 参数化查询和结果处理'}],
  selfCheck:[], supplements:[], sqlLesson:{sections,fills:fills.map(([prompt,answer])=>({prompt,answer}))},
  learning:{level:2,label:'SQL',required:true,readingMinutes:55,practiceMinutes:30,estimatedMinutes:85,prerequisite:'可直接开始'},
  workshop:{title:'你来填 SQL',prompt:'先读上面的完整例子，再填空。每格只写缺少的关键字或列名；大小写均可。',fields:fills.map(([prompt])=>({label:prompt,kind:'text',placeholder:'在这里填空'}))},
};

const topics = [
  {name:'准备商店数据库', sections:['1.','2.'], fills:[20]},
  {name:'查询一张表', sections:['3.','3A.','24.','9A.'], fills:[0,1,2]},
  {name:'连接多张表', sections:['5.','12.','14.','25.'], fills:[3,9]},
  {name:'新增、修改和删除', sections:['4.','28.'], fills:[21]},
  {name:'汇总数据', sections:['6.','6A.','26.'], fills:[4,5]},
  {name:'复杂查询', sections:['7.','13.'], fills:[8]},
  {name:'MySQL 常用函数', sections:['15.'], fills:[10]},
  {name:'视图', sections:['16.'], fills:[11]},
  {name:'存储过程', sections:['17.'], fills:[12]},
  {name:'触发器', sections:['18.'], fills:[14]},
  {name:'事务与并发', sections:['8.','8A.','20.'], fills:[6,15,16]},
  {name:'数据类型', sections:['19.','27.'], fills:[13]},
  {name:'设计数据库', sections:['11.'], fills:[22]},
  {name:'索引与速度', sections:['9.','21.'], fills:[7,17]},
  {name:'权限与 Go 对接', sections:['10.','22.','23.'], fills:[18,19]},
];

const topicUnits = topics.map((topic, index) => {
  const unit = index === 0 ? chapter : JSON.parse(JSON.stringify(chapter));
  const selectedSections = sections.filter((section) => topic.sections.some((prefix) => section.title.startsWith(prefix)));
  const selectedFills = topic.fills.map((fillIndex) => fills[fillIndex]);
  if (selectedSections.length !== topic.sections.length) throw new Error(`missing SQL example: ${topic.name}`);
  unit.id = `chapter-${32 + index}`;
  unit.kind = 'chapter';
  unit.number = 32 + index;
  unit.supplements = [];
  unit.title = `第 ${unit.number} 章  MySQL：${topic.name}`;
  unit.shortTitle = `MySQL：${topic.name}`;
  unit.goal = `看懂“${topic.name}”的例子，并自己补完关键 SQL。`;
  unit.opening = index === 0 ? chapter.opening : [`继续用 sql_store：顾客 Ana、Bo、Cy，订单 101、102、103。以下结果按第 32 章建立的初始数据计算。${index === 2 ? '商品明细查询还要先到“设计数据库”章建立 products 和 order_items，再运行本章的插入与查询。' : ''}`];
  unit.dialogue = index === 0 ? chapter.dialogue : [
    {speaker:'陈平安',text:`这一页要处理什么？`},
    {speaker:'阮秀',text:selectedSections[0].why},
  ];
  unit.principles = selectedSections.map((section) => section.why);
  unit.task = `看完 ${selectedSections.length} 个例子，填写 ${selectedFills.length} 处 SQL。`;
  unit.accept = `${selectedFills.length} 处填空正确，并能解释这一页的示例结果。`;
  unit.closing = `这一页的关键：${selectedSections[0].result}`;
  unit.sqlLesson = {sections:selectedSections, fills:selectedFills.map(([prompt, answer]) => ({prompt,answer}))};
  unit.sqlTopicNumber = index + 1;
  unit.sqlVideoParts = videoIndex.pages.filter((page) => page.topic === index + 1).map((page) => ({...page, contentStatus:'本书原创正文已写；原视频未逐句核对'}));
  if (!unit.sqlVideoParts.length) throw new Error(`missing SQL video topic: ${topic.name}`);
  unit.workshop = {title:'你来填 SQL',prompt:'每格只写缺少的关键字或列名；大小写均可。',fields:selectedFills.map(([prompt]) => ({label:prompt,kind:'text',placeholder:'在这里填空'}))};
  unit.learning = {...chapter.learning,readingMinutes:Math.max(5, selectedSections.length * 4),practiceMinutes:Math.max(5, selectedFills.length * 3)};
  unit.learning.estimatedMinutes = unit.learning.readingMinutes + unit.learning.practiceMinutes;
  return {unit,answers:selectedFills.map(([, answer]) => answer)};
});
const mysqlChapters = topicUnits.map(({unit}, index) => {
  const videoUnits = unit.sqlVideoParts.map((part) => ({
    id:`supplement-sql-video-${String(part.page).padStart(3, '0')}`,
    kind:'supplement', number:`${unit.number}.${part.page}`,
    title:`P${part.page} · ${part.title.replace(/^【[^】]+】/, '').split('|')[0].trim()}`,
    shortTitle:`P${part.page} · ${part.title.split('|')[0].replace(/^【[^】]+】/, '').trim()}`,
    volume:unit.volume, goal:`原视频第 ${part.page} 集`,
    kicker:`${sqlPageLesson(part.page) ? '有原创讲解 · 原视频未逐句核对' : '正文待补'} · 原视频约 ${Math.ceil(part.durationSeconds / 60)} 分钟`,
    learning:{level:2,label:'SQL',required:false,estimatedMinutes:Math.ceil(part.durationSeconds / 60),prerequisite:''},
    sourceRefs:[{label:`原视频 P${part.page}`,url:part.url,use:'视频内容原始入口'}, {label:'MySQL 官方说明',url:sqlPageLesson(part.page).source,use:'本页原创解释与 SQL 的依据'}],
    sqlVideoPart:part,
    sqlPageLesson:sqlPageLesson(part.page),
    sqlTopicNumber:index + 1,
    sqlTopicID:unit.id,
    interviewSummary:unit.interviewSummary,
    dialogue:[], selfCheck:[], supplements:[],
  }));
  unit.supplements = videoUnits;
  return unit;
});

module.exports = {mysqlChapters,mysqlRubrics:Object.fromEntries(topicUnits.map(({unit,answers}) => [unit.id,answers]))};
