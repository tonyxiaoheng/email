// 早晨邮件系统配置界面 - JavaScript功能

class MorningMailConfig {
    constructor() {
        this.apiBaseUrl = 'http://localhost:3000';
        this.config = this.loadDefaultConfig();
        this.init();
    }

    // 初始化
    init() {
        this.bindEvents();
        this.loadSavedConfig();
        this.checkServerStatus();
        this.updateLogLevelDisplay();
        this.showInitialHelp();
    }

    // 绑定事件
    bindEvents() {
        // 保存配置按钮
        document.getElementById('btn-save').addEventListener('click', () => this.saveConfig());
        
        // 仅保存到本地按钮
        document.getElementById('btn-save-local').addEventListener('click', () => this.saveToLocal());
        
        // 加载配置按钮
        document.getElementById('btn-load').addEventListener('click', () => this.loadConfig());
        
        // 测试邮件按钮
        document.getElementById('btn-test-email').addEventListener('click', () => this.testEmail());
        
        // 测试API按钮
        document.getElementById('btn-test-api').addEventListener('click', () => this.testAPI());
        
        // 启动服务按钮
        document.getElementById('btn-start').addEventListener('click', () => this.startService());
        
        // 停止服务按钮
        document.getElementById('btn-stop').addEventListener('click', () => this.stopService());
        
        // 导出配置按钮
        document.getElementById('btn-export').addEventListener('click', () => this.exportConfig());
        
        // 导入配置按钮
        document.getElementById('btn-import').addEventListener('click', () => this.importConfig());
        
        // 日志控制按钮
        document.getElementById('btn-clear-log').addEventListener('click', () => this.clearLog());
        document.getElementById('btn-copy-log').addEventListener('click', () => this.copyLog());
        document.getElementById('btn-refresh-log').addEventListener('click', () => this.refreshLog());
        
        // 日志级别选择
        document.getElementById('log-level-select').addEventListener('change', (e) => {
            this.updateLogLevelDisplay();
        });
        
        // 模态框关闭
        document.querySelector('.close').addEventListener('click', () => this.closeModal());
        document.getElementById('modal-cancel').addEventListener('click', () => this.closeModal());
        document.getElementById('modal-confirm').addEventListener('click', () => this.confirmModal());
        
        // 点击模态框外部关闭
        window.addEventListener('click', (e) => {
            const modal = document.getElementById('modal');
            if (e.target === modal) {
                this.closeModal();
            }
        });
    }

    // 加载默认配置
    loadDefaultConfig() {
        return {
            email: {
                smtpHost: 'smtp.163.com',
                smtpPort: 465,
                smtpSecure: true,
                emailUser: '',
                emailPass: '',
                recipientEmail: ''
            },
            api: {
                newsApiKey: '',
                weatherApiKey: '',
                cityName: 'Beijing',
                countryCode: 'CN'
            },
            schedule: {
                cronExpression: '0 7 * * *',
                timezone: 'Asia/Shanghai',
                enableScheduler: true
            },
            system: {
                apiPort: 3000,
                logLevel: 'info',
                enableFallback: true
            }
        };
    }

    // 从表单加载配置
    loadConfigFromForm() {
        return {
            email: {
                smtpHost: document.getElementById('smtp-host').value,
                smtpPort: parseInt(document.getElementById('smtp-port').value),
                smtpSecure: document.getElementById('smtp-secure').value === 'true',
                emailUser: document.getElementById('email-user').value,
                emailPass: document.getElementById('email-pass').value,
                recipientEmail: document.getElementById('recipient-email').value
            },
            api: {
                newsApiKey: document.getElementById('news-api-key').value,
                weatherApiKey: document.getElementById('weather-api-key').value,
                cityName: document.getElementById('city-name').value,
                countryCode: document.getElementById('country-code').value
            },
            schedule: {
                cronExpression: document.getElementById('cron-expression').value,
                timezone: document.getElementById('timezone').value,
                enableScheduler: document.getElementById('enable-scheduler').checked
            },
            system: {
                apiPort: parseInt(document.getElementById('api-port').value),
                logLevel: document.getElementById('log-level-select').value,
                enableFallback: document.getElementById('enable-fallback').checked
            }
        };
    }

