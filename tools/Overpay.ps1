[CmdletBinding()]
param(
    [ValidateSet('Save','Status','Inspect','Probe','Compare','Serve')]
    [string]$Action = 'Status',
    [switch]$AllowLive
)
$ErrorActionPreference = 'Stop'
$folder = Join-Path $env:LOCALAPPDATA 'NightParade'
$path = Join-Path $folder 'overpay.dpapi'
$root = Split-Path -Parent $PSScriptRoot
if ($Action -eq 'Status') {
    if (Test-Path -LiteralPath $path -PathType Leaf) {
        Write-Output 'A protected Night Parade key exists for this Windows profile. It has not been validated.'
    } else { Write-Output 'No protected key has been saved.' }
    return
}
if ($Action -eq 'Save') {
    Write-Output 'Night Parade | Save an Overpay developer key on this PC'
    Write-Output 'Local storage only. No connection, account action or credit use.'
    if (Test-Path -LiteralPath $path) {
        if ((Read-Host 'Replace the existing local key? Type YES to replace it') -cne 'YES') { return }
    }
    $secret = Read-Host 'Paste the restricted developer key, then press Enter (hidden)' -AsSecureString
    try {
        if ($null -eq $secret -or $secret.Length -lt 8) { throw 'Key too short. No changes made.' }
        [void][IO.Directory]::CreateDirectory($folder)
        $protected = ConvertFrom-SecureString -SecureString $secret
        [IO.File]::WriteAllText($path, $protected, [Text.Encoding]::ASCII)
        Write-Output 'Saved for this Windows user. No credits spent. You can close this window.'
    } finally { if ($null -ne $secret) { $secret.Dispose() } }
    return
}
if ($Action -ne 'Inspect' -and -not $AllowLive) { throw 'Live mode requires explicit authorization. No request made.' }
if ($Action -eq 'Serve' -and ($env:NP_ZCASH_NETWORK -ne 'testnet' -or -not $env:NP_ZECD_COOKIE_FILE)) {
    throw 'A dedicated testnet wallet service is required for paid chapters.'
}
if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw 'Save a developer key first.' }
$secret = ConvertTo-SecureString -String ([IO.File]::ReadAllText($path))
$handle = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
$oldEnabled = $env:OVERPAY_ENABLED
$oldToken = $env:OVERPAY_TOKEN
try {
    $env:OVERPAY_TOKEN = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($handle)
    $env:OVERPAY_ENABLED = '1'
    if ($Action -eq 'Inspect') {
        & node (Join-Path $PSScriptRoot 'inspect.mjs')
    } elseif ($Action -eq 'Compare') {
        & node (Join-Path $PSScriptRoot 'compare.mjs') '--spend'
    } elseif ($Action -eq 'Probe') {
        & node (Join-Path $PSScriptRoot 'probe.mjs') '--one-order'
    } else {
        & node (Join-Path $root 'server.mjs')
    }
    if ($LASTEXITCODE -ne 0) { throw 'The operation did not complete. Verify order status before retrying.' }
} finally {
    $env:OVERPAY_TOKEN = $oldToken
    $env:OVERPAY_ENABLED = $oldEnabled
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($handle)
    $secret.Dispose()
}
