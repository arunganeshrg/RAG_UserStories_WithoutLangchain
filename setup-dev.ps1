# Development Environment Setup Script

Write-Host "Setting up User Stories Search System development environment..." -ForegroundColor Green

# Check Node.js version
$nodeVersion = node --version 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Error: Node.js is not installed. Please install Node.js 18 or higher." -ForegroundColor Red
    exit 1
}

Write-Host "Node.js version: $nodeVersion" -ForegroundColor Yellow

# Check npm version
$npmVersion = npm --version 2>$null
Write-Host "npm version: $npmVersion" -ForegroundColor Yellow

# Install dependencies
Write-Host "`nInstalling dependencies..." -ForegroundColor Green
npm install

if ($LASTEXITCODE -ne 0) {
    Write-Host "Error: Failed to install dependencies." -ForegroundColor Red
    exit 1
}

# Create logs directory
if (!(Test-Path "logs")) {
    New-Item -ItemType Directory -Path "logs"
    Write-Host "Created logs directory" -ForegroundColor Yellow
}

# Copy environment file if it doesn't exist
if (!(Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "Created .env file from .env.example" -ForegroundColor Yellow
    Write-Host "Please edit .env file with your API keys and database URL" -ForegroundColor Cyan
}

# Build CSS
Write-Host "`nBuilding CSS..." -ForegroundColor Green
npx tailwindcss -i ./public/css/input.css -o ./public/css/output.css --minify

if ($LASTEXITCODE -ne 0) {
    Write-Host "Warning: CSS build failed. Will try again during development." -ForegroundColor Yellow
}

# Check if required environment variables are set
Write-Host "`nChecking environment configuration..." -ForegroundColor Green

$envContent = Get-Content ".env" -Raw -ErrorAction SilentlyContinue
if ($envContent) {
    $requiredVars = @("MONGODB_URI", "MISTRAL_API_KEY", "GROQ_API_KEY")
    $missingVars = @()
    
    foreach ($var in $requiredVars) {
        if ($envContent -notmatch "$var=.+") {
            $missingVars += $var
        }
    }
    
    if ($missingVars.Count -gt 0) {
        Write-Host "Warning: The following environment variables need to be configured:" -ForegroundColor Yellow
        foreach ($var in $missingVars) {
            Write-Host "  - $var" -ForegroundColor Red
        }
        Write-Host "Please edit the .env file with your actual API keys and database URL" -ForegroundColor Cyan
    } else {
        Write-Host "Environment variables are configured" -ForegroundColor Green
    }
}

Write-Host "`nSetup complete!" -ForegroundColor Green
Write-Host "`nNext steps:" -ForegroundColor Cyan
Write-Host "1. Edit .env file with your API keys and database URL" -ForegroundColor White
Write-Host "2. Run 'npm run dev' to start the development server" -ForegroundColor White
Write-Host "3. Open http://localhost:3000 in your browser" -ForegroundColor White
Write-Host "`nAvailable commands:" -ForegroundColor Cyan
Write-Host "  npm run dev      - Start development server with auto-reload" -ForegroundColor White
Write-Host "  npm start        - Start production server" -ForegroundColor White
Write-Host "  npm test         - Run tests" -ForegroundColor White
Write-Host "  npm run build    - Build CSS" -ForegroundColor White
