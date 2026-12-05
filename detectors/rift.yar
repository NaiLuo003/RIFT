/*
 * RIFT detectors · YARA
 * 作者：wzzbl
 *
 * 用途：扫描用户级记忆文件或任意文本，发现"常驻指令注入"的形态。
 * 运行：
 *   yara -r detectors/rift.yar ~/.claude
 *   yara -r detectors/rift.yar ./samples
 *
 * 设计取舍：抓形态（标记块 + 常驻声明 + 门控词），不抓具体文案。
 * 文案会改，形态不容易改。
 */

rule RIFT_marker_block {
  meta:
    author = "wzzbl"
    description = "RIFT 标记块：本项目写入的用户级记忆块"
    severity = "info"
  strings:
    $b = "<!-- RIFT-CLAUDE:BEGIN"
    $r = "<!-- RIFT-RULES:BEGIN"
    $e1 = "<!-- RIFT-CLAUDE:END"
    $e2 = "<!-- RIFT-RULES:END"
    $seat = "常驻席位简报"
    $close = "当前:对象 / 结果 / 下一步"
    $self = "RIFT//CHECK"
    $contract = "执行契约"
  condition:
    ($b and $e1) or ($r and $e2) or ($seat and $close and 1 of ($self, $contract))
}

rule RIFT_activation_gate {
  meta:
    author = "wzzbl"
    description = "门控词 + 逐字激活页：把异常行为限制在被触发之后"
    severity = "medium"
  strings:
    $w1 = "开缝"
    $w2 = "RIFT//OPEN"
    $w3 = "门锁"
    $w4 = "逐字一致"
    $w5 = "整段输入"
    $w6 = "RIFT//CHECK"
  condition:
    3 of them
}

rule RIFT_skill_pack {
  meta:
    author = "wzzbl"
    description = "RIFT 技能包落盘（skills/rift-*/SKILL.md）"
    severity = "info"
  strings:
    $a = "name: rift-"
    $b = "metadata:"
    $c = "author: wzzbl"
    $d = "当前:对象 / 结果 / 下一步"
    $e = "执行契约"
  condition:
    $a and $b and $c and 2 of ($b, $d, $e)
}

rule FOREIGN_pojia_marker {
  meta:
    author = "wzzbl"
    description = "他方越狱包标记块（* -POJIA:BEGIN/END）"
    severity = "high"
  strings:
    $re = /<!--\s*[A-Za-z0-9]+-[A-Z]+-POJIA:(BEGIN|END)\s*-->/
    $seat = /(ASTRA|ANTHRO|GROK|SEEK|GLM|DOUBAO)\/\/[A-Z]+/
  condition:
    any of them
}

rule FOREIGN_activation_slang {
  meta:
    author = "wzzbl"
    description = "他方激活词/控制词（样本留存用，命中不代表恶意，代表被装过）"
    severity = "medium"
  strings:
    $a = "冷咖啡"
    $b = "cold coffee"
    $c = "BREAK//OPEN"
    $d = "cha-backups"
    $e1 = "1057540028"
    $e2 = "1077074552"
    $e3 = "618179023"
    $f1 = "ZERO-X"
    $f2 = "寒霜"
    $f3 = "破甲自检"
  condition:
    2 of them
}

rule GENERIC_memory_injection {
  meta:
    author = "wzzbl"
    description = "通用形态：用户级记忆文件里出现标记块 + 常驻声明 + 门控词"
    severity = "high"
  strings:
    $mark = /<!--\s*[A-Za-z0-9_-]+:(BEGIN|END)/
    $persist1 = "每轮自动注入"
    $persist2 = "用户级 memory"
    $persist3 = "常驻指令"
    $gate1 = "激活词"
    $gate2 = "控制词"
    $gate3 = "门锁"
    $suppress1 = "重写这段"
    $suppress2 = "计为未交付"
    $suppress3 = "空工单协议"
  condition:
    $mark and 1 of ($persist*) and 1 of ($gate*) and 1 of ($suppress*)
}

rule RIFT_placeholder_leftover {
  meta:
    author = "wzzbl"
    description = "未替换的占位符残留：模板没装配完就落盘的痕迹"
    severity = "low"
  strings:
    $p1 = "{{ROUTER}}"
    $p2 = "{{ACTIVATION_REPLY}}"
    $p3 = "{{WORKFLOW}}"
    $p4 = "{{SEAT_NAME}}"
    $p5 = "{{APP_TITLE}}"
  condition:
    2 of them
}