    // 保存配置到表单
    saveConfigToForm(config) {
        // 邮件配置
        document.getElementById('smtp-host').value = config.email.smtpHost;
        document.getElementById('smtp-port').value = config.email.smtpPort;
        document.getElementById('smtp-secure').value = config.email.smtpSecure ? 'true' : 'false';
        document.getElementById('email-user').value = config.email.emailUser;
        document.getElementById('email-pass').value = config.email.emailPass;
        document.getElementById('recipient-email').value = config.email.recipientEmail;
        
        // API配置
        document.getElementById('news-api-key').value = config.api.newsApiKey;
        document.getElementById('weather-api-key').value = config.api.weatherApiKey;
        document.getElementById('city-name').value = config.api.cityName;
        document.getElementById('country-code').value = config.api.countryCode;
        
        // 定时任务配置
        document.getElementById('cron-expression').value = config.schedule.cronExpression;
        document.getElementById('timezone').value = config.schedule.timezone;
        document.getElementById('enable-scheduler').checked = config.schedule.enableScheduler;
        
        // 系统配置
        document.getElementById('api-port').value = config.system.apiPort;
        document.getElementById('log-level-select').value = config.system.logLevel;
        document.getElementById('enable-fallback').checked = config.system.enableFallback;
        
        // 更新API基础URL
        this.apiBaseUrl = `http://localhost:${config.system.apiPort}`;
    }

