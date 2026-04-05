@echo off
chcp 65001 >nul
title 早晨邮件系统功能测试
color 0A

echo.
echo ========================================
echo       早晨邮件系统功能测试
echo ========================================
echo.

echo [测试1] 检查Node.js安装...
where node >nul 2>nul
if %errorlevel% equ 0 (
    echo [成功] Node.js已安装
    node --version
) else (
    echo [失败] Node.js未安装
    goto :error
)

echo.
echo [测试2] 检查依赖安装...
if exist "node_modules" (
    echo [成功] 依赖已安装
) else (
    echo [警告] 依赖未安装，正在安装...
    call npm install
    if %errorlevel% neq 0 (
        echo [失败] 依赖安装失败
        goto :error
    )
    echo [成功] 依赖安装完成
)

echo.
echo [测试3] 检查API服务器...
netstat -ano | findstr :3000 >nul
if %errorlevel% equ 0 (
    echo [成功] API服务器正在运行 (端口3000)
    echo [信息] 访问: http://localhost:3000
) else (
    echo [警告] API服务器未运行
    echo [提示] 要启动服务器，请运行: npm start
)

echo.
echo [测试4] 检查网页文件...
if exist "index.html" (
    echo [成功] 主页面文件存在
) else (
    echo [失败] 主页面文件不存在
    goto :error
)

if exist "style.css" (
    echo [成功] 样式文件存在
) else (
    echo [失败] 样式文件不存在
    goto :error
)

if exist "script.js" (
    echo [成功] 脚本文件存在
) else (
    echo [失败] 脚本文件不存在
    goto :error
)

echo.
echo [测试5] 检查配置文件...
if exist "package.json" (
    echo [成功] 配置文件存在
) else (
    echo [失败] 配置文件不存在
    goto :error
)

echo.
echo ========================================
echo       测试完成
echo ========================================
echo.
echo [总结] 所有基本检查通过！
echo.
echo [使用说明]
echo 1. 要启动完整服务，运行: npm start
echo 2. 然后访问: http://localhost:3000
echo 3. 或直接打开: index.html (功能受限)
echo.
pause
exit /b 0

:error
echo.
echo ========================================
echo       测试失败
echo ========================================
echo.
echo [错误] 系统配置有问题，请检查以上错误信息
echo.
pause
exit /b 1