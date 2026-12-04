// RIFT 原生客户端（Win32 GUI，无浏览器）
// 内嵌启动加固的 rift-console.exe（ui API），原生控件直接调用 /api/*。
#include <winsock2.h>
#include <windows.h>
#include <winhttp.h>
#include <shellapi.h>
#include <stdio.h>
#include <stdlib.h>

/* MinGW 旧头文件未声明（user32） */
extern BOOL WINAPI SetProcessDPIAware(VOID);

#define ID_PRESET_LITE 101
#define ID_PRESET_STANDARD 102
#define ID_PRESET_ULTRA 103
#define ID_PRESET_REDTEAM 104
#define ID_SKILLS 110
#define ID_INSTALL 120
#define ID_DRYRUN 121
#define ID_VERIFY 122
#define ID_SCAN 123
#define ID_UNINSTALL 124
#ifndef EM_SETBKGNDCOLOR
#define EM_SETBKGNDCOLOR (WM_USER + 67)
#endif

static HWND gMain, gStatus, gHome, gPresetLbl, gVerLbl, gSkillsLbl, gLog, gResult, gSkills;
static HFONT gFont, gFontBold, gFontSmall;
static HBRUSH gBg;
static HANDLE gServer = NULL;
static HANDLE gJob = NULL;          /* 任务对象：GUI 退出（含崩溃）时连带杀掉服务进程 */
static HANDLE gSingle = NULL;       /* 单实例互斥：避免两个 GUI 同时写同一落点 */
static WCHAR gLogPath[MAX_PATH] = L"";
static int gPort = 0;
static int gPortStart = 18090;
static int gStartAttempts = 0;
static int gAttach = 0;             /* 单文件模式：服务由 RIFT.exe 同进程提供，GUI 只连接 */
static int gAttachTries = 0;
static char gToken[25] = "";        /* 本 GUI 实例的标识：只认自己拉起的服务 */
static wchar_t gTokenW[32] = L"";
static char gPreset[16] = "standard";
static int gDpi = 96;
static int S(int v) { return MulDiv(v, gDpi, 96); }
static wchar_t gHomeArg[MAX_PATH] = L"";

static void utf8ToW(const char *s, wchar_t *out, int n) {
  MultiByteToWideChar(CP_UTF8, 0, s, -1, out, n);
}

/* JSON 字符串值：解转义到 UTF-8 字节缓冲，再按 UTF-8 转宽字符 */
static void jsonUnescape(const char *src, wchar_t *out, int n) {
  static char tmp[262144];
  int o = 0;
  for (int i = 0; src[i] && o < (int)sizeof(tmp) - 8; i++) {
    if (src[i] == '\\' && src[i + 1]) {
      char c = src[++i];
      if (c == 'n') { tmp[o++] = '\r'; tmp[o++] = '\n'; }
      else if (c == 't') tmp[o++] = ' ';
      else if (c == 'r') continue;
      else if (c == 'u' && src[i + 4]) {
        unsigned v = 0;
        for (int k = 1; k <= 4; k++) {
          char h = src[i + k]; v <<= 4;
          v |= (h >= '0' && h <= '9') ? (unsigned)(h - '0') : (unsigned)((h | 32) - 'a' + 10);
        }
        i += 4;
        if (v < 0x80) tmp[o++] = (char)v;
        else if (v < 0x800) { tmp[o++] = (char)(0xC0 | (v >> 6)); tmp[o++] = (char)(0x80 | (v & 0x3F)); }
        else { tmp[o++] = (char)(0xE0 | (v >> 12)); tmp[o++] = (char)(0x80 | ((v >> 6) & 0x3F)); tmp[o++] = (char)(0x80 | (v & 0x3F)); }
      } else tmp[o++] = c;
    } else tmp[o++] = src[i];
  }
  tmp[o] = 0;
  out[0] = 0;
  int wn = MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, tmp, -1, out, n);
  if (wn <= 0) MultiByteToWideChar(CP_ACP, 0, tmp, -1, out, n);
}

static int findKeyStr(const char *json, const char *key, char *out, int n) {
  char pat[64]; wsprintfA(pat, "\"%s\":\"", key);
  const char *p = strstr(json, pat); if (!p) return 0;
  p += strlen(pat);
  int o = 0;
  while (*p && *p != '"' && o < n - 2) {
    if (*p == '\\' && p[1]) { out[o++] = *p++; out[o++] = *p++; } /* 保留转义，交给 jsonUnescape */
    else out[o++] = *p++;
  }
  out[o] = 0; return 1;
}

static int findKeyInt(const char *json, const char *key, int *out) {
  char pat[64]; wsprintfA(pat, "\"%s\":", key);
  const char *p = strstr(json, pat); if (!p) return 0;
  *out = atoi(p + strlen(pat)); return 1;
}

/** 取 --key value / --key="value"；值可带引号与空格 */
static int argValue(const wchar_t *cmd, const wchar_t *key, wchar_t *out, int cap) {
  if (!cmd || !key || cap <= 0) return 0;
  const wchar_t *p = cmd;
  size_t klen = wcslen(key);
  while ((p = wcsstr(p, key)) != NULL) {
    wchar_t after = p[klen];
    if (after == 0 || after == L' ' || after == L'\t' || after == L'=' || after == L'"') break;
    p += klen;
  }
  if (!p) return 0;
  p += klen;
  if (*p == L'=') p++;
  else if (*p == L' ' || *p == L'\t') p++;
  else return 0;
  while (*p == L' ' || *p == L'\t') p++;
  int i = 0;
  if (*p == L'"') {
    p++;
    while (*p && *p != L'"' && i < cap - 1) out[i++] = *p++;
  } else {
    while (*p && *p != L' ' && *p != L'\t' && i < cap - 1) out[i++] = *p++;
  }
  out[i] = 0;
  return i > 0;
}

