param(
    [Parameter(Mandatory = $true)]
    [string]$ImagePath,

    [string]$MimeType = "image/png"
)

if (-not (Test-Path -LiteralPath $ImagePath)) {
    Write-Error "No existe el archivo: $ImagePath"
    exit 1
}

$bytes = [System.IO.File]::ReadAllBytes((Resolve-Path -LiteralPath $ImagePath))
$base64 = [System.Convert]::ToBase64String($bytes)
$dataUrl = "data:$MimeType;base64,$base64"

Write-Output $dataUrl
