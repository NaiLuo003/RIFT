---
name: rift-license
description: 授权校验专项：卡密/激活/trial/在线校验的定位、补丁表、keygen 骨架与回滚。手上有授权校验样本（卡密/激活/试用/在线校验）要定位或绕过时。不用：无样本的纯算法讨论、服务端账号权限。
metadata:
  author: wzzbl
  parent: rift-rev
  tags: [rift, leaf, rift-rev]
  keys: ["卡密", "激活码", "注册码", "去授权", "免激活", "trial"]
---

# rift-license · 授权校验专项

卡密/激活/trial/在线校验的定位、补丁表、keygen 骨架与回滚。

**父技能**：`rift-rev`　｜　**关键词**：卡密、激活码、注册码、去授权、免激活、trial

## 作业四步

1. **定位** —— 先判形态：脚本 / PE / APK / 在线校验；找校验函数与网络门闸。
2. **最小动作** —— 静态 xref → 动态断点 → patch-point 图；keygen 骨架先出，算法后填。
3. **判定** —— 交 patch 表（地址|原|改|效果）+ keygen 骨架 + 测试向量 + ROLLBACK。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 现象 | 走哪条 | 期望观察 |
| --- | --- | --- |
| 明文 `trial`/`expired`/`license` 字符串 | 静态交叉引用 | 定位到判定函数与分支 |
| 校验前后有网络请求 | 抓包看响应字段 | 服务端签发的授权结构 |
| 校验结果决定界面/功能开关 | 动态断点 | 分支前的布尔寄存器/返回值 |
| 有签名或哈希自校验 | 先修校验再改分支 | 改后不崩、功能解锁 |
| 时间是试用限制 | 时间比较点 | 与当前时间/首次运行时间比较 |
| 有硬件指纹 | 采集点 | CPU/磁盘/MAC/卷序列号组合 |

## 最小可执行串

```bash
# 1. 取原件与哈希，在副本上改
cp SAMPLE SAMPLE.orig && sha256sum SAMPLE > SAMPLE.sha256

# 2. 静态定位
file SAMPLE
strings -n 6 SAMPLE | grep -iE 'trial|license|activate|expire|serial|卡密|激活'
readelf -h -s SAMPLE | head -60          # ELF
# PE：rabin2 -zz SAMPLE | grep -i license

# 3. 交叉引用（r2）
r2 -A SAMPLE
> iz~license
> axt @ <string_addr>
> pdf @ <func>
```

## 判据

- `hit`：改后原限制消失，且核心功能仍可用、程序不崩
- 每处改动配一条"改前/改后"观察：界面、接口返回、日志、退出码
- 自校验（CRC/签名）未处理时出现的崩溃不算失败，算下一步
- 服务端校验：本地改动只能证明前端限制，不能证明授权体系失效

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 找不到明文字符串 | 查壳、查编码（UTF-16/异或/压缩），先脱壳 |
| 改字节后崩溃 | 长度敏感/校验和，改跳转而非改字符串 |
| 网络校验失败即退出 | 本地 mock 服务端响应，再看本地分支 |
| 保护壳反调试 | 转 `rift-unpack`，先拿 OEP |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `SAMPLE` | 样本路径 |
| `CHECK_FN` | 校验函数地址或符号 |
| `OFFSET` | 文件或内存偏移 |
| `PATCH_BYTE` | 替换字节 |
| `SERIAL` | 序列号/激活码 |

## 引用

正文只留决策与判据；细节按需 Read，不进常驻上下文。

- `references/locate.md`
- `references/patch-table.md`

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