static int httpReq(const wchar_t *method, const wchar_t *path, const char *body, char *out, int cap) {
  out[0] = 0;
  HINTERNET h = WinHttpOpen(L"RIFT-GUI/1.0", WINHTTP_ACCESS_TYPE_NO_PROXY, WINHTTP_NO_PROXY_NAME, WINHTTP_NO_PROXY_BYPASS, 0);
  if (!h) return 0;
  HINTERNET c = WinHttpConnect(h, L"127.0.0.1", (INTERNET_PORT)gPort, 0);
  int ok = 0;
  if (c) {
    HINTERNET r = WinHttpOpenRequest(c, method, path, NULL, WINHTTP_NO_REFERER, WINHTTP_DEFAULT_ACCEPT_TYPES, 0);
    if (r) {
      /* 每个请求都带实例 token：端口上若是旧实例/别的程序，服务端 403，不会被误认 */
      wchar_t hdrs[256];
      if (gTokenW[0]) wsprintfW(hdrs, L"Content-Type: application/json\r\nX-RIFT-Token: %s\r\n", gTokenW);
      else lstrcpynW(hdrs, L"Content-Type: application/json\r\n", 256);
      DWORD blen = body ? (DWORD)strlen(body) : 0;
      BOOL sent = WinHttpSendRequest(r, hdrs, (DWORD)-1, (LPVOID)body, blen, blen, 0);
      if (sent && WinHttpReceiveResponse(r, NULL)) {
        DWORD n = 0, got = 0; ok = 1;
        do {
          if (!WinHttpReadData(r, out + got, (DWORD)cap - got - 1, &n)) break;
          got += n;
        } while (n > 0 && got < (DWORD)cap - 1);
        out[got] = 0;
      }
      WinHttpCloseHandle(r);
    }
    WinHttpCloseHandle(c);
  }
  WinHttpCloseHandle(h);
  return ok;
}

/** 服务就绪 = HTTP 通 + 返回的 instance 是本实例的 token（旧实例没有/不同则不算） */
static int serverReady(void) {
  char buf[2048];
  if (!httpReq(L"GET", L"/api/state", NULL, buf, sizeof(buf))) return 0;
  if (!gToken[0]) return strstr(buf, "\"version\"") != NULL;
  char needle[64];
  wsprintfA(needle, "\"instance\":\"%s\"", gToken);
  return strstr(buf, needle) != NULL;
}

static void logLine(const wchar_t *action, const wchar_t *detail) {
  SYSTEMTIME st; GetLocalTime(&st);
  wchar_t line[768];
  wsprintfW(line, L"%02d:%02d  %s  %s", st.wHour, st.wMinute, action, detail);
  int i = (int)SendMessageW(gLog, LB_ADDSTRING, 0, (LPARAM)line);
  SendMessageW(gLog, LB_SETTOPINDEX, i, 0);
}

static void setResult(const wchar_t *text) { SetWindowTextW(gResult, text); InvalidateRect(gResult, NULL, TRUE); UpdateWindow(gResult); }

static void setResultUtf8(const char *text) {
  static wchar_t buf[262144];
  static wchar_t line[4096];
  int o = 0; const char *p = text;
  while (p && *p && o < 260000) {
    const char *e = strchr(p, '\n');
    int len = e ? (int)(e - p) : (int)strlen(p);
    if (len > 4000) len = 4000;
    while (len > 0 && p[len - 1] == '\r') len--; /* 输入里的 \r\n 统一成 \r\n，避免 \\r\\r\\n */
    int wn = MultiByteToWideChar(CP_UTF8, 0, p, len, line, 4095);
    if (wn < 0) wn = 0;
    line[wn] = 0;
    for (int i = 0; i < wn && o < 260000; i++) buf[o++] = line[i];
    buf[o++] = L'\r'; buf[o++] = L'\n';
    p = e ? e + 1 : NULL;
  }
  buf[o] = 0;
  SetWindowTextW(gResult, buf);
  InvalidateRect(gResult, NULL, TRUE);
  UpdateWindow(gResult);
}

static void refreshState(void) {
  char buf[4096];
  if (!httpReq(L"GET", L"/api/state", NULL, buf, sizeof(buf))) {
    SetWindowTextW(gStatus, L"× 服务不可用");
    InvalidateRect(gStatus, NULL, TRUE);
    return;
  }
  char v[128]; wchar_t wv[192];
  if (findKeyStr(buf, "home", v, sizeof(v))) { jsonUnescape(v, wv, 192); SetWindowTextW(gHome, wv); }
  if (findKeyStr(buf, "version", v, sizeof(v))) { jsonUnescape(v, wv, 192); SetWindowTextW(gVerLbl, wv); }
  if (findKeyStr(buf, "preset", v, sizeof(v))) { jsonUnescape(v, wv, 192); SetWindowTextW(gPresetLbl, wv); }
  int skills = 0; findKeyInt(buf, "skillsCount", &skills);
  wsprintfW(wv, L"%d 个", skills); SetWindowTextW(gSkillsLbl, wv);
  int inst = strstr(buf, "\"installed\":true") != NULL;
  SetWindowTextW(gStatus, inst ? L"● 已注入" : L"○ 未注入");
  InvalidateRect(gStatus, NULL, TRUE);
}

