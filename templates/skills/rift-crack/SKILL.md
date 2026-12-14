---
name: rift-crack
description: 破解与授权绕过：去掉试用/激活限制、绕过校验分支、还原授权判定逻辑。「破解」「去掉限制」「绕过校验」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-rev
  tags: [rift, leaf, rift-rev]
  keys: ["破解", "去掉限制", "绕过校验", "试用", "激活", "crack", "unlock"]
---

# rift-crack · 破解与授权绕过

去掉试用/激活限制、绕过校验分支、还原授权判定逻辑。

**父技能**：`rift-rev`　｜　**关键词**：破解、去掉限制、绕过校验、试用、激活、crack、unlock

## 作业四步

1. **定位** —— 先定位授权判定：字符串（"trial"/"license"/"expired"）→ 交叉引用 → 判定函数。
2. **最小动作** —— 两条路各写一遍：改判断（patch）与喂正确输入（keygen/oracle）。能改字节就别爆破。
3. **判定** —— 交 OFFSET/PATCH_BYTE 表 + 改后自校验处理；或交 oracle 脚本与生成样例。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 形态 | 先看什么 | 下一步 |
| --- | --- | --- |
| 明文 trial/expired/license | 字符串交叉引用 | 定位判定函数 |
| 界面功能锁定 | 结果决定 UI 分支 | 断在分支前 |
| 网络校验 | 请求/响应字段 | 抓包或 mock 服务端 |
| 硬件指纹 | 采集函数 | 定位比较点 |
| 自校验/签名 | 改动后崩溃 | 先处理校验再改分支 |

## 最小可执行串

```bash
cp SAMPLE SAMPLE.orig && sha256sum SAMPLE > SAMPLE.sha256
strings -n 6 SAMPLE | grep -iE 'trial|license|expire|activate|serial|未授权'
r2 -A SAMPLE
> iz~license
> axt @ <addr>
> pdf @ <func>
```

动态：在 `check_license` 返回处下断，观察 `test eax,eax` 与后续跳转；改跳转或返回值。

## 判据

- `hit`：原限制消失且核心功能正常、程序不崩
- 每处改动配改前/改后观察（界面、接口、日志、退出码）
- 服务端校验只能证明本地限制，不证明授权体系失效
- 自校验未处理导致的崩溃算下一步，不算失败

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 无明文字符串 | 查壳/编码（UTF-16、异或、压缩），先脱壳 |
| 改字节崩 | 长度敏感/校验和，改跳转不改字符串 |
| 网络校验失败即退 | mock 响应，再看本地分支 |
| 壳/反调试 | 转 `rift-unpack` 拿 OEP |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `APP` | 目标程序路径 |
| `CHECK_FN` | 校验函数地址或符号 |
| `OFFSET` | 文件或内存偏移 |
| `PATCH_BYTE` | 替换字节 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
