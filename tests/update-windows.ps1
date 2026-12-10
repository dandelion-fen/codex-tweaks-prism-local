# Isolated update transaction regression. Never touches installed Codex/Prism.
param([string]$FixtureRoot)
$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot '..\standalone\update-windows.ps1') -LibraryOnly
$realProcessCheck=(Get-Item Function:Test-PrismProcess).ScriptBlock
$realCodexProcesses=(Get-Item Function:Get-PrismCodexProcesses).ScriptBlock
$realRestartCodex=(Get-Item Function:Restart-PrismCodexBeforeSwap).ScriptBlock
$realStartUpdated=(Get-Item Function:Start-PrismUpdated).ScriptBlock
if (-not $FixtureRoot) { $FixtureRoot=Join-Path ([IO.Path]::GetTempPath()) ('prism-update-worker-' + [Guid]::NewGuid().ToString()) }
$FixtureRoot=[IO.Path]::GetFullPath($FixtureRoot)
if (-not $FixtureRoot.StartsWith([IO.Path]::GetFullPath([IO.Path]::GetTempPath()), [StringComparison]::OrdinalIgnoreCase) -or
    ([IO.Path]::GetFileName($FixtureRoot)) -notmatch '^prism-update-worker-[a-f0-9-]{36}$') { throw 'Test root must be a dedicated temp fixture.' }