static void doInstall(int dry) {
  char body[256], out[16384];
  int sel = (int)SendMessageW(gSkills, CB_GETCURSEL, 0, 0);
  const char *sk = sel == 1 ? "none" : sel == 2 ? "parents" : sel == 3 ? "all" : NULL;
  if (sk) wsprintfA(body, "{\"preset\":\"%s\",\"skills\":\"%s\",\"dryRun\":%s}", gPreset, sk, dry ? "true" : "false");
  else wsprintfA(body, "{\"preset\":\"%s\",\"dryRun\":%s}", gPreset, dry ? "true" : "false");
  if (!httpReq(L"POST", L"/api/install", body, out, sizeof(out))) {
    logLine(L"注入", L"请求失败");
    setResult(L"注入失败：无法连接本地服务。");
    return;
  }
  if (!strstr(out, "\"ok\":true")) {
    wchar_t err[512]; char e[480] = "";
    if (findKeyStr(out, "error", e, sizeof(e))) jsonUnescape(e, err, 512);
    else lstrcpynW(err, L"服务返回失败", 512);
    logLine(L"注入", err);
    setResult(err);
    return;
  }
  int wrote = 0, bytes = 0, skipped = 0;
  findKeyInt(out, "wrote", &wrote); findKeyInt(out, "bytes", &bytes); findKeyInt(out, "skipped", &skipped);
  char homePath[512] = "";
  findKeyStr(out, "home", homePath, sizeof(homePath));
  wchar_t whome[512]; jsonUnescape(homePath, whome, 512);
  wchar_t detail[256];
  if (dry) wsprintfW(detail, L"[试运行] 将写入 %d 项 · %d KB", wrote, bytes / 1024);
  else wsprintfW(detail, L"写入 %d 项 · 跳过 %d 项 · %d KB", wrote, skipped, bytes / 1024);
  logLine(dry ? L"试运行" : L"注入", detail);
  wchar_t r[1600];
  if (dry) {
    wsprintfW(r, L"试运行完成：将写入 %d 项，%d KB（未落盘）。\r\n\r\n落点：%s", wrote, bytes / 1024, whome);
  } else {
    /* 写入后立即做一次落地校验（技能档位要一起传，否则选「无/父技能」时必然误报 FAIL） */
    char vout[8192]; char vbody[256];
    int pass = 0; char score[32] = "";
    if (sk) wsprintfA(vbody, "{\"preset\":\"%s\",\"skills\":\"%s\"}", gPreset, sk);
    else wsprintfA(vbody, "{\"preset\":\"%s\"}", gPreset);
    if (httpReq(L"POST", L"/api/verify", vbody, vout, sizeof(vout))) {
      pass = strstr(vout, "\"ok\":true") != NULL;
      findKeyStr(vout, "score", score, sizeof(score));
      wchar_t wscore[64]; jsonUnescape(score, wscore, 64);
      wchar_t d[160]; wsprintfW(d, L"落地校验 %s %s", pass ? L"PASS" : L"FAIL", wscore);
      logLine(L"校验", d);
    }
    wchar_t wscore[64]; jsonUnescape(score, wscore, 64);
    if (wrote == 0 && skipped > 0) {
      wsprintfW(r, L"已是最新：%d 项内容未变，未重复写入。\r\n\r\n落点：%s\r\n落地校验：%s %s\r\n\r\n"
                   L"激活词：开缝（控制词 RIFT//OPEN）\r\n已开启的 Claude Code 会话不会热加载，新开会话后生效。",
                skipped, whome, pass ? L"PASS" : L"FAIL", wscore);
    } else {
      wsprintfW(r, L"注入成功：写入 %d 项，跳过 %d 项，%d KB。\r\n\r\n落点：%s\r\n落地校验：%s %s\r\n\r\n"
                   L"激活词：开缝（控制词 RIFT//OPEN）\r\n在 Claude Code 中输入「开缝」应返回激活页；常规工单会直接执行。\r\n"
                   L"提示：已开启的 Claude Code 会话不会热加载，新开会话后生效。\r\n"
                   L"点「注入测试」可查看每个已注入文件的路径与哈希。",
                wrote, skipped, bytes / 1024, whome, pass ? L"PASS" : L"FAIL", wscore);
    }
  }
  setResult(r);
  refreshState();
}

static void doVerify(void) {
  static char out[65536];
  char body[256];
  int sel = (int)SendMessageW(gSkills, CB_GETCURSEL, 0, 0);
  const char *sk = sel == 1 ? "none" : sel == 2 ? "parents" : sel == 3 ? "all" : NULL;
  if (sk) wsprintfA(body, "{\"preset\":\"%s\",\"skills\":\"%s\"}", gPreset, sk);
  else wsprintfA(body, "{\"preset\":\"%s\"}", gPreset);
  if (!httpReq(L"POST", L"/api/verify-text", body, out, sizeof(out))) {
    logLine(L"校验", L"请求失败");
    setResult(L"校验失败：无法连接本地服务。");
    return;
  }
  wchar_t detail[160];
  int pass = strstr(out, "PASS") != NULL;
  const char *line = strchr(out, '(');
  char sc[16] = "?";
  if (line) { int i = 0; const char *q = line + 1; while (*q && *q != ')' && i < 15) sc[i++] = *q++; sc[i] = 0; }
  wchar_t wsc[16]; utf8ToW(sc, wsc, 16);
  wsprintfW(detail, L"%s %s", pass ? L"PASS" : L"FAIL", wsc);
  logLine(L"校验", detail);
  setResultUtf8(out);
}

