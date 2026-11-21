// 调试启动器：以 DEBUG_ONLY_THIS_PROCESS 创建子进程并泵调试事件，用于验证反调试。
// 用法：dbg-launch.exe <exe> [args...]
#include <windows.h>
#include <stdio.h>
int main(int argc, char **argv) {
  if (argc < 2) { fprintf(stderr, "usage: dbg-launch <exe> [args...]\n"); return 2; }
  char cmd[4096] = {0};
  for (int i = 1; i < argc; i++) { strncat(cmd, argv[i], sizeof(cmd) - strlen(cmd) - 2); if (i + 1 < argc) strncat(cmd, " ", sizeof(cmd) - strlen(cmd) - 2); }
  STARTUPINFOA si = {0}; si.cb = sizeof(si);
  PROCESS_INFORMATION pi = {0};
  BOOL ok = CreateProcessA(NULL, cmd, NULL, NULL, TRUE, DEBUG_ONLY_THIS_PROCESS, NULL, NULL, &si, &pi);
  if (!ok) { fprintf(stderr, "CreateProcess failed: %lu\n", GetLastError()); return 1; }
  DEBUG_EVENT ev; DWORD status = 0; int seenFirst = 0;
  for (;;) {
    if (!WaitForDebugEvent(&ev, 10000)) { fprintf(stderr, "WaitForDebugEvent timeout\n"); break; }
    DWORD cont = DBG_CONTINUE;
    switch (ev.dwDebugEventCode) {
      case CREATE_PROCESS_DEBUG_EVENT: seenFirst = 1; if (ev.u.CreateProcessInfo.hFile) CloseHandle(ev.u.CreateProcessInfo.hFile); break;
      case EXIT_PROCESS_DEBUG_EVENT: status = ev.u.ExitProcess.dwExitCode; ContinueDebugEvent(ev.dwProcessId, ev.dwThreadId, cont); goto done;
      case LOAD_DLL_DEBUG_EVENT: if (ev.u.LoadDll.hFile) CloseHandle(ev.u.LoadDll.hFile); break;
      default: break;
    }
    ContinueDebugEvent(ev.dwProcessId, ev.dwThreadId, cont);
  }
done:
  fprintf(stderr, "[dbg-launch] attach=%d exit=%lu\n", seenFirst, status);
  CloseHandle(pi.hProcess); CloseHandle(pi.hThread);
  return (int)status;
}
