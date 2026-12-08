#Requires -Version 5.1
[CmdletBinding()]
param([switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
try {
    if (Get-Process -Name 'CodexTweaks.Windows','codex-tweaks-backend' -ErrorAction SilentlyContinue) {
        throw '请先从托盘退出 Codex Tweaks，再点击 Prism 的“启动 / 连接”。无需卸载旧包。'
    }
    $prismPackage = Get-AppxPackage -Name 'OpenAI.Codex' | Sort-Object Version -Descending | Select-Object -First 1
    if (-not $prismPackage) { throw '未找到当前用户安装的 Codex 桌面版。' }
    $prismApplication = ($prismPackage | Get-AppxPackageManifest).Package.Applications.Application |
        Where-Object { $_.Executable -match '(^|[\\/])ChatGPT[.]exe$' } | Select-Object -First 1
    if (-not $prismApplication) { throw '当前 Codex 安装清单尚未适配。' }
    $prismExecutable = Join-Path $prismPackage.InstallLocation $prismApplication.Executable
    $prismAppId = $prismPackage.PackageFamilyName + '!' + $prismApplication.Id
    $prismProcesses = @(Get-CimInstance Win32_Process -Filter "Name='ChatGPT.exe'" | Where-Object { $_.ExecutablePath -eq $prismExecutable })
    $prismProcessIds = @($prismProcesses | ForEach-Object { $_.ProcessId })
    $prismConnection = $null
    foreach ($prismPort in @(9346,9335)) {
        $prismListeners = @(Get-NetTCPConnection -State Listen -LocalPort $prismPort -ErrorAction SilentlyContinue)
        if ($prismListeners.Count -eq 0) { continue }
        if (@($prismListeners | Where-Object { $_.LocalAddress -notin @('127.0.0.1','::1') -or $_.OwningProcess -notin $prismProcessIds }).Count -gt 0) {
            if ($prismPort -eq 9346) { throw 'Prism 端口 9346 被其他程序占用，未连接或重启任何程序。' }
            continue
        }
        try {
            $prismVersion = Invoke-RestMethod -Uri ('http://127.0.0.1:' + $prismPort + '/json/version') -TimeoutSec 2
            if ($prismVersion.webSocketDebuggerUrl) { $prismConnection = 'http://127.0.0.1:' + $prismPort; break }
        } catch { }
    }
    if ($prismProcesses.Count -gt 0 -and -not $prismConnection) {
        throw 'Codex 正在运行但没有本地连接。请保存工作后完整退出 Codex，再用 Prism 启动。Prism 不会强制关闭当前聊天。'
    }
    if ($CheckOnly) {
        @{ ok=$true; running=($prismProcesses.Count -gt 0); connected=[bool]$prismConnection; endpoint=$prismConnection; installed=$true } | ConvertTo-Json -Compress
        exit 0
    }
    if (-not $prismConnection) {
        Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
namespace PrismStandalone {
    [ComImport, Guid("2E941141-7F97-4756-BA1D-9DECDE894A3D"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    internal interface IApplicationActivationManager {
        [PreserveSig] int ActivateApplication([MarshalAs(UnmanagedType.LPWStr)] string appId, [MarshalAs(UnmanagedType.LPWStr)] string arguments, uint options, out uint processId);
        [PreserveSig] int ActivateForFile(IntPtr appId, IntPtr items, IntPtr verb, out uint processId);
        [PreserveSig] int ActivateForProtocol(IntPtr appId, IntPtr items, out uint processId);
    }
    public static class WindowsActivation {
        public static uint Launch(string appId, string arguments) {
            object manager = Activator.CreateInstance(Type.GetTypeFromCLSID(new Guid("45BA127D-10A8-46EA-8AB7-56EA9078943C")));
            try {
                uint processId;
                Marshal.ThrowExceptionForHR(((IApplicationActivationManager)manager).ActivateApplication(appId, arguments, 0, out processId));
                return processId;
            } finally { Marshal.FinalReleaseComObject(manager); }
        }
    }
}
'@
        [void][PrismStandalone.WindowsActivation]::Launch($prismAppId, '--remote-debugging-address=127.0.0.1 --remote-debugging-port=9346')
        for ($prismAttempt=0; $prismAttempt -lt 25; $prismAttempt++) {
            Start-Sleep -Milliseconds 700
            $prismCurrentIds = @(Get-CimInstance Win32_Process -Filter "Name='ChatGPT.exe'" | Where-Object { $_.ExecutablePath -eq $prismExecutable } | ForEach-Object { $_.ProcessId })
            $prismCurrentListeners = @(Get-NetTCPConnection -State Listen -LocalPort 9346 -ErrorAction SilentlyContinue)
            if ($prismCurrentListeners.Count -eq 0) { continue }
            if (@($prismCurrentListeners | Where-Object { $_.LocalAddress -notin @('127.0.0.1','::1') -or $_.OwningProcess -notin $prismCurrentIds }).Count -gt 0) { throw '本地连接验证失败。' }
            try {
                $prismVersion = Invoke-RestMethod -Uri 'http://127.0.0.1:9346/json/version' -TimeoutSec 2
                if ($prismVersion.webSocketDebuggerUrl) { $prismConnection='http://127.0.0.1:9346'; break }
            } catch { }
        }
        if (-not $prismConnection) { throw 'Codex 已启动，本地连接尚未就绪，请稍后点击“启动 / 连接”。' }
    }
    @{ ok=$true; endpoint=$prismConnection } | ConvertTo-Json -Compress
} catch {
    @{ ok=$false; message=$_.Exception.Message } | ConvertTo-Json -Compress
    exit 1
}