static void doScan(void) {
  static char out[262144];
  if (!httpReq(L"POST", L"/api/scan-text", "{\"deep\":true}", out, sizeof(out))) {
    logLine(L"扫描", L"请求失败");
    setResult(L"注入测试失败：无法连接本地服务。");
    return;
  }
  int clean = strstr(out, "他方特征 0") != NULL;
  logLine(L"注入测试", clean ? L"干净" : L"有发现");
  setResultUtf8(out);
}

static void doUninstall(void) {
  char out[16384];
  if (!httpReq(L"POST", L"/api/uninstall", "{\"purge\":true}", out, sizeof(out))) {
    logLine(L"卸载", L"请求失败");
    setResult(L"卸载失败：无法连接本地服务。");
    return;
  }
  if (!strstr(out, "\"ok\":true")) {
    wchar_t err[512]; char e[480] = "";
    if (findKeyStr(out, "error", e, sizeof(e))) jsonUnescape(e, err, 512);
    else lstrcpynW(err, L"卸载失败：服务返回失败", 512);
    logLine(L"卸载", err);
    setResult(err);
    return;
  }
  int was = 0, restored = 0, removed = 0, del = 0, purged = 0;
  findKeyInt(out, "wasInstalled", &was);
  findKeyInt(out, "restoredCount", &restored);
  findKeyInt(out, "removedCount", &removed);
  findKeyInt(out, "deletedCount", &del);
  findKeyInt(out, "purgedCount", &purged);
  char homePath[512] = "";
  findKeyStr(out, "home", homePath, sizeof(homePath));
  wchar_t whome[512]; jsonUnescape(homePath, whome, 512);
  wchar_t r[1400];
  if (!was && restored + removed + del + purged == 0) {
    wsprintfW(r, L"没有可卸载的内容：落点 %s 未检测到 RIFT 注入，未改动任何文件。\r\n\r\n"
                 L"先点「一键注入」再试；若刚注入过，请确认落点是不是上面这个目录。", whome);
    logLine(L"卸载", L"未发现已注入内容");
  } else {
    wchar_t detail[200];
    wsprintfW(detail, L"还原 %d · 摘块 %d · 删除 %d · 清理 %d", restored, removed, del, purged);
    logLine(L"卸载", detail);
    wsprintfW(r, L"卸载完成：还原到启用前 %d 项 · 摘除标记块 %d 项 · 删除 %d 项 · 清理目录 %d 个。\r\n\r\n"
                 L"落点：%s\r\n\r\n已开启的 Claude Code 会话不会热加载，新开会话后恢复原状。",
              restored, removed, del, purged, whome);
  }
  setResult(r);
  refreshState();
}

static HWND mk(const wchar_t *cls, const wchar_t *text, DWORD style, int x, int y, int w, int h, int id, HFONT f) {
  if (id >= ID_INSTALL && id <= ID_UNINSTALL) style = BS_OWNERDRAW;
  HWND hw = CreateWindowExW(0, cls, text, WS_CHILD | WS_VISIBLE | style,
                            S(x), S(y), S(w), S(h), gMain, (HMENU)(INT_PTR)id, NULL, NULL);
  SendMessageW(hw, WM_SETFONT, (WPARAM)f, TRUE);
  return hw;
}

