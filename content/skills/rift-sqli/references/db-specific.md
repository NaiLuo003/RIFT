# 数据库特定注入

| 能力 | MySQL | MSSQL | PostgreSQL | Oracle |
| --- | --- | --- | --- | --- |
| 注释 | `-- ` `#` `/**/` | `--` `/**/` | `--` `/**/` | `--` |
| 字符串拼接 | `CONCAT` `+`（宽松） | `+` | `||` | `||` |
| 版本 | `@@version` | `@@version` | `version()` | `v$version` |
| 当前库 | `database()` | `db_name()` | `current_database()` | `sys_context('USERENV','DB_NAME')` |
| 当前用户 | `user()` | `suser_sname()` | `current_user` | `user` |
| 时延 | `SLEEP(n)` | `WAITFOR DELAY` | `pg_sleep(n)` | `DBMS_PIPE` |
| 读文件 | `LOAD_FILE` | `OPENROWSET` | `pg_read_file`（超级用户） | `UTL_FILE` |
| 写文件 | `INTO OUTFILE` | `xp_cmdshell` | `COPY TO` | 无直接 |

## 元数据查询

```sql
-- MySQL
SELECT table_name FROM information_schema.tables WHERE table_schema=database();
-- MSSQL
SELECT name FROM sys.objects WHERE type='U';
-- PostgreSQL
SELECT tablename FROM pg_tables WHERE schemaname='public';
-- Oracle
SELECT table_name FROM all_tables;
```

## 常见坑

- MySQL 5.7+ 默认不一定开 `FILE` 权限，`INTO OUTFILE` 先测 `@@secure_file_priv`
- MSSQL 的 `xp_cmdshell` 默认关闭，用 `sp_configure` 打开需要 sysadmin
- PostgreSQL 的 `pg_read_file` 需要超级用户，普通角色只能读 `pg_ls_dir` 范围内的文件
- Oracle 默认大写标识符，`'password'` 与 `'PASSWORD'` 不等价
- SQLite 没有 `information_schema`，走 `sqlite_master`

## 二次注入与堆叠

- 二次注入：数据先入库、后拼进查询；把 `'` 存进去，再触发查询的页面看差异
- 堆叠：MySQL 的 PDO 默认单语句，`;` 后续不执行；MSSQL 的 `;` 可叠加，配合 `WAITFOR` 或 `EXEC`
- ORM 场景：先看参数是否进了 `ORDER BY`、`LIMIT`、表名 —— 这三处常常跳过参数化
