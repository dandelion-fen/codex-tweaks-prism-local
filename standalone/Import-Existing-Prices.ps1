#Requires -Version 5.1
$ErrorActionPreference='Stop'
$prismPriceSource=Join-Path $env:LOCALAPPDATA 'CodexBar\model-pricing\models-dev-v1.json'
$prismPriceTarget=Join-Path $env:LOCALAPPDATA 'Prism for Codex\Standalone\pricing.json'
if (-not (Test-Path -LiteralPath $prismPriceSource -PathType Leaf)) { throw 'No existing local price catalog was found. Token statistics work without prices.' }
$prismCatalog=Get-Content -LiteralPath $prismPriceSource -Raw -Encoding UTF8 | ConvertFrom-Json
$prismRates=@{}
foreach ($prismModel in $prismCatalog.catalog.providers.openai.models.PSObject.Properties) {
    $prismCost=$prismModel.Value.cost
    if ($prismModel.Name -notmatch '^[A-Za-z0-9][A-Za-z0-9._:/+@-]{0,119}$') { continue }
    if ($null -eq $prismCost.input -or $null -eq $prismCost.output -or $null -eq $prismCost.cache_read) { continue }
    $prismRates[$prismModel.Name]=@{ input=[double]$prismCost.input; output=[double]$prismCost.output; cache_read=[double]$prismCost.cache_read }
}
if ($prismRates.Count -eq 0) { throw 'No compatible reference prices found.' }
[void][IO.Directory]::CreateDirectory((Split-Path $prismPriceTarget))
if (Test-Path -LiteralPath $prismPriceTarget) { Copy-Item -LiteralPath $prismPriceTarget -Destination ($prismPriceTarget+'.before-import-'+(Get-Date -Format yyyyMMddHHmmss)) }
$prismRatesJson=@{ version=1; models=$prismRates; basis='Imported local reference catalog, not provider billing' } | ConvertTo-Json -Depth 6
[IO.File]::WriteAllText($prismPriceTarget,$prismRatesJson,(New-Object Text.UTF8Encoding($false)))
Write-Output ('Imported '+$prismRates.Count+' model reference prices into Prism. No CodexBar process is required.')
