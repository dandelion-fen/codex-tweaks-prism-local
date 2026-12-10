#Requires -Version 5.1
# Prism update transaction worker. Added 2026-12-10; GPL-3.0-only.
[CmdletBinding()]
param([ValidateSet('Prepare','Preflight','Apply')][string]$Mode='Prepare', [string]$PlanPath, [switch]$LibraryOnly)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
Import-Module (Join-Path $PSHOME 'Modules\Microsoft.PowerShell.Utility\Microsoft.PowerShell.Utility.psd1') -Force
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.IO.Compression

function Get-PrismUpdatesRoot {
    return Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Prism for Codex\Standalone\updates'
}
function Get-PrismFullPath([string]$Value) {
    if ([string]::IsNullOrWhiteSpace($Value) -or $Value -match '["\x00-\x1f]') { throw '更新路径无效。' }
    return [IO.Path]::GetFullPath($Value).TrimEnd('\')
}
function Assert-PrismNoLinks([string]$Value) {
    $cursor = Get-PrismFullPath $Value
    while ($cursor) {
        if (Test-Path -LiteralPath $cursor) {
            if ((Get-Item -LiteralPath $cursor -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw '更新路径不支持目录链接。' }
        }
        $parent = [IO.Path]::GetDirectoryName($cursor)
        if ($parent -eq $cursor) { break }; $cursor = $parent
    }
}
function Read-PrismPlan([string]$Filename) {
    $filename = Get-PrismFullPath $Filename
    $updates = Get-PrismFullPath (Get-PrismUpdatesRoot)
    if (-not $filename.StartsWith($updates + '\', [StringComparison]::OrdinalIgnoreCase)) { throw '更新计划目录无效。' }
    Assert-PrismNoLinks $filename
    if ((Get-Item -LiteralPath $filename).Length -gt 32768) { throw '更新计划过大。' }
    $plan = [IO.File]::ReadAllText($filename) | ConvertFrom-Json
    if ($plan.schema -ne 1 -or $plan.transaction -notmatch '^[a-f0-9-]{36}$' -or
        $plan.version -notmatch '^\d{1,6}\.\d{1,6}\.\d{1,6}(-[a-zA-Z0-9.-]{1,60})?$' -or
        $plan.currentVersion -notmatch '^\d{1,6}\.\d{1,6}\.\d{1,6}(-[a-zA-Z0-9.-]{1,60})?$' -or
        $plan.archiveSha256 -notmatch '^[a-f0-9]{64}$' -or $plan.restartCodex -ne $true) { throw '更新计划格式无效。' }
    $transactionRoot = Join-Path $updates $plan.transaction
    if ($filename -ine (Join-Path $transactionRoot 'plan.json')) { throw '更新计划位置无效。' }
    $current = Get-PrismFullPath $plan.currentRoot
    if ($current -eq [IO.Path]::GetPathRoot($current).TrimEnd('\') -or
        $updates.StartsWith($current + '\', [StringComparison]::OrdinalIgnoreCase)) { throw '不支持在此程序目录内更新。' }
    $parent = [IO.Path]::GetDirectoryName($current)
    $expected = @{
        archive = Join-Path $transactionRoot ('Prism-Standalone-' + $plan.version + '-win-x64.zip')
        stage = Join-Path $parent ('.prism-stage-' + $plan.transaction)
        backup = Join-Path $parent ('.prism-backup-' + $plan.transaction)
        ack = Join-Path $transactionRoot 'ready.json'
        journal = Join-Path $transactionRoot 'result.json'
    }
    foreach ($name in $expected.Keys) {
        if ((Get-PrismFullPath $plan.$name) -ine (Get-PrismFullPath $expected[$name])) { throw '更新目标路径无效。' }
        Assert-PrismNoLinks $plan.$name
    }
    Assert-PrismNoLinks $current
    if ([long]$plan.uiPid -le 0 -or [long]$plan.backendPid -le 0) { throw '更新进程信息无效。' }
    $currentBuild = [IO.File]::ReadAllText((Join-Path $current 'BUILD-INFO.json')) | ConvertFrom-Json
    if ($currentBuild.version -ne $plan.currentVersion -or -not (Test-Path -LiteralPath (Join-Path $current 'Prism.exe'))) { throw '当前版本与更新计划不一致。' }
    return $plan
}
function Write-PrismJournal($Plan, [string]$State, [string]$Message) {
    $json = @{ state=$State; message=$Message; version=$Plan.version; previousVersion=$Plan.currentVersion; at=[DateTime]::UtcNow.ToString('o') } | ConvertTo-Json -Compress
    [IO.File]::WriteAllText($Plan.journal, $json, (New-Object Text.UTF8Encoding($false)))
}
function Get-PrismPayload($Plan) {
    return Join-Path $Plan.stage ('Prism-Standalone-' + $Plan.version + '-win-x64')
}
function Test-PrismPayload([string]$Folder, [string]$Version) {
    Assert-PrismNoLinks $Folder
    foreach ($relative in @('Prism.exe','Prism.exe.config','BUILD-INFO.json','runtime\node.exe','app\host.cjs','app\renderer.js','app\renderer.css','app\connect-windows.ps1','app\update-windows.ps1')) {
        $file = Join-Path $Folder $relative
        Assert-PrismNoLinks $file
        if (-not [IO.File]::Exists($file)) { throw ('更新包缺少必要文件：' + $relative) }
    }
    $build = [IO.File]::ReadAllText((Join-Path $Folder 'BUILD-INFO.json')) | ConvertFrom-Json
    if ($build.version -ne $Version -or $build.nodeSha256 -notmatch '^[a-f0-9]{64}$') { throw '更新包版本信息无效。' }
    if ((Get-FileHash -LiteralPath (Join-Path $Folder 'runtime\node.exe') -Algorithm SHA256).Hash.ToLowerInvariant() -ne $build.nodeSha256) { throw '更新包运行时校验失败。' }
    return $true
}
function Expand-PrismUpdate($Plan) {
    if ((Get-FileHash -LiteralPath $Plan.archive -Algorithm SHA256).Hash.ToLowerInvariant() -ne $Plan.archiveSha256) { throw '更新包 SHA256 校验失败。' }
    if (Test-Path -LiteralPath $Plan.stage) { throw '更新临时目录已存在，请重新下载更新。' }
    $zip = [IO.Compression.ZipFile]::OpenRead($Plan.archive)
    try {
        if ($zip.Entries.Count -lt 8 -or $zip.Entries.Count -gt 5000) { throw '更新包文件数量无效。' }
        $base = 'Prism-Standalone-' + $Plan.version + '-win-x64/'
        $entries = New-Object 'Collections.Generic.List[object]'
        $seen = New-Object 'Collections.Generic.HashSet[string]' ([StringComparer]::OrdinalIgnoreCase)
        [long]$total = 0
        foreach ($entry in $zip.Entries) {
            $name = $entry.FullName.Replace('\','/')
            if (-not $name.StartsWith($base, [StringComparison]::Ordinal) -or $name -match '[:\x00-\x1f]' -or
                [IO.Path]::IsPathRooted($name) -or $name.Length -gt 220) { throw '更新包路径无效。' }
            $parts = $name.TrimEnd('/').Split('/')
            foreach ($part in $parts) {
                if ($part -in @('', '.', '..') -or $part -match '[. ]$|[<>|?*]' -or $part -match '^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\.|$)') { throw '更新包包含不支持的文件名。' }
            }
            $unixType = ($entry.ExternalAttributes -shr 16) -band 61440
            if ($unixType -eq 40960 -or ($entry.ExternalAttributes -band 1024)) { throw '更新包不支持链接。' }
            $destination = [IO.Path]::GetFullPath((Join-Path $Plan.stage $name.Replace('/','\')))
            if (-not $destination.StartsWith($Plan.stage + '\', [StringComparison]::OrdinalIgnoreCase) -or -not $seen.Add($destination.TrimEnd('\'))) { throw '更新包包含重复或越界路径。' }
            $total += $entry.Length
            if ($entry.Length -gt 167772160 -or $total -gt 536870912) { throw '更新包展开后过大。' }
            $entries.Add(@{ entry=$entry; destination=$destination; directory=$name.EndsWith('/') })
        }
        [void][IO.Directory]::CreateDirectory($Plan.stage)
        foreach ($item in $entries) {
            if ($item.directory) { [void][IO.Directory]::CreateDirectory($item.destination); continue }
            [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($item.destination))
            $inputStream=$item.entry.Open();$outputStream=$null
            try {
                $outputStream = New-Object IO.FileStream($item.destination, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::None)
                $inputStream.CopyTo($outputStream)
            } finally { if ($outputStream) { $outputStream.Dispose() }; $inputStream.Dispose() }
        }
    } finally { $zip.Dispose() }
    [void](Test-PrismPayload (Get-PrismPayload $Plan) $Plan.version)
    Write-PrismJournal $Plan 'prepared' '更新包已下载并校验，尚未关闭任何程序。'
}
function Get-PrismCodexIdentity {
    $package = Get-AppxPackage -Name 'OpenAI.Codex' | Sort-Object Version -Descending | Select-Object -First 1
    if (-not $package) { throw '未找到已安装的 Codex，未启动更新重启。' }
    $application = ($package | Get-AppxPackageManifest).Package.Applications.Application |
        Where-Object { $_.Executable -match '(^|[\\/])ChatGPT[.]exe$' } | Select-Object -First 1
    if (-not $application) { throw '当前 Codex 安装尚不支持自动重启。' }
    return Join-Path $package.InstallLocation $application.Executable
}
function Get-PrismCodexProcesses([string]$Executable) {
    return @(Get-CimInstance Win32_Process -Filter "Name='ChatGPT.exe'" | Where-Object { $_.ExecutablePath -ieq $Executable })
}
function Test-PrismProcess([long]$ProcessId, [string]$Executable) {
    $item = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $ProcessId) -ErrorAction SilentlyContinue
    if (-not $item) { return $false }
    if ($item.ExecutablePath -ine $Executable) { throw '进程身份已变化，未终止任何无关程序。' }
    return $true
}
function Test-PrismPreflight($Plan) {
    [void](Test-PrismPayload (Get-PrismPayload $Plan) $Plan.version)
    if (Test-Path -LiteralPath $Plan.backup) { throw '更新备份目录已存在，当前程序未修改。' }
    [void](Test-PrismProcess $Plan.uiPid (Join-Path $Plan.currentRoot 'Prism.exe'))
    [void](Test-PrismProcess $Plan.backendPid (Join-Path $Plan.currentRoot 'runtime\node.exe'))
    [void](Get-PrismCodexIdentity)
}
function Wait-PrismOldExit($Plan) {
    $deadline = [DateTime]::UtcNow.AddSeconds(25)
    do {
        $gui = Test-PrismProcess $Plan.uiPid (Join-Path $Plan.currentRoot 'Prism.exe')
        $backend = Test-PrismProcess $Plan.backendPid (Join-Path $Plan.currentRoot 'runtime\node.exe')
        if (-not $gui -and -not $backend) { return }
        Start-Sleep -Milliseconds 200
    } while ([DateTime]::UtcNow -lt $deadline)
    throw '旧 Prism 未及时退出，更新已停止。'
}
function Restart-PrismCodexBeforeSwap([string]$Executable) {
    $processes = @(Get-PrismCodexProcesses $Executable)
    foreach ($item in $processes) {
        try { [void](Get-Process -Id $item.ProcessId -ErrorAction Stop).CloseMainWindow() } catch { }
    }
    $deadline = [DateTime]::UtcNow.AddSeconds(5)
    while (@(Get-PrismCodexProcesses $Executable).Count -and [DateTime]::UtcNow -lt $deadline) { Start-Sleep -Milliseconds 250 }
    # Only after the native user confirmation authorizes restarting Codex.
    # Revalidate exact installed-package paths before stopping tray/background processes.
    foreach ($item in @(Get-PrismCodexProcesses $Executable)) {
        if (Test-PrismProcess $item.ProcessId $Executable) { Stop-Process -Id $item.ProcessId -ErrorAction Stop }
    }
    $deadline = [DateTime]::UtcNow.AddSeconds(10)
    while (@(Get-PrismCodexProcesses $Executable).Count) {
        if ([DateTime]::UtcNow -gt $deadline) { throw 'Codex 未能退出，更新未替换程序。' }
        Start-Sleep -Milliseconds 250
    }
}
function Start-PrismUpdated($Plan) {
    return Start-Process -FilePath (Join-Path $Plan.currentRoot 'Prism.exe') -ArgumentList @('--update-ack', ('"' + $Plan.ack + '"')) -WorkingDirectory $Plan.currentRoot -WindowStyle Normal -PassThru
}
function Wait-PrismReady($Plan) {
    $deadline = [DateTime]::UtcNow.AddSeconds(80)
    do {
        if (Test-Path -LiteralPath $Plan.ack) {
            try {
                $ack = [IO.File]::ReadAllText($Plan.ack) | ConvertFrom-Json
                if ($ack.version -eq $Plan.version -and $ack.state -eq 'connected') { return }
            } catch { }
        }
        Start-Sleep -Milliseconds 250
    } while ([DateTime]::UtcNow -lt $deadline)
    throw '新版未能连接 Codex，正在恢复旧版。'
}
function Stop-PrismFailedPayload($Plan) {
    $gui = Join-Path $Plan.currentRoot 'Prism.exe';$node = Join-Path $Plan.currentRoot 'runtime\node.exe'
    foreach ($item in @(Get-CimInstance Win32_Process | Where-Object { $_.ExecutablePath -ieq $gui -or $_.ExecutablePath -ieq $node })) {
        if (Test-PrismProcess $item.ProcessId $item.ExecutablePath) { Stop-Process -Id $item.ProcessId -ErrorAction SilentlyContinue }
    }
    Start-Sleep -Milliseconds 350
}
function Start-PrismPrevious($Plan) {
    Start-Process -FilePath (Join-Path $Plan.currentRoot 'Prism.exe') -ArgumentList '--update-rolled-back' -WorkingDirectory $Plan.currentRoot -WindowStyle Normal | Out-Null
}
function Invoke-PrismUpdate($Plan) {
    $backupMade = $false;$newMoved = $false
    try {
        Test-PrismPreflight $Plan
        $codex = Get-PrismCodexIdentity
        Wait-PrismOldExit $Plan
        Write-PrismJournal $Plan 'restarting' '已确认更新，正在重启 Prism 和 Codex。'
        Restart-PrismCodexBeforeSwap $codex
        [IO.Directory]::Move($Plan.currentRoot, $Plan.backup);$backupMade = $true
        [IO.Directory]::Move((Get-PrismPayload $Plan), $Plan.currentRoot);$newMoved = $true
        [void](Start-PrismUpdated $Plan)
        Wait-PrismReady $Plan
        Write-PrismJournal $Plan 'complete' 'Prism 更新成功并已重新连接 Codex；旧版备份保留。'
    } catch {
        $message = $_.Exception.Message
        if ($backupMade) {
            if ($newMoved) {
                Stop-PrismFailedPayload $Plan
                [IO.Directory]::Move($Plan.currentRoot, (Join-Path $Plan.stage 'failed-version'))
            }
            [IO.Directory]::Move($Plan.backup, $Plan.currentRoot)
        }
        Write-PrismJournal $Plan 'rolled-back' $message
        if (-not (Test-PrismProcess $Plan.uiPid (Join-Path $Plan.currentRoot 'Prism.exe'))) { Start-PrismPrevious $Plan }
        throw $message
    }
}
if ($LibraryOnly) { return }
try {
    $plan = Read-PrismPlan $PlanPath
    switch ($Mode) {
        'Prepare' { Expand-PrismUpdate $plan }
        'Preflight' { Test-PrismPreflight $plan }
        'Apply' { Invoke-PrismUpdate $plan }
    }
    @{ ok=$true } | ConvertTo-Json -Compress
} catch {
    @{ ok=$false; message=$_.Exception.Message } | ConvertTo-Json -Compress
    exit 1
}
