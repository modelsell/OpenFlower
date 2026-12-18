-- =====================================================================
-- 游客认证绕过漏洞 —— 数据脏数据排查脚本（只读）
--
-- 背景：
--   apps/api/src/common/auth/jwtAuth.guard.ts extractToken() 在缺少
--   Authorization 头时，用客户端可控的 Fingerprint 头当作 user.id
--   直接签发 role='visitor' 的 JWT。攻击者可任意指定 user.id。
--
-- 本脚本只包含 SELECT / SHOW，不含任何 UPDATE / DELETE / DDL。
-- 建议在只读副本上执行；若必须在主库执行，逐条跑并关注慢查询。
--
-- 表名映射（来自 TypeORM 实体，执行前请用 §0 核对真实 DDL）：
--   users          <- user.entity.ts          （不是 user）
--   user_balances  <- userBalance.entity.ts   （不是 user_balance）
--   chatlog        <- chatLog.entity.ts       （不是 chat_log）
--   chat_group     <- chatGroup.entity.ts
--   midjourney     <- midjourney.entity.ts
--   balance_log    <- balanceLog.entity.ts
--   account_log    <- accountLog.entity.ts
-- 所有表继承 BaseEntity：id / createdAt / updatedAt / deletedAt（软删除）。
-- =====================================================================


-- =====================================================================
-- §0 结构核对与基线
-- =====================================================================

-- 0.1 核对真实表结构（synchronize 可能未执行，实体≠DDL）
SHOW CREATE TABLE users;
SHOW CREATE TABLE user_balances;
SHOW CREATE TABLE chatlog;
SHOW CREATE TABLE chat_group;
SHOW CREATE TABLE midjourney;

-- 0.2 真实 user.id 的取值区间 —— 后续所有"碰撞判定"都依赖这个基线
SELECT MIN(id)   AS min_user_id,
       MAX(id)   AS max_user_id,
       COUNT(*)  AS total_users,
       SUM(deletedAt IS NOT NULL) AS soft_deleted_users,
       MIN(createdAt) AS first_register,
       MAX(createdAt) AS last_register
FROM users;

-- 0.3 各表规模（判断后面的全表扫描是否可接受）
SELECT 'user_balances'   AS tbl, COUNT(*) AS rows_cnt FROM user_balances
UNION ALL SELECT 'chatlog',         COUNT(*) FROM chatlog
UNION ALL SELECT 'chat_group',      COUNT(*) FROM chat_group
UNION ALL SELECT 'midjourney',      COUNT(*) FROM midjourney
UNION ALL SELECT 'balance_log',     COUNT(*) FROM balance_log
UNION ALL SELECT 'account_log',     COUNT(*) FROM account_log;


-- =====================================================================
-- §1 user_balances 孤儿记录
--     validateBalance() 在 role 判断之前就调用 createBaseUserBalance(userId)，
--     所以漏洞期任何伪造指纹都会在 user_balances 落一行。
--     注意：LEFT JOIN users 时故意不过滤 u.deletedAt，
--     软删除用户的行仍在 users 表里，不会被误判成孤儿。
-- =====================================================================

-- 1.1 总量
SELECT COUNT(*)                  AS orphan_rows,
       COUNT(DISTINCT ub.userId) AS distinct_orphan_userids,
       MIN(ub.createdAt)         AS first_created,
       MAX(ub.createdAt)         AS last_created,
       SUM(COALESCE(ub.useModel3Count,0) + COALESCE(ub.useModel4Count,0)) AS total_used_calls,
       SUM(COALESCE(ub.useModel3Token,0) + COALESCE(ub.useModel4Token,0)) AS total_used_tokens
FROM user_balances ub
LEFT JOIN users u ON u.id = ub.userId
WHERE u.id IS NULL;

-- 1.2 按 userId 数值区间分桶
--     within_real_userid_range = 定向构造（伪装成真实用户），风险最高
--     above_max_userid         = 随机指纹（ClientJS murmurhash 截尾），噪声为主
SELECT CASE
         WHEN ub.userId IS NULL OR ub.userId <= 0            THEN '1_invalid'
         WHEN ub.userId <= (SELECT MAX(id) FROM users)       THEN '2_within_real_userid_range'
         WHEN ub.userId <= 999999999                         THEN '3_fingerprint_truncated_9digit'
         ELSE                                                     '4_other'
       END AS bucket,
       COUNT(*)          AS rows_cnt,
       MIN(ub.createdAt) AS first_created,
       MAX(ub.createdAt) AS last_created
