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
