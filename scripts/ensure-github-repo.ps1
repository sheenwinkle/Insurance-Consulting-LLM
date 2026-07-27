$ErrorActionPreference = "Stop"

$credentialRequest = "protocol=https`nhost=github.com`n`n"
$credentialResponse = $credentialRequest | git credential fill
$credential = @{}

foreach ($line in $credentialResponse) {
  if ($line -match "^([^=]+)=(.*)$") {
    $credential[$matches[1]] = $matches[2]
  }
}

if (-not $credential.password) {
  throw "No GitHub token returned by Git Credential Manager. Complete GitHub browser login first."
}

$headers = @{
  Authorization = "Bearer $($credential.password)"
  Accept = "application/vnd.github+json"
  "X-GitHub-Api-Version" = "2022-11-28"
  "User-Agent" = "Codex-Deployment-Setup"
}

$user = Invoke-RestMethod -Uri "https://api.github.com/user" -Headers $headers
Write-Host "Authenticated GitHub user: $($user.login)"

$repoName = "Insurance-Consulting-LLM"

try {
  $repo = Invoke-RestMethod -Uri "https://api.github.com/repos/$($user.login)/$repoName" -Headers $headers
  Write-Host "Repository exists: $($repo.full_name)"
} catch {
  $statusCode = $_.Exception.Response.StatusCode.value__
  if ($statusCode -ne 404) {
    throw
  }

  Write-Host "Repository does not exist. Creating private repository: $repoName"
  $body = @{
    name = $repoName
    private = $true
    description = "Australian health insurance consulting LLM demo"
    auto_init = $false
  } | ConvertTo-Json

  $repo = Invoke-RestMethod -Method Post -Uri "https://api.github.com/user/repos" -Headers $headers -ContentType "application/json" -Body $body
  Write-Host "Repository created: $($repo.full_name)"
}
