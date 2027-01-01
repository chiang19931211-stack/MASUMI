@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 委託網站後台伺服器 (localhost:3000)

powershell -NoProfile -Command "try { $c = New-Object System.Net.Sockets.TcpClient('127.0.0.1', 3000); $c.Close(); exit 0 } catch { exit 1 }"
if %errorlevel%==0 (
  echo 本機伺服器已在運作中，直接為你開啟後台...
  start "" "http://localhost:3000/admin.html"
  timeout /t 2 >nul
  exit /b 0
)

echo 正在啟動委託網站本機伺服器...
start "" /b cmd /c "timeout /t 2 >nul & start \"\" \"http://localhost:3000/admin.html\""
node server.js
echo.
echo 伺服器已停止運作。若遇到錯誤請截圖回報。
pause
