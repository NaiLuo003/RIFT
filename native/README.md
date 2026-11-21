# native/antidebug

MinGW 编译的 N-API addon（ rift-antidebug.node ），导出 isDebuggerPresent()：
1. PEB.BeingDebugged 直读
2. NtGlobalFlag 佐证
3. CheckRemoteDebuggerPresent
4. NtQueryInformationProcess(ProcessDebugPort)

构建（见 tools/build-exe.mjs 内嵌）：gendef node.exe → dlltool 生成 libnode.a → gcc -shared。
