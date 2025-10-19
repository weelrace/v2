# 🚀 AMANDA BOT V3.2 - INICIADOR DE TODOS OS BOTS
# Script PowerShell para iniciar todos os bots simultaneamente

Write-Host "🚀 [AMANDA BOT V3.2] Iniciando todos os bots..." -ForegroundColor Green
Write-Host ""

# Lista de todos os bots disponíveis
$bots = @(
    "auth_bot1",
    "auth_bot2", 
    "auth_bot3",
    "auth_bot4",
    "auth_bot5",
    "auth_bot6",
    "auth_bot7",
    "auth_bot8"
)

Write-Host "📋 [AMANDA BOT V3.2] Encontrados $($bots.Count) bots:" -ForegroundColor Cyan
foreach ($bot in $bots) {
    Write-Host "   - $bot" -ForegroundColor White
}
Write-Host ""

# Verificar se a pasta chaves existe
$chavesPath = "D:\LINK\chaves"
if (-not (Test-Path $chavesPath)) {
    Write-Host "❌ [AMANDA BOT V3.2] Pasta chaves não encontrada: $chavesPath" -ForegroundColor Red
    exit 1
}

Write-Host "✅ [AMANDA BOT V3.2] Pasta chaves encontrada: $chavesPath" -ForegroundColor Green
Write-Host ""

# Função para iniciar um bot
function Start-Bot {
    param($botId)
    
    Write-Host "🔌 [$botId] Iniciando bot..." -ForegroundColor Yellow
    
    $authDir = "D:\LINK\chaves\$botId"
    
    # Verificar se a pasta do bot existe
    if (-not (Test-Path $authDir)) {
        Write-Host "⚠️ [$botId] Pasta não encontrada: $authDir" -ForegroundColor Yellow
        return
    }
    
    # Configurar variáveis de ambiente
    $env:WHATSAPP_AUTH_DIR = $authDir
    $env:BOT_ID = $botId
    $env:OWNER_NUMBER = "5521967233931"
    $env:OWNER_NUMBERS = "5521967233931"
    
    Write-Host "🔑 [$botId] Credenciais: $authDir" -ForegroundColor Cyan
    Write-Host "🆔 [$botId] Bot ID: $botId" -ForegroundColor Cyan
    Write-Host "👤 [$botId] Owner: 5521967233931" -ForegroundColor Cyan
    
    # Iniciar o bot em background
    $job = Start-Job -ScriptBlock {
        param($botId, $authDir)
        
        $env:WHATSAPP_AUTH_DIR = $authDir
        $env:BOT_ID = $botId
        $env:OWNER_NUMBER = "5521967233931"
        $env:OWNER_NUMBERS = "5521967233931"
        
        Set-Location "D:\SERVIDOR\Amandav3"
        npm start
    } -ArgumentList $botId, $authDir
    
    Write-Host "✅ [$botId] Bot iniciado (Job ID: $($job.Id))" -ForegroundColor Green
    return $job
}

# Iniciar todos os bots
$jobs = @()
foreach ($bot in $bots) {
    $job = Start-Bot $bot
    if ($job) {
        $jobs += $job
    }
    
    # Aguardar um pouco entre cada inicialização
    Start-Sleep -Seconds 3
}

Write-Host ""
Write-Host "🎉 [AMANDA BOT V3.2] $($jobs.Count) bots iniciados!" -ForegroundColor Green
Write-Host "📱 [AMANDA BOT V3.2] Aguardando QR codes para escaneamento..." -ForegroundColor Cyan
Write-Host "💡 [AMANDA BOT V3.2] Pressione Ctrl+C para parar todos os bots" -ForegroundColor Yellow
Write-Host ""

# Monitorar os jobs
while ($jobs.Count -gt 0) {
    $runningJobs = @()
    
    foreach ($job in $jobs) {
        if ($job.State -eq "Running") {
            $runningJobs += $job
        } else {
            Write-Host "⚠️ [Job $($job.Id)] Bot finalizado" -ForegroundColor Yellow
            Remove-Job $job
        }
    }
    
    $jobs = $runningJobs
    
    if ($jobs.Count -gt 0) {
        Write-Host "📊 [AMANDA BOT V3.2] $($jobs.Count) bots rodando..." -ForegroundColor Cyan
        Start-Sleep -Seconds 10
    }
}

Write-Host "🛑 [AMANDA BOT V3.2] Todos os bots foram finalizados" -ForegroundColor Red
