param(
  [string]$CommitMessage = "Prepare production deployment"
)

$ErrorActionPreference = "Stop"

$repoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
Set-Location $repoRoot

Write-Host "Repository: $repoRoot"

if (Test-Path "backend/.env") {
  Write-Host "Removing backend/.env from Git tracking while keeping the local file..."
  git rm --cached backend/.env 2>$null
  if ($LASTEXITCODE -ne 0) {
    Write-Host "backend/.env may already be untracked; continuing."
  }
}

Write-Host "Checking for committed Gemini-looking secrets..."
$secretMatches = rg "AIza[0-9A-Za-z_-]{20,}" . -g "!backend/.env" -g "!node_modules" -g "!frontend/dist"
if ($LASTEXITCODE -eq 0) {
  Write-Host $secretMatches
  throw "Potential API key string found outside ignored local files. Review before committing."
}

Write-Host "Staging deployment changes..."
git add .dockerignore .gitignore Dockerfile render.yaml docs/DEPLOYMENT_RENDER.md backend/.env.example backend/src/config.js backend/src/index.js backend/src/services/googleStorage.js frontend/src/App.jsx
git add -u backend/.env

Write-Host "Current staged changes:"
git diff --cached --name-status

Write-Host "Creating commit..."
git commit -m $CommitMessage

Write-Host "Pushing to origin main..."
git push origin main

Write-Host "Done. Open Render and deploy using render.yaml."
