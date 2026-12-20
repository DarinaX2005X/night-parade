# Gives the always-on shop your Overpay key, as a secret in your own Modal account.
#   powershell -ExecutionPolicy Bypass -File tools\connect-host.ps1 -Python <python that has the modal client>
# It reads the key you saved with "Save Overpay Key" and hands it over through standard input.
# Safe to run again, for example after you replaced the key.
[CmdletBinding()]
param(
    [string]$Python = 'python',
    [string]$KeyFile = (Join-Path $env:LOCALAPPDATA 'NightParade\overpay.dpapi')
)
$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath $KeyFile -PathType Leaf)) { throw 'No Overpay key is saved on this PC. Open "Save Overpay Key" in the tools folder first.' }

Write-Host ''
Write-Host 'This turns on live AI for the public Night Parade shop. It will:'
Write-Host '  - read the Overpay key you saved on this PC'
Write-Host '  - store it in your Modal account as a secret called "overpay"'
Write-Host 'The shop on Modal can then spend your Overpay credit, 10 dollars in total at most.'
Write-Host 'The key is not shown and not written to a file. Nothing else in your Modal account is touched.'
Write-Host 'To undo it, delete the secret "overpay" on modal.com or revoke the key at Overpay.'
Write-Host ''
if ((Read-Host 'Type YES to go on') -cne 'YES') { Write-Host 'Nothing was sent.'; return }

$info = New-Object Diagnostics.ProcessStartInfo
$info.FileName = $Python
$info.Arguments = '"' + (Join-Path $PSScriptRoot 'connect_host.py') + '"'
$info.UseShellExecute = $false
$info.RedirectStandardInput = $true
$process = [Diagnostics.Process]::Start($info)
$secret = ConvertTo-SecureString -String ([IO.File]::ReadAllText($KeyFile))
$handle = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
    $bytes = [Text.Encoding]::ASCII.GetBytes([Runtime.InteropServices.Marshal]::PtrToStringBSTR($handle))
    $process.StandardInput.BaseStream.Write($bytes, 0, $bytes.Length)
    $process.StandardInput.Close()
    [Array]::Clear($bytes, 0, $bytes.Length)
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($handle)
    $secret.Dispose()
}
if (-not $process.WaitForExit(90000)) { $process.Kill(); throw 'Modal did not answer. Run this again.' }
if ($process.ExitCode -ne 0) { throw 'The key was not stored.' }
Write-Host 'Done. You can close this window and tell Claude: connected.'
