[CmdletBinding()]
param()

$ErrorActionPreference = "Stop"

$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot "..")).Path
$expectedBranch = "codex/windows-v2.0.5-development"
$expectedOrigin = "https://github.com/supart/fhl-image-studio.git"
$baselineRef = "release/windows-v2.0.4"
$baselineCommit = "f429b31a7360cd1561a1a3efc40c24a388053c06"

function Invoke-GitText {
  param([string[]]$Arguments)
  $result = & git -C $root @Arguments 2>&1 | Out-String
  if ($LASTEXITCODE -ne 0) {
    throw "git $($Arguments -join ' ') failed: $($result.Trim())"
  }
  return $result.Trim()
}

function Assert-Equal {
  param([string]$Name, [string]$Actual, [string]$Expected)
  if ($Actual -ne $Expected) {
    throw "$Name mismatch. Expected '$Expected', got '$Actual'."
  }
}

Set-Location $root

$gitRoot = Invoke-GitText @("rev-parse", "--show-toplevel")
Assert-Equal "Git root" ([IO.Path]::GetFullPath($gitRoot)) ([IO.Path]::GetFullPath($root))

$branch = Invoke-GitText @("branch", "--show-current")
Assert-Equal "Development branch" $branch $expectedBranch

$origin = Invoke-GitText @("remote", "get-url", "origin")
Assert-Equal "origin URL" $origin $expectedOrigin

$upstream = ""
try {
  $upstream = Invoke-GitText @("rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{upstream}")
} catch {
  $upstream = ""
}
if (-not [string]::IsNullOrWhiteSpace($upstream)) {
  throw "The V2.0.5 branch must not track an upstream branch. Found '$upstream'."
}

$pushUrl = ""
try {
  $pushUrl = Invoke-GitText @("config", "--get", "remote.origin.pushurl")
} catch {
  $pushUrl = ""
}
if (-not [string]::IsNullOrWhiteSpace($pushUrl)) {
  throw "remote.origin.pushurl is configured. Remove it before enabling the local-first workflow."
}

$head = Invoke-GitText @("rev-parse", "HEAD")
$baselineResolved = Invoke-GitText @("rev-parse", "$baselineRef^{commit}")
Assert-Equal "Baseline ref" $baselineResolved $baselineCommit
& git -C $root merge-base --is-ancestor $baselineCommit $head
if ($LASTEXITCODE -ne 0) {
  throw "Current HEAD $head is not based on the V2.0.4 release-result baseline $baselineCommit."
}

$manifest = Get-Content -Raw (Join-Path $root "product-version.json") | ConvertFrom-Json
if ([string]$manifest.version -ne "2.0.5" -or [string]$manifest.displayVersion -ne "V2.0.5" -or [string]$manifest.windowsTag -ne "windows-v2.0.5-release") {
  throw "product-version.json is not the V2.0.5 development manifest."
}

& node (Join-Path $root "scripts\sync-version-metadata.mjs") --check
if ($LASTEXITCODE -ne 0) {
  throw "Version metadata is not synchronized."
}

& git -C $root config core.hooksPath .githooks
& git -C $root config pull.ff only
& git -C $root config push.autoSetupRemote false
& git -C $root config commit.template .gitmessage.txt

$doctor = Join-Path $root "scripts\doctor.ps1"
& $doctor -Json
if ($LASTEXITCODE -ne 0) {
  throw "Development environment doctor reported failures."
}

Write-Output "V2.0.5 local development environment is ready."
Write-Output "Branch: $branch"
Write-Output "Baseline ancestor: $baselineCommit"
Write-Output "Hooks: .githooks"
Write-Output "No local or remote release tag was created."
Write-Output "Remote: origin retained for read-only reference; pushes require explicit authorization."
