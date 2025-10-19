# 🚀 AMANDA BOT V3.2 - INICIADOR DIRETO

Write-Host "🚀 [AMANDA BOT V3.2] Iniciando todos os bots..." -ForegroundColor Green

# Mudar para o diretório do projeto
Set-Location "D:\SERVIDOR\Amandav3"

# Lista de bots
$bots = @("auth_bot1", "auth_bot2", "auth_bot3", "auth_bot4", "auth_bot5", "auth_bot6", "auth_bot7", "auth_bot8")

Write-Host "📋 [AMANDA BOT V3.2] Encontrados $($bots.Count) bots:" -ForegroundColor Cyan
foreach ($bot in $bots) {
    Write-Host "   - $bot" -ForegroundColor White
}
Write-Host ""

# Iniciar cada bot
foreach ($bot in $bots) {
    Write-Host "🔌 [$bot] Iniciando..." -ForegroundColor Yellow
    
    # Configurar variáveis de ambiente
    $env:WHATSAPP_AUTH_DIR = "D:\LINK\chaves\$bot"
    $env:BOT_ID = $bot
    $env:OWNER_NUMBER = "5521967233931"
    $env:OWNER_NUMBERS = "5521967233931"
    
    Write-Host "🔑 [$bot] Credenciais: D:\LINK\chaves\$bot" -ForegroundColor Cyan
    Write-Host "🆔 [$bot] Bot ID: $bot" -ForegroundColor Cyan
    Write-Host "👤 [$bot] Owner: 5521967233931" -ForegroundColor Cyan
    
    # Iniciar o bot em nova janela
    $command = "cd 'D:\SERVIDOR\Amandav3'; `$env:WHATSAPP_AUTH_DIR='D:\LINK\chaves\$bot'; `$env:BOT_ID='$bot'; `$env:OWNER_NUMBER='5521967233931'; `$env:OWNER_NUMBERS='5521967233931'; npm start"
    
    Start-Process powershell -ArgumentList "-NoExit", "-Command", $command
    
    Write-Host "✅ [$bot] Bot iniciado em nova janela" -ForegroundColor Green
    Write-Host ""
    
    # Aguardar um pouco entre cada inicialização
    Start-Sleep -Seconds 5
}

Write-Host "🎉 [AMANDA BOT V3.2] Todos os bots foram iniciados!" -ForegroundColor Green
Write-Host "📱 [AMANDA BOT V3.2] Verifique as janelas do PowerShell para os QR codes" -ForegroundColor Cyan
Write-Host "💡 [AMANDA BOT V3.2] Cada bot está rodando em sua própria janela" -ForegroundColor Yellow
