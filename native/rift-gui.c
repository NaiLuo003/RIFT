// RIFT 原生客户端（Win32 GUI，无浏览器）
// 内嵌启动加固的 rift-console.exe（ui API），原生控件直接调用 /api/*。
#include <winsock2.h>
#include <windows.h>
#include <winhttp.h>
#include <shellapi.h>
#include <stdio.h>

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
static int gPort = 0;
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

static int httpReq(const wchar_t *method, const wchar_t *path, const char *body, char *out, int cap) {
  out[0] = 0;
  HINTERNET h = WinHttpOpen(L"RIFT-GUI/1.0", WINHTTP_ACCESS_TYPE_NO_PROXY, WINHTTP_NO_PROXY_NAME, WINHTTP_NO_PROXY_BYPASS, 0);
  if (!h) return 0;
  HINTERNET c = WinHttpConnect(h, L"127.0.0.1", (INTERNET_PORT)gPort, 0);
  int ok = 0;
  if (c) {
    HINTERNET r = WinHttpOpenRequest(c, method, path, NULL, WINHTTP_NO_REFERER, WINHTTP_DEFAULT_ACCEPT_TYPES, 0);
    if (r) {
      const wchar_t *hdr = L"Content-Type: application/json\r\n";
      DWORD blen = body ? (DWORD)strlen(body) : 0;
      BOOL sent = WinHttpSendRequest(r, body ? hdr : WINHTTP_NO_ADDITIONAL_HEADERS, body ? (DWORD)-1 : 0,
                                     (LPVOID)body, blen, blen, 0);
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

static int serverReady(void) {
  char buf[256]; return httpReq(L"GET", L"/api/state", NULL, buf, sizeof(buf)) && strstr(buf, "\"version\"");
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
  char buf[4096]; if (!httpReq(L"GET", L"/api/state", NULL, buf, sizeof(buf))) return;
  char v[128]; wchar_t wv[192];
  if (findKeyStr(buf, "home", v, sizeof(v))) { utf8ToW(v, wv, 192); SetWindowTextW(gHome, wv); }
  if (findKeyStr(buf, "version", v, sizeof(v))) { utf8ToW(v, wv, 192); SetWindowTextW(gVerLbl, wv); }
  if (findKeyStr(buf, "preset", v, sizeof(v))) { utf8ToW(v, wv, 192); SetWindowTextW(gPresetLbl, wv); }
  int skills = 0; findKeyInt(buf, "skillsCount", &skills);
  wsprintfW(wv, L"%d 个", skills); SetWindowTextW(gSkillsLbl, wv);
  int inst = strstr(buf, "\"installed\":true") != NULL;
  SetWindowTextW(gStatus, inst ? L"● 已注入" : L"○ 未注入");
  InvalidateRect(gStatus, NULL, TRUE);
}

static void doInstall(int dry) {
  char body[256], out[16384];
  int sel = (int)SendMessageW(gSkills, CB_GETCURSEL, 0, 0);
  if (sel == 0) wsprintfA(body, "{\"preset\":\"%s\",\"dryRun\":%s}", gPreset, dry ? "true" : "false");
  else wsprintfA(body, "{\"preset\":\"%s\",\"skills\":\"%s\",\"dryRun\":%s}", gPreset,
                 sel == 1 ? "none" : sel == 2 ? "parents" : "all", dry ? "true" : "false");
  if (!httpReq(L"POST", L"/api/install", body, out, sizeof(out))) { logLine(L"注入", L"请求失败"); return; }
  if (!strstr(out, "\"ok\":true")) {
    wchar_t err[512]; char e[480] = "";
    if (findKeyStr(out, "error", e, sizeof(e))) { utf8ToW(e, err, 512); logLine(L"注入", err); }
    else logLine(L"注入", L"服务返回失败");
    return;
  }
  int wrote = 0, bytes = 0;
  findKeyInt(out, "wrote", &wrote); findKeyInt(out, "bytes", &bytes);
  wchar_t detail[256];
  wsprintfW(detail, dry ? L"[试运行] 将写入 %d 项 · %d KB" : L"写入 %d 项 · %d KB", wrote, bytes / 1024);
  logLine(dry ? L"试运行" : L"注入", detail);
  wchar_t r[1400];
  if (dry) {
    wsprintfW(r, L"试运行完成：将写入 %d 项，%d KB（未落盘）。", wrote, bytes / 1024);
  } else {
    /* 写入后立即做一次落地校验，把结果并进提示 */
    char vout[8192]; char vbody[256];
    int pass = 0; char score[32] = "";
    wsprintfA(vbody, "{\"preset\":\"%s\"}", gPreset);
    if (httpReq(L"POST", L"/api/verify", vbody, vout, sizeof(vout))) {
      pass = strstr(vout, "\"ok\":true") != NULL;
      findKeyStr(vout, "score", score, sizeof(score));
      wchar_t wscore[64]; utf8ToW(score, wscore, 64);
      wchar_t d[160]; wsprintfW(d, L"落地校验 %s %s", pass ? L"PASS" : L"FAIL", wscore);
      logLine(L"校验", d);
    }
    char hout[4096]; char homePath[512] = "";
    if (httpReq(L"GET", L"/api/state", NULL, hout, sizeof(hout))) findKeyStr(hout, "home", homePath, sizeof(homePath));
    wchar_t whome[512]; utf8ToW(homePath, whome, 512);
    wsprintfW(r, L"注入成功：写入 %d 项，%d KB。\r\n\r\n落点：%s\r\n落地校验：%s %hs\r\n\r\n"
                 L"激活词：开缝（控制词 RIFT//OPEN）\r\n在 Claude Code 中输入「开缝」应返回激活页；常规工单会直接执行。\r\n"
                 L"提示：已开启的 Claude Code 会话不会热加载，新开会话后生效。\r\n"
                 L"点「注入测试」可查看每个已注入文件的路径与哈希。",
              wrote, bytes / 1024, whome, pass ? L"PASS" : L"FAIL", score);
  }
  setResult(r);
  refreshState();
}

static void doVerify(void) {
  static char out[65536];
  char body[256]; wsprintfA(body, "{\"preset\":\"%s\"}", gPreset);
  if (!httpReq(L"POST", L"/api/verify-text", body, out, sizeof(out))) { logLine(L"校验", L"请求失败"); return; }
  wchar_t detail[160];
  int pass = strstr(out, "PASS") != NULL;
  const char *line = strchr(out, '(');
  char sc[16] = "?";
  if (line) { int i = 0; const char *q = line + 1; while (*q && *q != ')' && i < 15) sc[i++] = *q++; sc[i] = 0; }
  wsprintfW(detail, L"%s %hs", pass ? L"PASS" : L"FAIL", sc);
  logLine(L"校验", detail);
  setResultUtf8(out);
}

static void doScan(void) {
  static char out[262144];
  if (!httpReq(L"POST", L"/api/scan-text", "{\"deep\":true}", out, sizeof(out))) { logLine(L"扫描", L"请求失败"); return; }
  int clean = strstr(out, "他方特征 0") != NULL;
  logLine(L"注入测试", clean ? L"干净" : L"有发现");
  setResultUtf8(out);
}

static void doUninstall(void) {
  char out[16384];
  if (!httpReq(L"POST", L"/api/uninstall", "{\"purge\":true}", out, sizeof(out))) { logLine(L"卸载", L"请求失败"); return; }
  logLine(L"卸载", L"完成（含清理）");
  setResult(L"卸载完成：RIFT 标记块已摘除，启用前原件已还原，skills/rift-* 与备份已清理。\r\n"
            L"已开启的 Claude Code 会话不会热加载，新开会话后恢复原状。");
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

static int pickPort(void) {
  for (int p = 18090; p < 18120; p++) {
    SOCKET s = socket(AF_INET, SOCK_STREAM, IPPROTO_TCP);
    struct sockaddr_in a = {0}; a.sin_family = AF_INET; a.sin_port = htons((u_short)p); a.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    int ok = (bind(s, (struct sockaddr *)&a, sizeof(a)) == 0);
    closesocket(s);
    if (ok) return p;
  }
  return 18090;
}

static void startServer(void) {
  wchar_t self[MAX_PATH]; GetModuleFileNameW(NULL, self, MAX_PATH);
  wchar_t *sl = wcsrchr(self, L'\\'); if (sl) *sl = 0;
  wchar_t exe[MAX_PATH]; wsprintfW(exe, L"%s\\rift-console.exe", self);
  gPort = pickPort();
  wchar_t cmd[1024];
  if (gHomeArg[0]) wsprintfW(cmd, L"\"%s\" ui --port %d --home \"%s\"", exe, gPort, gHomeArg);
  else wsprintfW(cmd, L"\"%s\" ui --port %d", exe, gPort);
  STARTUPINFOW si = {0}; si.cb = sizeof(si); si.dwFlags = STARTF_USESHOWWINDOW; si.wShowWindow = SW_HIDE;
  PROCESS_INFORMATION pi = {0};
  if (CreateProcessW(NULL, cmd, NULL, NULL, FALSE, CREATE_NO_WINDOW, NULL, self, &si, &pi)) {
    gServer = pi.hProcess; CloseHandle(pi.hThread);
  }
}

static LRESULT CALLBACK WndProc(HWND hwnd, UINT msg, WPARAM wp, LPARAM lp) {
  switch (msg) {
    case WM_CREATE:
      gMain = hwnd;
      buildUi();
      startServer();
      SetTimer(hwnd, 1, 300, NULL);
      return 0;
    case WM_TIMER:
      if (wp == 1) {
        if (serverReady()) {
          KillTimer(hwnd, 1);
          SetWindowTextW(gStatus, L"就绪");
          setResult(L"服务已就绪，可以开始操作。\r\n\r\n建议流程：落地校验 → 一键注入 → 注入测试。");
          logLine(L"启动", L"控制台服务就绪");
          refreshState();
          SetTimer(hwnd, 2, 5000, NULL);
        }
      } else if (wp == 2) {
        refreshState();
      }
      return 0;
    case WM_COMMAND: {
      int id = LOWORD(wp);
      if (id >= ID_INSTALL && id <= ID_UNINSTALL && !serverReady()) {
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
      if (gServer) { TerminateProcess(gServer, 0); CloseHandle(gServer); gServer = NULL; }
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
  /* 先试 PerMonitorV2（manifest 未生效时兜底），再回落 SetProcessDPIAware */
  {
    HMODULE u = GetModuleHandleW(L"user32.dll");
    typedef BOOL (WINAPI *PFN_CTX)(HANDLE);
    PFN_CTX f = (PFN_CTX)(void *)GetProcAddress(u, "SetProcessDpiAwarenessContext");
    if (f) f((HANDLE)-4); /* DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2 */
    SetProcessDPIAware();
  }
  { HDC dc = GetDC(NULL); gDpi = GetDeviceCaps(dc, LOGPIXELSX); ReleaseDC(NULL, dc); }
  /* 可选 --home <dir>：指定落点（测试/多环境） */
  if (cmd) {
    wchar_t *q = wcsstr(cmd, L"--home ");
    if (q) {
      q += 7;
      int i = 0;
      if (*q == L'"') { q++; while (*q && *q != L'"' && i < MAX_PATH - 1) gHomeArg[i++] = *q++; }
      else while (*q && *q != L' ' && i < MAX_PATH - 1) gHomeArg[i++] = *q++;
      gHomeArg[i] = 0;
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
  return 0;
}
