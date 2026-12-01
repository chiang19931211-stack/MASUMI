@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo   正在將最新作品與設定同步到 GitHub Pages...
echo.
git add -A
git diff --cached --quiet
if %errorlevel%==0 (
  echo   目前沒有新的變更需要同步。
  echo.
  pause
  exit /b 0
)
git commit -m "Update works and site data"
git push origin main
if %errorlevel%==0 (
  echo.
  echo   ✓ 同步成功！約 30~60 秒後線上網站會自動更新：
  echo     https://chiang19931211-stack.github.io/MASUMI/
  echo.
) else (
  echo.
  echo   ✕ 同步失敗，請確認網路連線或 GitHub 登入狀態。
  echo.
)
pause