FROM user_balances ub
LEFT JOIN users u ON u.id = ub.userId
WHERE u.id IS NULL
GROUP BY bucket
ORDER BY bucket;

-- 1.3 明细
SELECT ub.id, ub.userId,
       ub.model3Count, ub.model4Count, ub.drawMjCount,
       ub.packageId, ub.memberModel3Count, ub.memberModel4Count, ub.memberDrawMjCount,
       ub.useModel3Count, ub.useModel4Count, ub.useModel3Token, ub.useModel4Token,
       ub.expirationTime, ub.createdAt, ub.updatedAt, ub.deletedAt
FROM user_balances ub
LEFT JOIN users u ON u.id = ub.userId
WHERE u.id IS NULL
ORDER BY ub.createdAt DESC
LIMIT 500;

-- 1.4 高危子集：孤儿账户上竟然带套餐/会员额度
--     正常路径只有充值(crami/account_log)才会写这些字段。命中即意味着
--     充值或赠送流程被打到了不存在的用户上 —— 可能有资损或串号。
SELECT ub.*
FROM user_balances ub
LEFT JOIN users u ON u.id = ub.userId
WHERE u.id IS NULL
  AND (COALESCE(ub.packageId,0) > 0
       OR COALESCE(ub.memberModel3Count,0) > 0
       OR COALESCE(ub.memberModel4Count,0) > 0
       OR COALESCE(ub.memberDrawMjCount,0) > 0
       OR ub.expirationTime IS NOT NULL)
ORDER BY ub.createdAt DESC
LIMIT 500;

-- 1.5 重复 userId（正常应唯一，重复说明并发下 createBaseUserBalance 竞争写入）
SELECT userId, COUNT(*) AS cnt
FROM user_balances
GROUP BY userId
HAVING cnt > 1
ORDER BY cnt DESC
LIMIT 200;


-- §2 的旧游客指纹表已退役；分析历史备份时请使用清理前的 Git 版本。

-- =====================================================================
-- §3 chatlog / chat_group / midjourney 归属异常
--     inheritVisitorData 执行的是
--       UPDATE ... SET userId = <当前登录用户> WHERE userId = <请求头 fingerprint>
--     原 userId 被就地覆盖，无法从这三张表恢复。以下均为间接判据。
--
--     重要前提：inheritVisitorData 本身是产品功能（注册后继承自己游客期
--     的数据），所以"createdAt 早于注册时间"会同时命中合法继承和恶意窃取，
--     必须结合 §3.3 的 IP 旁证和 §3.4 的批次特征来区分。
-- =====================================================================

-- 3.1 三张表汇总
SELECT 'chatlog' AS tbl, COUNT(*) AS rows_before_register, COUNT(DISTINCT c.userId) AS affected_users
FROM chatlog c JOIN users u ON u.id = c.userId
WHERE c.createdAt < u.createdAt
UNION ALL
SELECT 'chat_group', COUNT(*), COUNT(DISTINCT g.userId)
FROM chat_group g JOIN users u ON u.id = g.userId
WHERE g.createdAt < u.createdAt
UNION ALL
SELECT 'midjourney', COUNT(*), COUNT(DISTINCT m.userId)
FROM midjourney m JOIN users u ON u.id = m.userId
WHERE m.createdAt < u.createdAt;

-- 3.2 按用户聚合（chatlog）：迁移量、最早提前多久、跨了多少天/多少 IP
--     合法继承通常是注册前几小时内、单一 IP、少量记录；
--     跨多天 + 多 IP + 大量记录 = 高度怀疑窃取。
SELECT c.userId,
       u.username, u.email, u.createdAt AS user_created,
       COUNT(*)                                          AS rows_before_register,
       MIN(c.createdAt)                                  AS earliest_row,
       TIMESTAMPDIFF(DAY, MIN(c.createdAt), u.createdAt) AS max_days_before_register,
       COUNT(DISTINCT c.curIp)                           AS distinct_ips,
       COUNT(DISTINCT DATE(c.createdAt))                 AS distinct_days
FROM chatlog c
JOIN users u ON u.id = c.userId
WHERE c.createdAt < u.createdAt
GROUP BY c.userId, u.username, u.email, u.createdAt
ORDER BY rows_before_register DESC
LIMIT 200;

