@echo off
chcp 65001 >nul
title 早晨邮件系统配置界面 - 启动器
color 0A

echo.
echo ========================================
echo   早晨邮件系统配置界面启动器
echo ========================================
echo.

REM 检查Node.js是否安装
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] 未检测到Node.js安装！
    echo.
    echo 请先安装Node.js:
    echo 1. 访问 https://nodejs.org/
    echo 2. 下载并安装LTS版本
    echo 3. 重新运行此脚本
    echo.
    pause
    exit /b 1
)

echo [信息] 检测到Node.js版本:
node --version

REM 检查npm是否安装
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo [警告] 未检测到npm，尝试继续运行...
)

echo.
echo 请选择启动方式:
echo.
echo 1. 仅打开网页配置界面（不启动API服务器）
echo 2. 安装依赖并启动完整API服务器（推荐）
echo 3. 仅启动API服务器（已安装依赖）
echo 4. 退出
echo.

set /p choice="请输入选择 (1-4): "

if "%choice%"=="1" goto OPTION1
if "%choice%"=="2" goto OPTION2
if "%choice%"=="3" goto OPTION3
if "%choice%"=="4" goto OPTION4

echo [错误] 无效的选择！
pause
exit /b 1

:OPTION1
echo.
echo [信息] 正在打开网页配置界面...
start "" "index.html"
echo [完成] 网页配置界面已打开！
echo 注意：此模式下部分功能可能不可用，因为API服务器未运行。
pause
exit /b 0

:OPTION2
echo.
echo [信息] 正在安装依赖...
call npm install
if %errorlevel% neq 0 (
    echo [错误] 依赖安装失败！
    pause
    exit /b 1
)

echo [信息] 依赖安装完成，正在启动API服务器...
echo [信息] 服务器将运行在: http://localhost:3000
echo [信息] 按 Ctrl+C 停止服务器
echo.
call npm start
pause
exit /b 0

:OPTION3
echo.
echo [信息] 正在启动API服务器...
echo [信息] 服务器将运行在: http://localhost:3000
echo [信息] 按 Ctrl+C 停止服务器
echo.
call npm start
pause
exit /b 0

:OPTION4
echo.
echo [信息] 退出启动器
pause
exit /b 0