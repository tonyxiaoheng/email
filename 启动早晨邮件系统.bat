@echo off
REM 早晨邮件系统启动脚本 - 改进版
REM 解决编码和路径问题

REM 设置控制台编码为UTF-8
chcp 65001 >nul

REM 设置标题和颜色
title 早晨邮件系统 - 启动器
color 0A

echo.
echo ========================================
echo       早晨邮件系统启动器
echo ========================================
echo.

REM 检查当前目录
echo [信息] 当前目录: %cd%
echo.

REM 检查Node.js是否安装
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] 未检测到Node.js!
    echo.
    echo 请先安装Node.js:
    echo 1. 访问 https://nodejs.org/
    echo 2. 下载并安装LTS版本
    echo 3. 重新运行此脚本
    echo.
    pause
    exit /b 1
)

echo [信息] Node.js版本:
node --version
echo.

REM 检查npm是否安装
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo [警告] 未检测到npm，尝试继续运行...
    echo.
)

REM 显示菜单
:menu
echo.
echo 请选择操作:
echo.
echo 1. 启动完整服务（安装依赖 + 启动服务器）
echo 2. 仅启动服务器（已安装依赖）
echo 3. 仅打开网页界面
echo 4. 测试API连接
echo 5. 退出
echo.

set /p choice="请输入数字 (1-5): "

if "%choice%"=="1" goto START_FULL
if "%choice%"=="2" goto START_SERVER
if "%choice%"=="3" goto OPEN_WEB
if "%choice%"=="4" goto TEST_API
if "%choice%"=="5" goto EXIT

echo [错误] 无效的选择，请重新输入
goto menu

:START_FULL
echo.
echo [信息] 正在检查依赖...
if not exist "node_modules" (
    echo [信息] 依赖未安装，正在安装...
    call npm install
    if %errorlevel% neq 0 (
        echo [错误] 依赖安装失败！
        echo 请检查网络连接或手动运行: npm install
        pause
        goto menu
    )
    echo [完成] 依赖安装成功！
) else (
    echo [信息] 依赖已安装，跳过安装步骤
)

echo.
echo [信息] 正在启动早晨邮件系统...
echo [信息] 服务器将运行在: http://localhost:3000
echo [信息] 按 Ctrl+C 停止服务器
echo [提示] 浏览器将自动打开配置界面
echo.

REM 等待2秒后打开浏览器
timeout /t 2 /nobreak >nul
start "" "http://localhost:3000"

REM 启动服务器
call npm start
pause
goto menu

:START_SERVER
echo.
echo [信息] 正在检查依赖...
if not exist "node_modules" (
    echo [错误] 依赖未安装！
    echo 请先选择选项1安装依赖
    pause
    goto menu
)

echo.
echo [信息] 正在启动早晨邮件系统...
echo [信息] 服务器将运行在: http://localhost:3000
echo [信息] 按 Ctrl+C 停止服务器
echo.

call npm start
pause
goto menu

:OPEN_WEB
echo.
echo [信息] 正在打开网页配置界面...
echo [提示] 注意：此模式下部分功能可能不可用
echo [提示] 因为API服务器未运行
echo.

start "" "index.html"
echo [完成] 网页已打开！
pause
goto menu

:TEST_API
echo.
echo [信息] 正在测试API连接...
echo.

REM 检查端口3000是否被占用
netstat -ano | findstr :3000 >nul
if %errorlevel% equ 0 (
    echo [信息] 端口3000已被占用，API服务器可能正在运行
    echo [信息] 尝试访问: http://localhost:3000
    start "" "http://localhost:3000"
) else (
    echo [警告] 端口3000未被占用，API服务器未运行
    echo [提示] 请先启动API服务器（选项1或2）
)

echo.
pause
goto menu

:EXIT
echo.
echo [信息] 退出早晨邮件系统启动器
echo.
pause
exit /b 0