-- 3.2b chat_group 版本（无 IP 字段，但该表业务更新极少，噪声最低）
SELECT g.userId, u.username, u.createdAt AS user_created,
       COUNT(*) AS rows_before_register,
       MIN(g.createdAt) AS earliest_row,
       TIMESTAMPDIFF(DAY, MIN(g.createdAt), u.createdAt) AS max_days_before_register
FROM chat_group g
JOIN users u ON u.id = g.userId
WHERE g.createdAt < u.createdAt
GROUP BY g.userId, u.username, u.createdAt
ORDER BY rows_before_register DESC
LIMIT 200;

-- 3.2c midjourney 版本
SELECT m.userId, u.username, u.createdAt AS user_created,
       COUNT(*) AS rows_before_register,
       MIN(m.createdAt) AS earliest_row,
       TIMESTAMPDIFF(DAY, MIN(m.createdAt), u.createdAt) AS max_days_before_register
FROM midjourney m
JOIN users u ON u.id = m.userId
WHERE m.createdAt < u.createdAt
GROUP BY m.userId, u.username, u.createdAt
ORDER BY rows_before_register DESC
LIMIT 200;

-- 3.3 IP 旁证（仅 chatlog 有 curIp）
--     被"继承"来的记录，其 IP 在该用户注册后的自有记录里从未出现过，
--     且不等于注册 IP / 末次登录 IP —— 说明这些对话不是本人产生的。
--     性能提醒：依赖 chatlog(userId, createdAt) 索引，无索引时很慢。
SELECT c.userId,
       u.username, u.email,
       COUNT(*)                AS foreign_ip_rows,
       COUNT(DISTINCT c.curIp) AS distinct_foreign_ips,
       MIN(c.createdAt)        AS earliest_row,
       MAX(c.createdAt)        AS latest_row
FROM chatlog c
JOIN users u ON u.id = c.userId
WHERE c.createdAt < u.createdAt
  AND c.curIp IS NOT NULL AND c.curIp <> ''
  AND c.curIp <> COALESCE(u.registerIp, '')
  AND c.curIp <> COALESCE(u.lastLoginIp, '')
  AND NOT EXISTS (
        SELECT 1 FROM chatlog c2
        WHERE c2.userId    = c.userId
          AND c2.createdAt >= u.createdAt
          AND c2.curIp     = c.curIp
      )
GROUP BY c.userId, u.username, u.email
ORDER BY foreign_ip_rows DESC
LIMIT 200;

-- 3.4 批次指纹 —— 定位每一次 inheritVisitorData 调用
--     TypeORM 的 .update() 会刷新 @UpdateDateColumn，所以一次调用会把
--     一批行的 updatedAt 写成同一秒，而 createdAt 保持原值。
--     "同一 userId + 同一 updatedAt + 多行 + createdAt 跨度很大" 就是一次批量划归。
--     chat_group 表业务更新最少，信噪比最高，优先看它。
SELECT g.userId,
       u.username,
       g.updatedAt        AS batch_ts,
       COUNT(*)           AS rows_in_batch,
       MIN(g.createdAt)   AS earliest_created,
       MAX(g.createdAt)   AS latest_created,
       u.createdAt        AS user_created,
       TIMESTAMPDIFF(DAY, MIN(g.createdAt), MAX(g.createdAt)) AS created_span_days
FROM chat_group g
JOIN users u ON u.id = g.userId
WHERE g.updatedAt > DATE_ADD(g.createdAt, INTERVAL 1 SECOND)
GROUP BY g.userId, u.username, g.updatedAt, u.createdAt
HAVING rows_in_batch > 1
ORDER BY rows_in_batch DESC
LIMIT 200;

-- 3.4b chatlog 批次版（该表流式写回也会改 updatedAt，需按 rows_in_batch 阈值筛）
SELECT c.userId, c.updatedAt AS batch_ts, COUNT(*) AS rows_in_batch,
       MIN(c.createdAt) AS earliest_created, MAX(c.createdAt) AS latest_created,
       COUNT(DISTINCT c.curIp) AS distinct_ips
FROM chatlog c
WHERE c.updatedAt > DATE_ADD(c.createdAt, INTERVAL 1 SECOND)
GROUP BY c.userId, c.updatedAt
HAVING rows_in_batch >= 5
ORDER BY rows_in_batch DESC
LIMIT 200;

