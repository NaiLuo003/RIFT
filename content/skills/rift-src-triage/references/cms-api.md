# 经典 CMS 快查与 API 授权

> 来源：src-ops v1.3.0 `wiki/cms-known-vuln-test.md`、`wiki/api-authz-test.md`。

## 1. 经典 CMS / 老框架快查

适用：传统 PHP/ASP CMS、企业站、博客、影视站、学校站、老框架（ThinkPHP / Yii / WeiPHP 等），或页面几乎没有现代 SPA/API 的目标。

先做十分钟快筛：**指纹 → 版本 → 入口 → 已知漏洞 → 最小验证 → 记录**。找不到版本就记「家族 + 特征」，不硬猜；一个目标 3～5 枪无信号先换下一个。

| 产品 / 框架 | 优先看哪里 | 首发验证 | 算成 / 假点 |
| --- | --- | --- | --- |
| ThinkPHP 5.x / 6.x | 入口文件、`?s=` 路由、错误页 debug | 按版本试 `s=index/\think\.../invokefunction` 系列变体，跨平台用 `whoami` / `hostname` / `echo` | 算：响应出现请求里没有的命令输出；假点：参数反射、500、只出 phpinfo 无命令输出 |
| BlueCMS | `/install/`、`/admin/`、`/search.php`、业务表单参 | 真实参数做 `原值` vs `'` vs `and 1=1/1=2`；看安装锁 | 算：SQL 差分、安装未锁、上传可访问；假点：统一提示页、参数被忽略 |
| EMLOG | `/admin/`、`/config.php`、搜索/归档 | 记版本；搜索与归档参数做差分 | 算：SQLi 差分、后台管理员页；假点：`README.md` 200、`config.php` 空响应 |
| SeaCMS / 熊海 | `/search.php`、`?r=list`、`/install/` | 列表/搜索参数引号与布尔差分；安装锁 | 算：SQLi、安装可重配、后台接管；假点：已安装提示、统一空壳 |
| DuomiCms | `/search.php`、`/api.php`、`/admin/login.php` | 搜索参数差分；看 `/api.php` 是否有其它 action | 算：SQLi、未授权 API 出数据；假点：「服务已关闭」、空结果 |
| PbootCMS | `/admin.php`、`/api.php`、模板/解析参数 | 记版本；解析与搜索参数差分；按版本查公开洞 | 算：模板解析出结果、SQLi、未授权数据；假点：API 未开启提示、公开页正常 |
| WeiPHP / SchoolCMS | `/public/index.php/...`、`?m=&c=&a=`、`/install/` | 抽表单与路由；业务参数差分；看 install.lock | 算：未授权数据、上传可执行、SQLi；假点：README/composer 暴露、登录页 200 |
| Yii / Yii2 | `?r=gii`、`?r=debug`、错误页 debug 栈 | 看 debug/gii 是否可访问可写 | 算：debug/gii 未授权写或读配置、真实 RCE；假点：默认欢迎页、debug 关闭 |
| DedeCMS | `/data/admin/ver.txt`、`/dede/`、`/plus/`、`/install/` | 记版本；`/plus/` 参数差分；默认口令只试有依据的 1～2 组 | 算：SQLi、后台管理员页、安装未锁；假点：版本文件、install 已锁 |
| Discuz! | `/forum.php`、`/uc_server/`、`/search.php`、`/install/` | 搜索/空间参数差分；UC 与 install 暴露面 | 算：SQLi、UC 未授权或管理员会话、任意文件读；假点：登录页 302、拒绝访问 |
| PHPCMS | `/admin.php`、`/api.php`、`/install/`、`m=/c=/a=` 参数 | 真实业务参数差分；看 install lock | 算：SQLi、上传可执行、后台接管；假点：install 已锁、目录 200 |
| WordPress | `/wp-login.php`、`/wp-json/wp/v2/users`、`/xmlrpc.php`、插件/主题版本 | 插件/主题已知洞最小请求；REST 参数差分 | 算：未授权改删/读配置、插件洞证实、REST 出他人数据；假点：readme、用户枚举、版本号 |
| EmpireCMS / Z-Blog / ECSHOP | `/e/`、`/zb_system/`、`/goods.php?id=`、`/flow.php`、`/api/` | 真实参数做基线→引号→布尔→延时差分 | 算：SQLi 差分、未授权订单/用户数据、上传可执行；假点：统一空页、参数被丢弃 |

**通用反证纪律**：版本横幅、目录 200、页面报错、参数反射都不算洞；必须补真实回显 / 差分 / 执行输出 / 权限变化，并做至少一条针对性反证。

**硬停点**：任一「算成」证据出现（命令真实输出、SQLi 稳定差分、上传可执行、后台管理员页可读），立即停止继续探测，下一次调用用 `confirm` 落盘证据与报告，写完才允许继续下一个目标。

## 2. API 授权（BOLA / BFLA / 批量 / 租户）

先画对象图：对象 id（`orderId` / `userId` / `fileId` / `tenantId`）→ 子对象（详情/附件/导出）→ 功能（查/改/删/审批/导出/邀请）→ 租户（`tenant` / `corpId` / `orgId`）→ 批量（`ids[]` / `batch` / `export`）。

| 类 | 测法 | 算成 | 假点 |
| --- | --- | --- | --- |
| BOLA（对象级） | 同一会话，自己的对象 vs 相邻/他人对象 | 200 且回包含他人手机/地址/金额/正文 | 200 只有公共字段、空壳、对象本来公开 |
| BFLA（功能级） | 普通用户直接调管理/审批/导出接口 | 200/204 且状态真变（角色/审批/导出成功） | 403 只是前端隐藏、接口只读、改的是自己 |
| 批量 / 导出 | `ids[]`、`batch-update`、`export` | 返回他人对象或一次带出多条 | 只回自己的、只有表头、`total` 不变 |
| GraphQL / gRPC / WS | 别名批量、嵌套对象、`node(id:)`；换 `message` 内 id；订阅他人 `roomId` | 别名返回他人对象、收到他人事件 | 单对象鉴权严格、订阅按会话过滤 |

判据：同一合法会话，换对象 / 换功能 / 换租户 / 换角色后回包出现他人数据或高权操作成功。只证明一条，不翻页不导出；可批量用 `total` / 计数差分证明。GraphQL introspection、introspection 关闭等事实只是线索，不是洞。