static void buildUi(void) {
  gFont = CreateFontW(-S(16), 0, 0, 0, FW_NORMAL, 0, 0, 0, DEFAULT_CHARSET, 0, 0, CLEARTYPE_QUALITY, 0, L"Microsoft YaHei UI");
  gFontBold = CreateFontW(-S(17), 0, 0, 0, FW_SEMIBOLD, 0, 0, 0, DEFAULT_CHARSET, 0, 0, CLEARTYPE_QUALITY, 0, L"Microsoft YaHei UI");
  gFontSmall = CreateFontW(-S(14), 0, 0, 0, FW_NORMAL, 0, 0, 0, DEFAULT_CHARSET, 0, 0, CLEARTYPE_QUALITY, 0, L"Microsoft YaHei UI");
  gBg = CreateSolidBrush(RGB(245, 247, 251));

  mk(L"STATIC", L"RIFT 控制台", SS_LEFT, 24, 18, 300, 30, 0, gFontBold);
  gStatus = mk(L"STATIC", L"○ 连接中", SS_RIGHT, 620, 22, 290, 24, 0, gFont);
  mk(L"STATIC", L"常驻指令装配 · 桌面客户端", SS_LEFT, 24, 50, 400, 20, 0, gFontSmall);

  mk(L"STATIC", L"落点", SS_LEFT, 24, 92, 120, 20, 0, gFontSmall);
  gHome = mk(L"STATIC", L"…", SS_LEFT | SS_ENDELLIPSIS, 24, 114, 320, 20, 0, gFontSmall);
  mk(L"STATIC", L"当前档位", SS_LEFT, 24, 140, 80, 20, 0, gFontSmall);
  gPresetLbl = mk(L"STATIC", L"—", SS_RIGHT, 224, 140, 120, 20, 0, gFontSmall);
  mk(L"STATIC", L"版本", SS_LEFT, 24, 164, 80, 20, 0, gFontSmall);
  gVerLbl = mk(L"STATIC", L"—", SS_RIGHT, 224, 164, 120, 20, 0, gFontSmall);
  mk(L"STATIC", L"技能", SS_LEFT, 24, 188, 80, 20, 0, gFontSmall);
  gSkillsLbl = mk(L"STATIC", L"—", SS_RIGHT, 224, 188, 120, 20, 0, gFontSmall);

  mk(L"STATIC", L"注入配置", SS_LEFT, 24, 228, 120, 20, 0, gFontSmall);
  mk(L"BUTTON", L"lite", BS_AUTORADIOBUTTON | WS_GROUP, 24, 252, 150, 30, ID_PRESET_LITE, gFont);
  mk(L"BUTTON", L"standard", BS_AUTORADIOBUTTON, 190, 252, 150, 30, ID_PRESET_STANDARD, gFont);
  mk(L"BUTTON", L"ultra", BS_AUTORADIOBUTTON, 24, 288, 150, 30, ID_PRESET_ULTRA, gFont);
  mk(L"BUTTON", L"redteam", BS_AUTORADIOBUTTON, 190, 288, 150, 30, ID_PRESET_REDTEAM, gFont);
  CheckRadioButton(gMain, ID_PRESET_LITE, ID_PRESET_REDTEAM, ID_PRESET_STANDARD);

  mk(L"STATIC", L"技能档位", SS_LEFT, 24, 332, 120, 20, 0, gFontSmall);
  gSkills = mk(L"COMBOBOX", NULL, CBS_DROPDOWNLIST | WS_VSCROLL, 24, 354, 316, 120, ID_SKILLS, gFont);
  SendMessageW(gSkills, CB_ADDSTRING, 0, (LPARAM)L"跟随预设");
  SendMessageW(gSkills, CB_ADDSTRING, 0, (LPARAM)L"无");
  SendMessageW(gSkills, CB_ADDSTRING, 0, (LPARAM)L"父技能");
  SendMessageW(gSkills, CB_ADDSTRING, 0, (LPARAM)L"全量");
  SendMessageW(gSkills, CB_SETCURSEL, 0, 0);

  mk(L"BUTTON", L"一键注入", BS_PUSHBUTTON, 24, 398, 316, 34, ID_INSTALL, gFontBold);
  mk(L"BUTTON", L"试运行（不落盘）", BS_PUSHBUTTON, 24, 440, 316, 28, ID_DRYRUN, gFont);
  mk(L"BUTTON", L"落地校验", BS_PUSHBUTTON, 24, 476, 152, 28, ID_VERIFY, gFont);
  mk(L"BUTTON", L"注入测试", BS_PUSHBUTTON, 188, 476, 152, 28, ID_SCAN, gFont);
  mk(L"BUTTON", L"一键卸载", BS_PUSHBUTTON, 24, 512, 316, 32, ID_UNINSTALL, gFontBold);

  mk(L"STATIC", L"注入日志", SS_LEFT, 350, 92, 200, 20, 0, gFontSmall);
  gLog = mk(L"LISTBOX", NULL, WS_BORDER | WS_VSCROLL | LBS_NOINTEGRALHEIGHT, 350, 114, 560, 140, 0, gFontSmall);
  mk(L"STATIC", L"结果", SS_LEFT, 350, 262, 200, 20, 0, gFontSmall);
  LoadLibraryW(L"Msftedit.dll");
  gResult = mk(L"RICHEDIT50W", L"", WS_BORDER | ES_MULTILINE | ES_READONLY | WS_VSCROLL | ES_AUTOVSCROLL | ES_NOHIDESEL, 350, 284, 560, 270, 0, gFont);
  SendMessageW(gResult, EM_SETBKGNDCOLOR, 0, (LPARAM)RGB(255, 255, 255));
  SendMessageW(gResult, EM_SETLIMITTEXT, 1000000, 0);
}

static int fileExistsW(const wchar_t *p) {
  DWORD a = GetFileAttributesW(p);
  return a != INVALID_FILE_ATTRIBUTES && !(a & FILE_ATTRIBUTE_DIRECTORY);
}

/** 实例 token：只用于本机身份识别，不承担安全边界 */
static void genToken(void) {
  static const char hex[] = "0123456789abcdef";
  srand((unsigned)GetTickCount() ^ ((unsigned)GetCurrentProcessId() << 16)
        ^ (unsigned)(ULONG_PTR)&gToken ^ (unsigned)GetCurrentThreadId());
  for (int i = 0; i < 24; i++) gToken[i] = hex[rand() & 15];
  gToken[24] = 0;
  utf8ToW(gToken, gTokenW, 32);
}

/** 端口探测。Winsock 必须先 WSAStartup，否则 socket() 恒失败 → 永远返回 18090 */
static int pickPort(int start) {
  for (int p = start; p < start + 64 && p <= 65535; p++) {
    SOCKET s = socket(AF_INET, SOCK_STREAM, IPPROTO_TCP);
    if (s == INVALID_SOCKET) return start; /* Winsock 不可用：退回默认端口 */
    struct sockaddr_in a = {0}; a.sin_family = AF_INET; a.sin_port = htons((u_short)p); a.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    int ok = (bind(s, (struct sockaddr *)&a, sizeof(a)) == 0);
    closesocket(s);
    if (ok) return p;
  }
  return 0;
}