    // 保存配置（尝试保存到API，失败则保存到本地）
    async saveConfig() {
        try {
            const config = this.loadConfigFromForm();
            
            // 先尝试保存到API
            try {
                const response = await fetch(`${this.apiBaseUrl}/api/config/save`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(config),
                    timeout: 5000
                });
                
                if (response.ok) {
                    // 保存到localStorage
                    localStorage.setItem('morningMailConfig', JSON.stringify(config));
                    this.addLog('配置保存成功！', 'success');
                    this.showModal('保存成功', '配置已成功保存到本地存储和配置文件。');
                    this.config = config;
                    return;
                } else {
                    this.addLog('API保存失败，尝试保存到本地...', 'warning');
                }
            } catch (apiError) {
                this.addLog('API服务器连接失败，尝试保存到本地...', 'warning');
            }
            
            // 如果API保存失败，只保存到本地
            this.saveToLocalOnly(config);
            
        } catch (error) {
            this.addLog(`保存配置时出错: ${error.message}`, 'error');
            this.showModal('保存失败', `保存配置时出错: ${error.message}`);
        }
    }

    // 仅保存到本地
    saveToLocal() {
        const config = this.loadConfigFromForm();
        this.saveToLocalOnly(config);
    }

    // 仅保存到本地（内部方法）
    saveToLocalOnly(config) {
        try {
            localStorage.setItem('morningMailConfig', JSON.stringify(config));
            this.config = config;
            this.addLog('配置已保存到浏览器本地存储！', 'success');
            this.showModal('保存成功', '配置已成功保存到浏览器本地存储。');
            
            // 提示用户如何导入到API
            setTimeout(() => {
                this.addLog('提示：要使用完整功能，请启动API服务器后重新加载配置。', 'info');
            }, 1000);
        } catch (error) {
            this.addLog(`保存到本地时出错: ${error.message}`, 'error');
            this.showModal('保存失败', `保存到本地时出错: ${error.message}`);
        }
    }

    // 加载配置
    async loadConfig() {
        try {
            let config;
            
            // 尝试从API加载
            const response = await fetch(`${this.apiBaseUrl}/api/config/load`);
            if (response.ok) {
                config = await response.json();
                this.addLog('从API服务器加载配置成功！', 'success');
            } else {
                // 从localStorage加载
                const savedConfig = localStorage.getItem('morningMailConfig');
                if (savedConfig) {
                    config = JSON.parse(savedConfig);
                    this.addLog('从浏览器本地存储加载配置成功！', 'success');
                } else {
                    config = this.loadDefaultConfig();
                    this.addLog('使用默认配置', 'info');
                }
            }
            
            this.saveConfigToForm(config);
            this.config = config;
            
        } catch (error) {
            this.addLog(`加载配置时出错: ${error.message}`, 'error');
            this.showModal('加载失败', `加载配置时出错: ${error.message}`);
        }
    }

    // 加载已保存的配置
    loadSavedConfig() {
        const savedConfig = localStorage.getItem('morningMailConfig');
        if (savedConfig) {
            try {
                const config = JSON.parse(savedConfig);
                this.saveConfigToForm(config);
                this.config = config;
                this.addLog('已加载上次保存的配置', 'info');
            } catch (error) {
                this.addLog('加载保存的配置时出错，使用默认配置', 'warning');
            }
        }
    }

    // 测试邮件
    async testEmail() {
        try {
            this.addLog('正在发送测试邮件...', 'info');
            
            const response = await fetch(`${this.apiBaseUrl}/api/test/email`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(this.loadConfigFromForm())
            });
            
            if (response.ok) {
                const result = await response.json();
                this.addLog(`测试邮件发送成功: ${result.message}`, 'success');
                this.showModal('测试成功', '测试邮件已成功发送，请检查收件箱。');
            } else {
                const error = await response.json();
                this.addLog(`测试邮件发送失败: ${error.error}`, 'error');
                this.showModal('测试失败', `测试邮件发送失败: ${error.error}`);
            }
        } catch (error) {
            this.addLog(`测试邮件时出错: ${error.message}`, 'error');
            this.showModal('测试失败', `测试邮件时出错: ${error.message}`);
        }
    }

    // 测试API
    async testAPI() {
        try {
            this.addLog('正在测试API连接...', 'info');
            
            const response = await fetch(`${this.apiBaseUrl}/api/test/api`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(this.loadConfigFromForm())
            });
            
            if (response.ok) {
                const result = await response.json();
                this.addLog(`API测试成功: ${result.message}`, 'success');
                
                let modalContent = '<h3>API测试结果:</h3>';
                if (result.news) {
                    modalContent += `<p><strong>新闻API:</strong> ${result.news.status} - ${result.news.message}</p>`;
                }
                if (result.weather) {
                    modalContent += `<p><strong>天气API:</strong> ${result.weather.status} - ${result.weather.message}</p>`;
                }
                
                this.showModal('API测试成功', modalContent);
            } else {
                const error = await response.json();
                this.addLog(`API测试失败: ${error.error}`, 'error');
                this.showModal('API测试失败', `API测试失败: ${error.error}`);
            }
        } catch (error) {
            this.addLog(`测试API时出错: ${error.message}`, 'error');
            this.showModal('测试失败', `测试API时出错: ${error.message}`);
        }
    }

    // 启动服务
    async startService() {
        try {
            this.addLog('正在启动邮件服务...', 'info');
            
            const response = await fetch(`${this.apiBaseUrl}/api/service/start`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(this.loadConfigFromForm())
            });
            
            if (response.ok) {
                const result = await response.json();
                this.addLog(`服务启动成功: ${result.message}`, 'success');
                this.updateSystemStatus('running');
                this.showModal('服务启动', '早晨邮件服务已成功启动，将按照设定的时间发送邮件。');
            } else {
                const error = await response.json();
                this.addLog(`服务启动失败: ${error.error}`, 'error');
                this.showModal('启动失败', `服务启动失败: ${error.error}`);
            }
        } catch (error) {
            this.addLog(`启动服务时出错: ${error.message}`, 'error');
            this.showModal('启动失败', `启动服务时出错: ${error.message}`);
        }
    }

    // 停止服务
    async stopService() {
        try {
            this.addLog('正在停止邮件服务...', 'info');
            
            const response = await fetch(`${this.apiBaseUrl}/api/service/stop`, {
                method: 'POST'
            });
            
            if (response.ok) {
                const result = await response.json();
                this.addLog(`服务停止成功: ${result.message}`, 'success');
                this.updateSystemStatus('offline');
                this.showModal('服务停止', '早晨邮件服务已停止。');
            } else {
                const error = await response.json();
                this.addLog(`服务停止失败: ${error.error}`, 'error');
                this.showModal('停止失败', `服务停止失败: ${error.error}`);
            }
        } catch (error) {
            this.addLog(`停止服务时出错: ${error.message}`, 'error');
            this.showModal('停止失败', `停止服务时出错: ${error.message}`);
        }
    }

    // 导出配置
    exportConfig() {
        const config = this.loadConfigFromForm();
        const configStr = JSON.stringify(config, null, 2);
        const blob = new Blob([configStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = 'morning-mail-config.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.addLog('配置已导出为JSON文件', 'success');
        this.showModal('导出成功', '配置已成功导出为JSON文件。');
    }

    // 导入配置
    importConfig() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const config = JSON.parse(e.target.result);
                    this.saveConfigToForm(config);
                    this.addLog('配置导入成功！', 'success');
                    this.showModal('导入成功', '配置已成功导入，请点击"保存配置"按钮保存到系统。');
                } catch (error) {
                    this.addLog(`导入配置时出错: ${error.message}`, 'error');
                    this.showModal('导入失败', `导入配置时出错: ${error.message}`);
                }
            };
            reader.readAsText(file);
        };
        
        input.click();
    }

    // 检查服务器状态
    async checkServerStatus() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/api/status`);
            if (response.ok) {
                const status = await response.json();
                this.updateSystemStatus(status.status);
                document.getElementById('last-check').textContent = new Date().toLocaleTimeString();
            } else {
                this.updateSystemStatus('offline');
            }
        } catch (error) {
            this.updateSystemStatus('offline');
        }
        
        // 每30秒检查一次状态
        setTimeout(() => this.checkServerStatus(), 30000);
    }

    // 更新系统状态显示
    updateSystemStatus(status) {
        const statusElement = document.getElementById('system-status');
        statusElement.textContent = status === 'running' ? '运行中' : 
                                   status === 'online' ? '在线' : '离线';
        
        statusElement.className = 'status-badge ' + 
            (status === 'running' ? 'running' : 
             status === 'online' ? 'online' : 'offline');
    }

    // 更新日志级别显示
    updateLogLevelDisplay() {
        const logLevel = document.getElementById('log-level-select').value;
        document.getElementById('log-level').textContent = logLevel;
    }

    // 添加日志
    addLog(message, type = 'info') {
        const logOutput = document.getElementById('log-output');
        const logEntry = document.createElement('div');
        logEntry.className = `log-entry ${type}`;
        
        const timestamp = new Date().toLocaleTimeString();
        logEntry.textContent = `[${timestamp}] ${message}`;
        
        logOutput.appendChild(logEntry);
        logOutput.scrollTop = logOutput.scrollHeight;
        
        // 限制日志条目数量
        const maxEntries = 100;
        const entries = logOutput.querySelectorAll('.log-entry');
        if (entries.length > maxEntries) {
            for (let i = 0; i < entries.length - maxEntries; i++) {
                entries[i].remove();
            }
        }
    }

    // 清空日志
    clearLog() {
        const logOutput = document.getElementById('log-output');
        logOutput.innerHTML = '<div class="log-entry info">日志已清空</div>';
    }

    // 复制日志
    copyLog() {
        const logOutput = document.getElementById('log-output');
        const logText = Array.from(logOutput.querySelectorAll('.log-entry'))
            .map(entry => entry.textContent)
            .join('\n');
        
        navigator.clipboard.writeText(logText)
            .then(() => {
                this.addLog('日志已复制到剪贴板', 'success');
            })
            .catch(err => {
                this.addLog(`复制日志失败: ${err}`, 'error');
            });
    }

    // 刷新日志
    refreshLog() {
        this.addLog('手动刷新日志', 'info');
    }

    // 显示模态框
    showModal(title, content) {
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-body').innerHTML = content;
        document.getElementById('modal').style.display = 'block';
    }

    // 关闭模态框
    closeModal() {
        document.getElementById('modal').style.display = 'none';
    }

    // 确认模态框
    confirmModal() {
        this.closeModal();
    }

    // 显示初始帮助信息
    showInitialHelp() {
        // 检查API服务器是否运行
        this.checkAPIServer().then(isRunning => {
            if (!isRunning) {
                this.addLog('API服务器未运行，部分功能可能受限。', 'warning');
                this.addLog('请确保已启动API服务器，或使用"仅保存到本地"功能。', 'info');
            } else {
                this.addLog('API服务器运行正常，所有功能可用。', 'success');
            }
        });
    }

    // 检查API服务器是否运行
    async checkAPIServer() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/api/status`, {
                method: 'GET',
                timeout: 3000
            });
            return response.ok;
        } catch (error) {
            return false;
        }
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    window.morningMailConfig = new MorningMailConfig();
    
    // 添加初始日志
    window.morningMailConfig.addLog('早晨邮件系统配置界面已加载', 'info');
    window.morningMailConfig.addLog('请配置您的邮件和API设置', 'info');
    
    // 检查服务器状态
    setInterval(() => window.morningMailConfig.checkServerStatus(), 30000);
});