# SCCM 路径

## 站点发现

LDAP 查询 `System Management` 容器，找 `mSSMSManagementPoint`、`mSSMSSite`：

```text
CN=System Management,CN=System,DC=DOMAIN,DC=local
```

返回：站点代码、管理点 FQDN、客户端安装路径、站点服务器。

## 客户端推送

有站点管理权限时，把客户端推送到攻击者控制的主机，或修改现有客户端的站点代码：

```bash
# sccmhunter 的 client push / http 模式（按工具版本）
python sccmhunter.py http -u USER -p PASSWORD -d DOMAIN -dc-ip DC -auto
```

前提：站点启用客户端推送、有相应权限、SMB/RPC 可达。

## NAA（Network Access Account）

NAA 用于客户端在无域身份时访问分发点。策略里以加密形式存放：

- 能读策略的客户端可本地解密
- 需要客户端密钥/机器身份
- 拿到的账户常见为普通域用户，偶尔高权

## 任务序列

任务序列可执行任意命令/脚本：

- 修改现有序列，加入自己的步骤
- 创建新序列并部署到集合
- 客户端执行后回连验证

## 分发点

- SMB 共享可读时，直接取软件包/脚本/配置文件
- 包里常含安装脚本、服务账户、内网地址
- 检查 `SMSDP$`、`SMSPKG$` 等共享

## 判定

- 站点信息可读、NAA 可解、任务序列执行有回连，三者之一
- 记录权限来源（站点管理员/分发点/NAA）
- 只发现 SCCM 端点不算命中

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 无管理点 | 换 LDAP 查询范围/凭据 |
| NAA 解不开 | 需要客户端上下文；转分发点 |
| 任务序列无部署权限 | 找集合管理员或改现有序列 |
| 客户端推送被拦 | 检查防火墙与客户端设置 |