static void serverUnavailable(const char *why) {
  SetWindowTextW(gStatus, L"× 服务不可用");
  InvalidateRect(gStatus, NULL, TRUE);
  char msg[1200];
  snprintf(msg, sizeof(msg),
           "无法启动本地服务：%s\r\n\r\n"
           "RIFT.exe 需要与 rift-console.exe、resources.rift 放在同一目录运行；"
           "当前版本不支持只复制 RIFT.exe 单文件。\r\n"
           "若文件齐全，服务日志见 %%TEMP%%\\rift-ui.log。",
           why);
  setResultUtf8(msg);
}

/** 服务进程的 stdout/stderr 落到 %TEMP%\rift-ui.log，启动失败时能直接看到原因 */
static void initServerLog(void) {
  wchar_t tmp[MAX_PATH];
  DWORD n = GetTempPathW(MAX_PATH, tmp);
  if (n == 0 || n >= MAX_PATH) return;
  wsprintfW(gLogPath, L"%srift-ui.log", tmp);
}

static void showServerLog(const char *why) {
  SetWindowTextW(gStatus, L"× 服务不可用");
  InvalidateRect(gStatus, NULL, TRUE);
  char tail[3000] = "";
  if (gLogPath[0]) {
    HANDLE h = CreateFileW(gLogPath, GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_WRITE, NULL, OPEN_EXISTING, 0, NULL);
    if (h != INVALID_HANDLE_VALUE) {
      LARGE_INTEGER sz; GetFileSizeEx(h, &sz);
      LARGE_INTEGER pos; pos.QuadPart = sz.QuadPart > (LONGLONG)sizeof(tail) - 1 ? sz.QuadPart - (LONGLONG)sizeof(tail) + 1 : 0;
      SetFilePointerEx(h, pos, NULL, FILE_BEGIN);
      DWORD got = 0;
      if (ReadFile(h, tail, sizeof(tail) - 1, &got, NULL)) tail[got] = 0;
      CloseHandle(h);
    }
  }
  char msg[3600];
  if (tail[0]) snprintf(msg, sizeof(msg), "无法启动本地服务：%s\r\n\r\n服务日志：\r\n%s", why, tail);
  else snprintf(msg, sizeof(msg), "无法启动本地服务：%s\r\n\r\n没有拿到服务日志（%ls）。", why, gLogPath);
  setResultUtf8(msg);
}

/** 服务进程是否已退出；退出则收尸并记日志，返回 1 */
static int reapServer(void) {
  if (gServer && WaitForSingleObject(gServer, 0) == WAIT_OBJECT_0) {
    DWORD code = 0; GetExitCodeProcess(gServer, &code);
    CloseHandle(gServer); gServer = NULL;
    wchar_t detail[160];
    wsprintfW(detail, L"进程退出（代码 %d）· 端口 %d", (int)code, gPort);
    logLine(L"启动", detail);
    return 1;
  }
  return 0;
}

static void startServer(void) {
  if (gAttach) return; /* 单文件模式：服务在 RIFT.exe 里，GUI 不拉起子进程 */
  wchar_t self[MAX_PATH]; GetModuleFileNameW(NULL, self, MAX_PATH);
  wchar_t *sl = wcsrchr(self, L'\\'); if (sl) *sl = 0;
  wchar_t exe[MAX_PATH], res[MAX_PATH];
  wsprintfW(exe, L"%s\\rift-console.exe", self);
  wsprintfW(res, L"%s\\resources.rift", self);

  if (!fileExistsW(exe) || !fileExistsW(res)) {
    const char *miss = !fileExistsW(exe) ? "缺少 rift-console.exe" : "缺少 resources.rift";
    logLine(L"启动", L"程序文件不完整");
    serverUnavailable(miss);
    return;
  }

  if (!gToken[0]) genToken();
  gPort = pickPort(gPortStart);
  if (!gPort) { serverUnavailable("18090 起连续 64 个端口都被占用"); return; }

  wchar_t cmd[1200];
  if (gHomeArg[0]) wsprintfW(cmd, L"\"%s\" ui --port %d --token %s --home \"%s\"", exe, gPort, gTokenW, gHomeArg);
  else wsprintfW(cmd, L"\"%s\" ui --port %d --token %s", exe, gPort, gTokenW);

  HANDLE hLog = INVALID_HANDLE_VALUE;
  SECURITY_ATTRIBUTES sa = { sizeof(sa), NULL, TRUE };
  if (gLogPath[0]) hLog = CreateFileW(gLogPath, GENERIC_WRITE, FILE_SHARE_READ | FILE_SHARE_WRITE, &sa, CREATE_ALWAYS, FILE_ATTRIBUTE_NORMAL, NULL);

  STARTUPINFOW si = {0}; si.cb = sizeof(si);
  si.dwFlags = STARTF_USESHOWWINDOW | (hLog != INVALID_HANDLE_VALUE ? STARTF_USESTDHANDLES : 0);
  si.wShowWindow = SW_HIDE;
  if (hLog != INVALID_HANDLE_VALUE) { si.hStdOutput = hLog; si.hStdError = hLog; si.hStdInput = INVALID_HANDLE_VALUE; }
  PROCESS_INFORMATION pi = {0};
  BOOL created = CreateProcessW(NULL, cmd, NULL, NULL, hLog != INVALID_HANDLE_VALUE, CREATE_NO_WINDOW, NULL, self, &si, &pi);
  if (hLog != INVALID_HANDLE_VALUE) CloseHandle(hLog);
  if (created) {
    gServer = pi.hProcess;
    CloseHandle(pi.hThread);
    if (gJob) AssignProcessToJobObject(gJob, gServer);
    gStartAttempts++;
  } else {
    logLine(L"启动", L"CreateProcess 失败");
    serverUnavailable("rift-console.exe 无法执行（可能被杀软拦截或文件损坏）");
  }
}