[void][IO.Directory]::CreateDirectory($FixtureRoot)
$script:failStart=$false;$script:restartCount=0;$script:restoreCount=0
function Get-PrismUpdatesRoot { return Join-Path $script:caseRoot 'updates' }
function Get-PrismCodexIdentity { return 'isolated-test-codex' }
function Test-PrismProcess { param($ProcessId,$Executable); return $false }
function Restart-PrismCodexBeforeSwap { param($Executable); if ($Executable -ne 'isolated-test-codex') { throw 'Unexpected identity' }; $script:restartCount++ }
function Start-PrismUpdated {
    param($Plan)
    if ($script:failStart) { throw 'Synthetic startup failure' }
    [IO.File]::WriteAllText($Plan.ack, (@{ version=$Plan.version;state='connected' } | ConvertTo-Json -Compress))
}
function Stop-PrismFailedPayload { param($Plan) }
function Start-PrismPrevious { param($Plan); $script:restoreCount++ }
function Assert-Test($Condition,[string]$Message) { if (-not $Condition) { throw $Message } }
function New-UpdateFixture([string]$Name, [string]$BadEntry='', [switch]$BadRuntime) {
    $script:caseRoot=Join-Path $FixtureRoot $Name
    $transaction=[Guid]::NewGuid().ToString();$directory=Join-Path (Get-PrismUpdatesRoot) $transaction
    [void][IO.Directory]::CreateDirectory($directory)
    $current=Join-Path $script:caseRoot 'installed';[void][IO.Directory]::CreateDirectory($current)
    [IO.File]::WriteAllText((Join-Path $current 'Prism.exe'), 'OLD-PRISM')
    [IO.File]::WriteAllText((Join-Path $current 'BUILD-INFO.json'), '{"version":"0.9.0-alpha.8"}')
    $version='0.9.0-alpha.9';$base='Prism-Standalone-'+$version+'-win-x64/'
    $archive=Join-Path $directory ($base.TrimEnd('/')+'.zip')
    $runtime=[Text.Encoding]::UTF8.GetBytes('ISOLATED-RUNTIME')
    $hasher=[Security.Cryptography.SHA256]::Create()
    try { $hash=([BitConverter]::ToString($hasher.ComputeHash($runtime))).Replace('-','').ToLowerInvariant() } finally { $hasher.Dispose() }
    if ($BadRuntime) { $hash='0'*64 }
    $files=@{ 'Prism.exe'='NEW-PRISM';'Prism.exe.config'='<?xml version="1.0"?><configuration><startup><supportedRuntime version="v4.0" sku=".NETFramework,Version=v4.8"/></startup></configuration>';'runtime/node.exe'='ISOLATED-RUNTIME';
      'app/host.cjs'='fixture';'app/renderer.js'='fixture';'app/renderer.css'='fixture';'app/connect-windows.ps1'='fixture';'app/update-windows.ps1'='fixture';
      'BUILD-INFO.json'=(@{version=$version;nodeSha256=$hash}|ConvertTo-Json -Compress) }
    $zip=[IO.Compression.ZipFile]::Open($archive,[IO.Compression.ZipArchiveMode]::Create)
    try {
      foreach($name in $files.Keys) {
        $entry=$zip.CreateEntry($base+$name);$stream=$entry.Open()
        try { $bytes=[Text.Encoding]::UTF8.GetBytes($files[$name]);$stream.Write($bytes,0,$bytes.Length) } finally { $stream.Dispose() }
      }
      if($BadEntry){$entry=$zip.CreateEntry($BadEntry);$entry.Open().Dispose()}
    } finally {$zip.Dispose()}
    $plan=@{schema=1;transaction=$transaction;currentRoot=$current;currentVersion='0.9.0-alpha.8';version=$version;
      uiPid=99999990;backendPid=99999991;archive=$archive;archiveSha256=(Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant();
      stage=(Join-Path $script:caseRoot ('.prism-stage-'+$transaction));backup=(Join-Path $script:caseRoot ('.prism-backup-'+$transaction));
      ack=(Join-Path $directory 'ready.json');journal=(Join-Path $directory 'result.json');restartCodex=$true}
    $filename=Join-Path $directory 'plan.json';[IO.File]::WriteAllText($filename,($plan|ConvertTo-Json))
    return Read-PrismPlan $filename
}
$plan=New-UpdateFixture 'success'
Expand-PrismUpdate $plan
Assert-Test ([IO.File]::ReadAllText((Join-Path $plan.currentRoot 'Prism.exe')) -eq 'OLD-PRISM') 'Prepare changed current program'
Invoke-PrismUpdate $plan
Assert-Test ([IO.File]::ReadAllText((Join-Path $plan.currentRoot 'Prism.exe')) -eq 'NEW-PRISM') 'New program not installed'
Assert-Test ([IO.File]::ReadAllText((Join-Path $plan.backup 'Prism.exe')) -eq 'OLD-PRISM') 'Backup was not retained'
Assert-Test (([IO.File]::ReadAllText($plan.journal)|ConvertFrom-Json).state -eq 'complete') 'Missing success journal'
Write-Output 'PASS isolated prepare, verified extraction, directory swap, ready handshake and preserved old backup'
$plan=New-UpdateFixture 'rollback';Expand-PrismUpdate $plan;$script:failStart=$true
try { Invoke-PrismUpdate $plan;throw 'Expected startup failure' } catch { Assert-Test ($_.Exception.Message -match 'Synthetic startup failure') 'Unexpected rollback failure' }
Assert-Test ([IO.File]::ReadAllText((Join-Path $plan.currentRoot 'Prism.exe')) -eq 'OLD-PRISM') 'Rollback lost current executable'
Assert-Test (([IO.File]::ReadAllText($plan.journal)|ConvertFrom-Json).state -eq 'rolled-back') 'Rollback state missing'
Assert-Test ($script:restoreCount -eq 1) 'Previous version was not restarted'
Write-Output 'PASS startup failure rolls back atomically and restarts previous version in the same path'
foreach($entry in @('Prism-Standalone-0.9.0-alpha.9-win-x64/../../escape','C:/escape',
  'Prism-Standalone-0.9.0-alpha.9-win-x64/app/../escape','Prism-Standalone-0.9.0-alpha.9-win-x64/Prism.exe')) {
  $plan=New-UpdateFixture ('invalid-'+[Guid]::NewGuid().ToString()) $entry
  $failed=$false;try{Expand-PrismUpdate $plan}catch{$failed=$true}
  Assert-Test $failed 'Unsafe archive unexpectedly accepted'
  Assert-Test (-not (Test-Path -LiteralPath $plan.backup)) 'Invalid archive modified installation'
}
$plan=New-UpdateFixture 'runtime-hash' -BadRuntime;$failed=$false;try{Expand-PrismUpdate $plan}catch{$failed=$true}
Assert-Test $failed 'Bad runtime hash accepted'
$plan=New-UpdateFixture 'archive-hash';$plan.archiveSha256='0'*64;$failed=$false;try{Expand-PrismUpdate $plan}catch{$failed=$true}
Assert-Test $failed 'Bad archive hash accepted'
Write-Output 'PASS traversal, absolute paths, duplicate entries, runtime/archive tampering are rejected before install'

# Exercise the real Windows process wait/stop/start paths with our own tiny PE
# executables. The installed Codex path is never selected by this harness.
$stubSource=Join-Path $FixtureRoot 'Stub.cs';$stubExe=Join-Path $FixtureRoot 'Stub.exe'
[IO.File]::WriteAllText($stubSource,@'
using System;using System.IO;using System.Threading;using System.Web.Script.Serialization;using System.Collections.Generic;
class Stub {
 [STAThread] static void Main(string[] args) {
  int exit=Array.IndexOf(args,"--exit-after");
  if(exit>=0){Thread.Sleep(Int32.Parse(args[exit+1]));return;}
  int ack=Array.IndexOf(args,"--update-ack");
  if(ack>=0){var serializer=new JavaScriptSerializer();var build=serializer.Deserialize<Dictionary<string,object>>(File.ReadAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"BUILD-INFO.json")));File.WriteAllText(args[ack+1],serializer.Serialize(new{version=(string)build["version"],state="connected"}));}
  Thread.Sleep(60000);
 }
}
'@)
$compiler=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
& $compiler /nologo /target:winexe /r:System.Web.Extensions.dll ('/out:'+$stubExe) $stubSource
if($LASTEXITCODE -ne 0){throw 'Fixture executable compilation failed'}
$plan=New-UpdateFixture 'real-process-handoff'
[IO.File]::Copy($stubExe,(Join-Path $plan.currentRoot 'Prism.exe'),$true)
$zip=[IO.Compression.ZipFile]::Open($plan.archive,[IO.Compression.ZipArchiveMode]::Update)
try {
  $entry=$zip.GetEntry('Prism-Standalone-'+$plan.version+'-win-x64/Prism.exe');$entry.Delete()
  [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$stubExe,('Prism-Standalone-'+$plan.version+'-win-x64/Prism.exe'))
}finally{$zip.Dispose()}
$plan.archiveSha256=(Get-FileHash -LiteralPath $plan.archive -Algorithm SHA256).Hash.ToLowerInvariant()
Expand-PrismUpdate $plan
$script:fixtureCodex=Join-Path $script:caseRoot 'ChatGPT.exe';[IO.File]::Copy($stubExe,$script:fixtureCodex)
function Get-PrismCodexIdentity { return $script:fixtureCodex }
Set-Item Function:Test-PrismProcess $realProcessCheck
Set-Item Function:Get-PrismCodexProcesses $realCodexProcesses
Set-Item Function:Restart-PrismCodexBeforeSwap $realRestartCodex
Set-Item Function:Start-PrismUpdated $realStartUpdated
$old=$null;$codexStub=$null
try{
  $old=Start-Process -FilePath (Join-Path $plan.currentRoot 'Prism.exe') -ArgumentList @('--exit-after','2200') -WindowStyle Hidden -PassThru
  $codexStub=Start-Process -FilePath $script:fixtureCodex -WindowStyle Hidden -PassThru
  $plan.uiPid=$old.Id
  Invoke-PrismUpdate $plan
  Assert-Test (-not (Get-Process -Id $codexStub.Id -ErrorAction SilentlyContinue)) 'Fixture Codex was not restarted'
  Assert-Test (([IO.File]::ReadAllText($plan.journal)|ConvertFrom-Json).state -eq 'complete') 'Real process update did not complete'
  Write-Output 'PASS real Windows process exit, exact-path Codex-stub stop, in-place executable swap and new-process ready handshake'
}finally{
  foreach($item in @(Get-CimInstance Win32_Process | Where-Object {
    $_.ExecutablePath -ieq (Join-Path $plan.currentRoot 'Prism.exe') -or $_.ExecutablePath -ieq $script:fixtureCodex -or
    $_.ExecutablePath -ieq (Join-Path $plan.backup 'Prism.exe')
  })){Stop-Process -Id $item.ProcessId -ErrorAction SilentlyContinue}
}
Write-Output ('Fixtures retained only under: '+$FixtureRoot)