-- 3.4c midjourney 批次版
SELECT m.userId, m.updatedAt AS batch_ts, COUNT(*) AS rows_in_batch,
       MIN(m.createdAt) AS earliest_created, MAX(m.createdAt) AS latest_created
FROM midjourney m
WHERE m.updatedAt > DATE_ADD(m.createdAt, INTERVAL 1 SECOND)
GROUP BY m.userId, m.updatedAt
HAVING rows_in_batch >= 3
ORDER BY rows_in_batch DESC
LIMIT 200;


-- =====================================================================
-- §4 孤儿记录总量（userId 不存在于 users）
-- =====================================================================

-- 4.1 全表汇总（含 balance_log / account_log —— 它们的 userId 同样由
--     漏洞期的伪造 token 驱动写入，属于同一污染面）
SELECT 'chatlog' AS tbl, COUNT(*) AS orphan_rows, COUNT(DISTINCT t.userId) AS orphan_userids,
       MIN(t.createdAt) AS first_seen, MAX(t.createdAt) AS last_seen
FROM chatlog t LEFT JOIN users u ON u.id = t.userId WHERE u.id IS NULL
UNION ALL
SELECT 'chat_group', COUNT(*), COUNT(DISTINCT t.userId), MIN(t.createdAt), MAX(t.createdAt)
FROM chat_group t LEFT JOIN users u ON u.id = t.userId WHERE u.id IS NULL
UNION ALL
SELECT 'midjourney', COUNT(*), COUNT(DISTINCT t.userId), MIN(t.createdAt), MAX(t.createdAt)
FROM midjourney t LEFT JOIN users u ON u.id = t.userId WHERE u.id IS NULL
UNION ALL
SELECT 'user_balances', COUNT(*), COUNT(DISTINCT t.userId), MIN(t.createdAt), MAX(t.createdAt)
FROM user_balances t LEFT JOIN users u ON u.id = t.userId WHERE u.id IS NULL
UNION ALL
SELECT 'balance_log', COUNT(*), COUNT(DISTINCT t.userId), MIN(t.createdAt), MAX(t.createdAt)
FROM balance_log t LEFT JOIN users u ON u.id = t.userId WHERE u.id IS NULL
UNION ALL
SELECT 'account_log', COUNT(*), COUNT(DISTINCT t.userId), MIN(t.createdAt), MAX(t.createdAt)
FROM account_log t LEFT JOIN users u ON u.id = t.userId WHERE u.id IS NULL;

-- 4.2 孤儿 userId TOP 榜（跨表交叉，找最活跃的伪造身份）
SELECT x.userId,
       SUM(x.src = 'chatlog')       AS chatlog_rows,
       SUM(x.src = 'chat_group')    AS chat_group_rows,
       SUM(x.src = 'midjourney')    AS midjourney_rows,
       SUM(x.src = 'balance_log')   AS balance_log_rows,
       COUNT(*)                     AS total_rows,
       MIN(x.createdAt)             AS first_seen,
       MAX(x.createdAt)             AS last_seen
FROM (
      SELECT 'chatlog'     AS src, userId, createdAt FROM chatlog
      UNION ALL SELECT 'chat_group',  userId, createdAt FROM chat_group
      UNION ALL SELECT 'midjourney',  userId, createdAt FROM midjourney
      UNION ALL SELECT 'balance_log', userId, createdAt FROM balance_log
     ) x
LEFT JOIN users u ON u.id = x.userId
WHERE u.id IS NULL
GROUP BY x.userId
ORDER BY total_rows DESC
LIMIT 100;

-- 4.3 孤儿记录的时间分布（按天）—— 用来界定漏洞被实际利用的时间窗口
SELECT DATE(x.createdAt) AS d, COUNT(*) AS orphan_rows, COUNT(DISTINCT x.userId) AS orphan_userids
FROM (
      SELECT userId, createdAt FROM chatlog
      UNION ALL SELECT userId, createdAt FROM chat_group
      UNION ALL SELECT userId, createdAt FROM midjourney
      UNION ALL SELECT userId, createdAt FROM user_balances
     ) x
LEFT JOIN users u ON u.id = x.userId
WHERE u.id IS NULL
GROUP BY DATE(x.createdAt)
ORDER BY d DESC
LIMIT 400;
