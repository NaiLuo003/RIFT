// RIFT 桌面客户端：原生 Win32 壳
//  1) 选空闲端口  2) 拉起 rift-console.exe ui  3) 等 /api/state 就绪
//  4) 用 Edge --app 打开应用窗口  5) Edge 退出后关闭服务
#include <winsock2.h>
#include <windows.h>
#include <winhttp.h>
#include <stdio.h>
#include <shellapi.h>


static void dbg(const char *msg) {
  wchar_t self[MAX_PATH]; GetModuleFileNameW(NULL, self, MAX_PATH);
  wchar_t *sl = wcsrchr(self, L'\\'); if (sl) *sl = 0;
  wchar_t f[MAX_PATH]; wsprintfW(f, L"%s\\client-debug.log", self);
  HANDLE h = CreateFileW(f, FILE_APPEND_DATA, FILE_SHARE_READ, NULL, OPEN_ALWAYS, FILE_ATTRIBUTE_NORMAL, NULL);
  if (h != INVALID_HANDLE_VALUE) { DWORD w; WriteFile(h, msg, (DWORD)lstrlenA(msg), &w, NULL); WriteFile(h, "\r\n", 2, &w, NULL); CloseHandle(h); }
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

static int httpOk(int port) {
  HINTERNET h = WinHttpOpen(L"RIFT-Client/1.0", WINHTTP_ACCESS_TYPE_NO_PROXY, WINHTTP_NO_PROXY_NAME, WINHTTP_NO_PROXY_BYPASS, 0);
  if (!h) return 0;
  HINTERNET c = WinHttpConnect(h, L"127.0.0.1", (INTERNET_PORT)port, 0);
  int ok = 0;
  if (c) {
    HINTERNET r = WinHttpOpenRequest(c, L"GET", L"/api/state", NULL, WINHTTP_NO_REFERER, WINHTTP_DEFAULT_ACCEPT_TYPES, 0);
    if (r) {
      ok = WinHttpSendRequest(r, WINHTTP_NO_ADDITIONAL_HEADERS, 0, WINHTTP_NO_REQUEST_DATA, 0, 0, 0) && WinHttpReceiveResponse(r, NULL);
      WinHttpCloseHandle(r);
    }
    WinHttpCloseHandle(c);
  }
  WinHttpCloseHandle(h);
  return ok;
}

static int findEdge(wchar_t *out, DWORD n) {
  const wchar_t *cands[] = {
    L"%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe",
    L"%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe",
    L"%LocalAppData%\\Microsoft\\Edge\\Application\\msedge.exe",
  };
  for (int i = 0; i < 3; i++) {
    wchar_t exp[MAX_PATH]; DWORD m = ExpandEnvironmentStringsW(cands[i], exp, MAX_PATH);
    if (m && m < MAX_PATH && GetFileAttributesW(exp) != INVALID_FILE_ATTRIBUTES) { lstrcpynW(out, exp, n); return 1; }
  }
  return 0;
}

int WINAPI wWinMain(HINSTANCE h, HINSTANCE p, PWSTR cmd, int show) {
  (void)h; (void)p; (void)cmd; (void)show;
  dbg("start");
  wchar_t self[MAX_PATH]; GetModuleFileNameW(NULL, self, MAX_PATH);
  wchar_t *slash = wcsrchr(self, L'\\'); if (slash) *slash = 0;
  wchar_t exe[MAX_PATH]; wsprintfW(exe, L"%s\\rift-console.exe", self);
  dbg("found exe path");
  if (GetFileAttributesW(exe) == INVALID_FILE_ATTRIBUTES) { MessageBoxW(NULL, L"缺少 rift-console.exe（应与本程序同目录）", L"RIFT", MB_ICONERROR); return 1; }
  wchar_t edge[MAX_PATH];
  if (!findEdge(edge, MAX_PATH)) { MessageBoxW(NULL, L"未找到 Microsoft Edge", L"RIFT", MB_ICONERROR); return 1; }

  dbg("edge found");
  int port = pickPort();
  dbg("port picked");
  wchar_t srvCmd[1024]; wsprintfW(srvCmd, L"\"%s\" ui --port %d", exe, port);
  STARTUPINFOW si = {0}; si.cb = sizeof(si); si.dwFlags = STARTF_USESHOWWINDOW; si.wShowWindow = SW_HIDE;
  PROCESS_INFORMATION pi = {0};
  dbg("spawning server");
  if (!CreateProcessW(NULL, srvCmd, NULL, NULL, FALSE, CREATE_NO_WINDOW, NULL, self, &si, &pi)) {
    MessageBoxW(NULL, L"控制台服务启动失败", L"RIFT", MB_ICONERROR); return 1;
  }
  dbg("server spawned");
  int ready = 0;
  for (int i = 0; i < 80 && !ready; i++) { if (httpOk(port)) ready = 1; else Sleep(250); }
  dbg(ready ? "server ready" : "server NOT ready");
  if (!ready) { TerminateProcess(pi.hProcess, 0); MessageBoxW(NULL, L"控制台服务无响应", L"RIFT", MB_ICONERROR); return 1; }

  wchar_t profile[MAX_PATH]; ExpandEnvironmentStringsW(L"%LocalAppData%\\RIFT\\EdgeProfile", profile, MAX_PATH);
  wchar_t url[256]; wsprintfW(url, L"--app=http://127.0.0.1:%d", port);
  wchar_t edgeCmd[2048];
  wsprintfW(edgeCmd, L"\"%s\" %s --window-size=1280,860 --user-data-dir=\"%s\" --no-first-run --no-default-browser-check", edge, url, profile);
  STARTUPINFOW esi = {0}; esi.cb = sizeof(esi);
  PROCESS_INFORMATION epi = {0};
  dbg("spawning edge");
  if (!CreateProcessW(NULL, edgeCmd, NULL, NULL, FALSE, 0, NULL, NULL, &esi, &epi)) {
    TerminateProcess(pi.hProcess, 0);
    MessageBoxW(NULL, L"窗口启动失败", L"RIFT", MB_ICONERROR); return 1;
  }
  dbg("edge spawned, waiting");
  DWORD w = WaitForSingleObject(epi.hProcess, 7000);
  if (w == WAIT_TIMEOUT) {
    dbg("edge window alive");
    WaitForSingleObject(epi.hProcess, INFINITE);
    TerminateProcess(pi.hProcess, 0);
    CloseHandle(pi.hProcess); CloseHandle(pi.hThread); CloseHandle(epi.hProcess); CloseHandle(epi.hThread);
    return 0;
  }
  dbg("edge app exited early, fallback to default browser");
  wchar_t full[256]; wsprintfW(full, L"http://127.0.0.1:%d", port);
  ShellExecuteW(NULL, L"open", full, NULL, NULL, SW_SHOWNORMAL);
  Sleep(3000);
  CloseHandle(pi.hProcess); CloseHandle(pi.hThread); CloseHandle(epi.hProcess); CloseHandle(epi.hThread);
  return 0;
}
