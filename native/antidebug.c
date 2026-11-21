// RIFT anti-debug / anti-VM native addon (N-API, MinGW-w64 build)
// 导出: isDebuggerPresent() → 0/1
//   1. PEB BeingDebugged flag（直接读，最快）
//   2. CheckRemoteDebuggerPresent（API）
//   3. NtQueryInformationProcess(ProcessDebugPort)
//   4. OutputDebugString 反 insect（不再用，误报）
#include <node_api.h>
#include <windows.h>
#include <stdint.h>

typedef LONG NTSTATUS;
typedef NTSTATUS (WINAPI *pNtQIP)(HANDLE, ULONG, PVOID, ULONG, PULONG);

static int check_native(void) {
  // 1) PEB: gs:[0x60] → PEB → BeingDebugged at offset 2
#ifdef _WIN64
  const uint8_t *peb = (const uint8_t *)__readgsqword(0x60);
#else
  const uint8_t *peb = (const uint8_t *)__readfsdword(0x30);
#endif
  if (peb[2]) return 1;                       // BeingDebugged
  if (peb[0xBC] != 0) return 1;               // NtGlobalFlag 佐证（0x70 组合）
  // 2) CheckRemoteDebuggerPresent
  BOOL remote = FALSE;
  CheckRemoteDebuggerPresent(GetCurrentProcess(), &remote);
  if (remote) return 1;
  // 3) NtQueryInformationProcess(ProcessDebugPort=7)
  HMODULE ntdll = GetModuleHandleA("ntdll.dll");
  if (ntdll) {
    pNtQIP q = (pNtQIP)(void *)GetProcAddress(ntdll, "NtQueryInformationProcess");
    if (q) {
      DWORD_PTR port = 0;
      if (q(GetCurrentProcess(), 7, &port, sizeof(port), NULL) == 0 && port != 0) return 1;
    }
  }
  return 0;
}

static napi_value AD_IsDebuggerPresent(napi_env env, napi_callback_info info) {
  (void)info;
  napi_value out;
  napi_get_boolean(env, check_native() ? 1 : 0, &out);
  return out;
}

static napi_value Init(napi_env env, napi_value exports) {
  napi_value fn;
  napi_create_function(env, NULL, 0, AD_IsDebuggerPresent, NULL, &fn);
  napi_set_named_property(env, exports, "isDebuggerPresent", fn);
  return exports;
}

NAPI_MODULE(NODE_GYP_MODULE_NAME, Init)
