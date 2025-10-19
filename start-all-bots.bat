@echo off
echo 🚀 [AMANDA BOT V3.2] Iniciando todos os bots...

cd /d "D:\SERVIDOR\Amandav3"

echo 📋 [AMANDA BOT V3.2] Encontrados 8 bots:
echo    - auth_bot1
echo    - auth_bot2
echo    - auth_bot3
echo    - auth_bot4
echo    - auth_bot5
echo    - auth_bot6
echo    - auth_bot7
echo    - auth_bot8
echo.

echo 🔌 [auth_bot1] Iniciando...
set WHATSAPP_AUTH_DIR=D:\LINK\chaves\auth_bot1
set BOT_ID=auth_bot1
set OWNER_NUMBER=5521967233931
set OWNER_NUMBERS=5521967233931
start "Amanda Bot 1" powershell -NoExit -Command "cd 'D:\SERVIDOR\Amandav3'; $env:WHATSAPP_AUTH_DIR='D:\LINK\chaves\auth_bot1'; $env:BOT_ID='auth_bot1'; $env:OWNER_NUMBER='5521967233931'; $env:OWNER_NUMBERS='5521967233931'; npm start"
timeout /t 3 /nobreak >nul

echo 🔌 [auth_bot2] Iniciando...
set WHATSAPP_AUTH_DIR=D:\LINK\chaves\auth_bot2
set BOT_ID=auth_bot2
set OWNER_NUMBER=5521967233931
set OWNER_NUMBERS=5521967233931
start "Amanda Bot 2" powershell -NoExit -Command "cd 'D:\SERVIDOR\Amandav3'; $env:WHATSAPP_AUTH_DIR='D:\LINK\chaves\auth_bot2'; $env:BOT_ID='auth_bot2'; $env:OWNER_NUMBER='5521967233931'; $env:OWNER_NUMBERS='5521967233931'; npm start"
timeout /t 3 /nobreak >nul

echo 🔌 [auth_bot3] Iniciando...
set WHATSAPP_AUTH_DIR=D:\LINK\chaves\auth_bot3
set BOT_ID=auth_bot3
set OWNER_NUMBER=5521967233931
set OWNER_NUMBERS=5521967233931
start "Amanda Bot 3" powershell -NoExit -Command "cd 'D:\SERVIDOR\Amandav3'; $env:WHATSAPP_AUTH_DIR='D:\LINK\chaves\auth_bot3'; $env:BOT_ID='auth_bot3'; $env:OWNER_NUMBER='5521967233931'; $env:OWNER_NUMBERS='5521967233931'; npm start"
timeout /t 3 /nobreak >nul

echo 🔌 [auth_bot4] Iniciando...
set WHATSAPP_AUTH_DIR=D:\LINK\chaves\auth_bot4
set BOT_ID=auth_bot4
set OWNER_NUMBER=5521967233931
set OWNER_NUMBERS=5521967233931
start "Amanda Bot 4" powershell -NoExit -Command "cd 'D:\SERVIDOR\Amandav3'; $env:WHATSAPP_AUTH_DIR='D:\LINK\chaves\auth_bot4'; $env:BOT_ID='auth_bot4'; $env:OWNER_NUMBER='5521967233931'; $env:OWNER_NUMBERS='5521967233931'; npm start"
timeout /t 3 /nobreak >nul

echo 🔌 [auth_bot5] Iniciando...
set WHATSAPP_AUTH_DIR=D:\LINK\chaves\auth_bot5
set BOT_ID=auth_bot5
set OWNER_NUMBER=5521967233931
set OWNER_NUMBERS=5521967233931
start "Amanda Bot 5" powershell -NoExit -Command "cd 'D:\SERVIDOR\Amandav3'; $env:WHATSAPP_AUTH_DIR='D:\LINK\chaves\auth_bot5'; $env:BOT_ID='auth_bot5'; $env:OWNER_NUMBER='5521967233931'; $env:OWNER_NUMBERS='5521967233931'; npm start"
timeout /t 3 /nobreak >nul

echo 🔌 [auth_bot6] Iniciando...
set WHATSAPP_AUTH_DIR=D:\LINK\chaves\auth_bot6
set BOT_ID=auth_bot6
set OWNER_NUMBER=5521967233931
set OWNER_NUMBERS=5521967233931
start "Amanda Bot 6" powershell -NoExit -Command "cd 'D:\SERVIDOR\Amandav3'; $env:WHATSAPP_AUTH_DIR='D:\LINK\chaves\auth_bot6'; $env:BOT_ID='auth_bot6'; $env:OWNER_NUMBER='5521967233931'; $env:OWNER_NUMBERS='5521967233931'; npm start"
timeout /t 3 /nobreak >nul

echo 🔌 [auth_bot7] Iniciando...
set WHATSAPP_AUTH_DIR=D:\LINK\chaves\auth_bot7
set BOT_ID=auth_bot7
set OWNER_NUMBER=5521967233931
set OWNER_NUMBERS=5521967233931
start "Amanda Bot 7" powershell -NoExit -Command "cd 'D:\SERVIDOR\Amandav3'; $env:WHATSAPP_AUTH_DIR='D:\LINK\chaves\auth_bot7'; $env:BOT_ID='auth_bot7'; $env:OWNER_NUMBER='5521967233931'; $env:OWNER_NUMBERS='5521967233931'; npm start"
timeout /t 3 /nobreak >nul

echo 🔌 [auth_bot8] Iniciando...
set WHATSAPP_AUTH_DIR=D:\LINK\chaves\auth_bot8
set BOT_ID=auth_bot8
set OWNER_NUMBER=5521967233931
set OWNER_NUMBERS=5521967233931
start "Amanda Bot 8" powershell -NoExit -Command "cd 'D:\SERVIDOR\Amandav3'; $env:WHATSAPP_AUTH_DIR='D:\LINK\chaves\auth_bot8'; $env:BOT_ID='auth_bot8'; $env:OWNER_NUMBER='5521967233931'; $env:OWNER_NUMBERS='5521967233931'; npm start"

echo.
echo 🎉 [AMANDA BOT V3.2] Todos os bots foram iniciados!
echo 📱 [AMANDA BOT V3.2] Verifique as janelas do PowerShell para os QR codes
echo 💡 [AMANDA BOT V3.2] Cada bot está rodando em sua própria janela
echo.
pause