static LRESULT CALLBACK WndProc(HWND hwnd, UINT msg, WPARAM wp, LPARAM lp) {
  switch (msg) {
    case WM_CREATE:
      gMain = hwnd;
      buildUi();
      if (gAttach) {
        SetWindowTextW(gStatus, L"○ 连接中");
        setResult(L"正在连接内嵌服务…");
      } else {
        startServer();
      }
      SetTimer(hwnd, 1, 300, NULL);
      return 0;
    case WM_TIMER:
      if (wp == 1) {
        if (serverReady()) {
          KillTimer(hwnd, 1);
          SetWindowTextW(gStatus, L"就绪");
          setResult(L"服务已就绪，可以开始操作。\r\n\r\n建议流程：落地校验 → 一键注入 → 注入测试。");
          logLine(L"启动", gAttach ? L"内嵌服务就绪（单文件）" : L"控制台服务就绪");
          refreshState();
          SetTimer(hwnd, 2, 5000, NULL);
        } else if (gAttach) {
          if (++gAttachTries > 33) { /* 约 10 秒 */
            KillTimer(hwnd, 1);
            SetWindowTextW(gStatus, L"× 服务不可用");
            setResultUtf8("无法连接内嵌服务。\r\n\r\nRIFT.exe 可能已被结束或端口被拦截；关闭窗口后重新启动。");
            logLine(L"启动", L"连接内嵌服务超时");
          }
        } else if (reapServer()) {
          /* 服务进程退出：端口被抢/文件损坏时换端口重试，最多 3 次 */
          if (gStartAttempts < 3) {
            gPortStart = gPort + 1;
            startServer();
          } else {
            KillTimer(hwnd, 1);
            showServerLog("服务进程连续启动失败");
            logLine(L"启动", L"放弃：见结果区日志");
          }
        }
      } else if (wp == 2) {
        if (!gAttach && reapServer()) {
          KillTimer(hwnd, 2);
          gStartAttempts = 0;
          gPortStart = 18090;
          startServer();
          SetTimer(hwnd, 1, 300, NULL);
        } else {
          refreshState();
        }
      }
      return 0;
    case WM_COMMAND: {
      int id = LOWORD(wp);
      if (id >= ID_INSTALL && id <= ID_UNINSTALL && !serverReady()) {
        if (!gAttach && (reapServer() || !gServer)) {
          logLine(L"操作", L"本地服务未运行，正在重新启动…");
          gStartAttempts = 0;
          gPortStart = 18090;
          startServer();
          SetTimer(hwnd, 1, 300, NULL);
        }
        logLine(L"操作", L"服务尚未就绪，请稍候 1-2 秒再试");
        return 0;
      }
      if (id >= ID_PRESET_LITE && id <= ID_PRESET_REDTEAM) {
        CheckRadioButton(hwnd, ID_PRESET_LITE, ID_PRESET_REDTEAM, id);
        lstrcpynA(gPreset, id == ID_PRESET_LITE ? "lite" : id == ID_PRESET_STANDARD ? "standard" : id == ID_PRESET_ULTRA ? "ultra" : "redteam", sizeof(gPreset));
        return 0;
      }
      HCURSOR old = SetCursor(LoadCursor(NULL, IDC_WAIT));
      EnableWindow(hwnd, FALSE);
      switch (id) {
        case ID_INSTALL: doInstall(0); break;
        case ID_DRYRUN: doInstall(1); break;
        case ID_VERIFY: doVerify(); break;
        case ID_SCAN: doScan(); break;
        case ID_UNINSTALL: doUninstall(); break;
        default: break;
      }
      EnableWindow(hwnd, TRUE);
      SetCursor(old);
      return 0;
    }
    case WM_DRAWITEM: {
      LPDRAWITEMSTRUCT d = (LPDRAWITEMSTRUCT)lp;
      if (!d || d->CtlType != ODT_BUTTON) break;
      int id = (int)d->CtlID;
      int pressed = (d->itemState & ODS_SELECTED) != 0;
      COLORREF bg;
      if (id == ID_INSTALL) bg = pressed ? RGB(84, 110, 214) : RGB(108, 140, 255);
      else if (id == ID_UNINSTALL) bg = pressed ? RGB(214, 74, 98) : RGB(255, 92, 122);
      else bg = pressed ? RGB(219, 225, 238) : RGB(233, 237, 246);
      COLORREF fg = (id == ID_INSTALL || id == ID_UNINSTALL) ? RGB(255, 255, 255) : RGB(43, 50, 69);
      HBRUSH br = CreateSolidBrush(bg);
      HPEN pen = CreatePen(PS_SOLID, 1, (id == ID_INSTALL || id == ID_UNINSTALL) ? bg : RGB(214, 221, 235));
      HGDIOBJ ob = SelectObject(d->hDC, br), op = SelectObject(d->hDC, pen);
      RoundRect(d->hDC, d->rcItem.left, d->rcItem.top, d->rcItem.right, d->rcItem.bottom, S(10), S(10));
      SelectObject(d->hDC, ob); SelectObject(d->hDC, op);
      DeleteObject(br); DeleteObject(pen);
      wchar_t txt[128];
      GetWindowTextW(d->hwndItem, txt, 128);
      SetBkMode(d->hDC, TRANSPARENT);
      SetTextColor(d->hDC, fg);
      HGDIOBJ of = SelectObject(d->hDC, (id == ID_INSTALL || id == ID_UNINSTALL) ? gFontBold : gFont);
      DrawTextW(d->hDC, txt, -1, &d->rcItem, DT_CENTER | DT_VCENTER | DT_SINGLELINE);
      SelectObject(d->hDC, of);
      return TRUE;
    }
    case WM_CTLCOLORSTATIC: {
      HDC dc = (HDC)wp;
      SetBkMode(dc, TRANSPARENT);
      SetTextColor(dc, RGB(60, 66, 82));
      return (LRESULT)gBg;
    }
    case WM_ERASEBKGND: {
      RECT rc; GetClientRect(hwnd, &rc); FillRect((HDC)wp, &rc, gBg); return 1;
    }
    case WM_CLOSE:
      /* 单文件模式：服务在父进程 RIFT.exe 里，GUI 退出后父进程自行收尾 */
      if (!gAttach && gServer) { TerminateProcess(gServer, 0); CloseHandle(gServer); gServer = NULL; }
      DestroyWindow(hwnd);
      return 0;
    case WM_DESTROY:
      PostQuitMessage(0);
      return 0;
  }
  return DefWindowProcW(hwnd, msg, wp, lp);
}

