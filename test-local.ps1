<#
.SYNOPSIS
  Kør VB Pige Akademi lokalt, før der deployes til Coolify.

.EXAMPLE
  .\test-local.ps1               # Dev: Vite + Express med hot reload -> http://localhost:5173
  .\test-local.ps1 -Docker       # Prod: byg og kør samme Docker-image som Coolify -> http://localhost:3000
  .\test-local.ps1 -SkipInstall  # Spring npm install over
#>
param(
  [switch]$Docker,
  [switch]$SkipInstall
)

Set-Location $PSScriptRoot

function Step($text) { Write-Host "`n==> $text" -ForegroundColor Cyan }
function Fail($text) { Write-Host "`nFEJL: $text" -ForegroundColor Red; exit 1 }

# --- .env -------------------------------------------------------------------
if (-not (Test-Path ".env")) { Fail ".env mangler. Kopiér .env.example til .env og udfyld den." }

$envVars = @{}
Get-Content ".env" | ForEach-Object {
  if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$') {
    $envVars[$matches[1]] = $matches[2].Trim('"')
  }
}
$dbUrl = $envVars["DATABASE_URL"]
if (-not $dbUrl) { Fail "DATABASE_URL er ikke sat i .env." }

# --- Sikkerhed: kun lokal database ------------------------------------------
if ($dbUrl -notmatch '@(localhost|127\.0\.0\.1)[:/]') {
  Fail "DATABASE_URL peger ikke på localhost. Testen kører kun mod en lokal database, så produktionsdata (Neon) ikke røres."
}

$port = 5432
if ($dbUrl -match '@[^:/]+:(\d+)') { $port = [int]$matches[1] }

Step "Tjekker at Postgres svarer på localhost:$port"
$pgOk = Test-NetConnection -ComputerName localhost -Port $port -InformationLevel Quiet -WarningAction SilentlyContinue
if (-not $pgOk) { Fail "Ingen Postgres på localhost:$port. Start den lokale database og prøv igen." }

# --- Pakker -----------------------------------------------------------------
if (-not $SkipInstall) {
  Step "Installerer pakker (server og client)"
  npm install
  if ($LASTEXITCODE -ne 0) { Fail "npm install fejlede." }
  npm install --prefix client
  if ($LASTEXITCODE -ne 0) { Fail "npm install i client fejlede." }
}

# --- Databaseskema ----------------------------------------------------------
Step "Opdaterer databaseskema (npm run migrate)"
npm run migrate
if ($LASTEXITCODE -ne 0) { Fail "Migrering fejlede." }

# --- Dev-tilstand -----------------------------------------------------------
if (-not $Docker) {
  Step "Starter dev-servere. Åbn http://localhost:5173  (Ctrl+C stopper)"
  npm run dev
  exit $LASTEXITCODE
}

# --- Docker-tilstand (som Coolify) ------------------------------------------
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { Fail "Docker er ikke installeret. Installer Docker Desktop." }
docker info 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) { Fail "Docker kører ikke. Start Docker Desktop og prøv igen." }

$image = "vbpigeakademi:local"
Step "Bygger Docker-image $image (samme Dockerfile som Coolify)"
docker build -t $image .
if ($LASTEXITCODE -ne 0) { Fail "docker build fejlede." }

# Inde i containeren er 'localhost' containeren selv, så databasen nås via host.docker.internal.
$containerDb = $dbUrl -replace '@(localhost|127\.0\.0\.1)', '@host.docker.internal'

Step "Starter containeren. Åbn http://localhost:3000  (Ctrl+C stopper)"
docker run --rm -it --name vbpigeakademi-local -p 3000:3000 `
  --env-file .env `
  -e NODE_ENV=production `
  -e PORT=3000 `
  -e "DATABASE_URL=$containerDb" `
  -e APP_BASE_URL=http://localhost:3000 `
  -e COOKIE_SECURE=false `
  $image
