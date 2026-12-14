@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在开启诗屿，浏览器地址：http://127.0.0.1:4173
node server.cjs --open
pause