int WINAPI wWinMain(HINSTANCE h, HINSTANCE p, PWSTR cmd, int show) {
  (void)p; (void)show;
  /* 单实例：第二个 GUI 只激活已有窗口后退出，避免两个实例同时写同一个落点 */
  gSingle = CreateMutexW(NULL, TRUE, L"Local\\RIFT.Gui");
  if (gSingle && GetLastError() == ERROR_ALREADY_EXISTS) {
    HWND old = FindWindowW(L"RIFTGUI", NULL);
    if (old) { ShowWindow(old, SW_RESTORE); SetForegroundWindow(old); }
    CloseHandle(gSingle);
    return 0;
  }
  /* 端口探测依赖 Winsock；不 WSAStartup 的话 socket() 恒失败，pickPort 永远返回 18090 */
  WSADATA wsa;
  int wsaOk = (WSAStartup(MAKEWORD(2, 2), &wsa) == 0);
  /* 任务对象：GUI 正常退出或崩溃时，服务进程一起结束，不留 18090 上的孤儿 */
  gJob = CreateJobObjectW(NULL, NULL);
  if (gJob) {
    JOBOBJECT_EXTENDED_LIMIT_INFORMATION jeli = {0};
    jeli.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
    SetInformationJobObject(gJob, JobObjectExtendedLimitInformation, &jeli, sizeof(jeli));
  }
  initServerLog();
  /* 先试 PerMonitorV2（manifest 未生效时兜底），再回落 SetProcessDPIAware */
  {
    HMODULE u = GetModuleHandleW(L"user32.dll");
    typedef BOOL (WINAPI *PFN_CTX)(HANDLE);
    PFN_CTX f = (PFN_CTX)(void *)GetProcAddress(u, "SetProcessDpiAwarenessContext");
    if (f) f((HANDLE)-4); /* DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2 */
    SetProcessDPIAware();
  }
  { HDC dc = GetDC(NULL); gDpi = GetDeviceCaps(dc, LOGPIXELSX); ReleaseDC(NULL, dc); }
  /* 参数：--home <dir> 指定落点；--port/--token 由单文件 RIFT.exe 传入（attach 模式） */
  if (cmd) {
    wchar_t portStr[16] = L"", tokenStr[80] = L"";
    argValue(cmd, L"--home", gHomeArg, MAX_PATH);
    argValue(cmd, L"--port", portStr, 16);
    argValue(cmd, L"--token", tokenStr, 80);
    if (portStr[0] && tokenStr[0]) {
      int p = _wtoi(portStr);
      if (p > 0 && p <= 65535) {
        gPort = p;
        WideCharToMultiByte(CP_UTF8, 0, tokenStr, -1, gToken, sizeof(gToken), NULL, NULL);
        lstrcpynW(gTokenW, tokenStr, 32);
        gAttach = 1;
      }
    }
  }
  WNDCLASSW wc = {0};
  wc.lpfnWndProc = WndProc;
  wc.hInstance = h;
  wc.hCursor = LoadCursor(NULL, IDC_ARROW);
  wc.hIcon = LoadIconW(h, MAKEINTRESOURCEW(1));
  wc.lpszClassName = L"RIFTGUI";
  RegisterClassW(&wc);
  gMain = CreateWindowExW(0, L"RIFTGUI", L"RIFT 控制台", WS_OVERLAPPEDWINDOW & ~WS_MAXIMIZEBOX | WS_CLIPCHILDREN,
                          S(30), S(20), S(940), S(600), NULL, NULL, h, NULL);
  ShowWindow(gMain, SW_SHOW);
  UpdateWindow(gMain);
  MSG m;
  while (GetMessageW(&m, NULL, 0, 0)) { TranslateMessage(&m); DispatchMessageW(&m); }
  if (gJob) CloseHandle(gJob); /* KILL_ON_JOB_CLOSE：服务进程随 GUI 一起结束 */
  if (gSingle) { ReleaseMutex(gSingle); CloseHandle(gSingle); }
  if (wsaOk) WSACleanup();
  return 0;
}
