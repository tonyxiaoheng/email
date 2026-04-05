// 早晨邮件系统配置界面 - API服务器
const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');
const nodemailer = require('nodemailer');
const axios = require('axios');
const cron = require('node-cron');

class MorningMailAPIServer {
    constructor() {
        this.app = express();
        this.port = 3000;
        this.config = null;
        this.scheduler = null;
        this.isRunning = false;
        this.setupMiddleware();
        this.setupRoutes();
        this.loadConfig();
    }

    // 设置中间件
    setupMiddleware() {
        this.app.use(cors());
        this.app.use(express.json());
        this.app.use(express.static(path.join(__dirname)));
    }

    // 设置路由
    setupRoutes() {
        // 状态检查
        this.app.get('/api/status', (req, res) => {
            res.json({
                status: this.isRunning ? 'running' : 'online',
                timestamp: new Date().toISOString(),
                configLoaded: !!this.config
            });
        });

        // 保存配置
        this.app.post('/api/config/save', async (req, res) => {
            try {
                this.config = req.body;
                await this.saveConfigToFile();
                res.json({ success: true, message: '配置保存成功' });
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

        // 加载配置
        this.app.get('/api/config/load', (req, res) => {
            if (this.config) {
                res.json(this.config);
            } else {
                res.status(404).json({ error: '未找到配置' });
            }
        });

        // 测试邮件
        this.app.post('/api/test/email', async (req, res) => {
            try {
                const config = req.body;
                const result = await this.sendTestEmail(config);
                res.json({ success: true, message: result });
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

        // 测试API
        this.app.post('/api/test/api', async (req, res) => {
            try {
                const config = req.body;
                const results = await this.testAPIs(config);
                res.json({ 
                    success: true, 
                    message: 'API测试完成',
                    ...results
                });
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

        // 启动服务
        this.app.post('/api/service/start', async (req, res) => {
            try {
                this.config = req.body;
                await this.saveConfigToFile();
                await this.startScheduler();
                res.json({ success: true, message: '服务启动成功' });
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

        // 停止服务
        this.app.post('/api/service/stop', (req, res) => {
            try {
                this.stopScheduler();
                res.json({ success: true, message: '服务停止成功' });
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

        // 立即发送邮件
        this.app.post('/api/send-now', async (req, res) => {
            try {
                const config = req.body || this.config;
                if (!config) {
                    throw new Error('未找到配置');
                }
                
                await this.sendMorningEmail(config);
                res.json({ success: true, message: '邮件发送成功' });
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

        // 获取日志
        this.app.get('/api/logs', async (req, res) => {
            try {
                const logs = await this.getLogs();
                res.json({ logs });
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

        // 默认路由 - 提供HTML页面
        this.app.get('/', (req, res) => {
            res.sendFile(path.join(__dirname, 'index.html'));
        });
    }

    // 加载配置
    async loadConfig() {
        try {
            const configPath = path.join(__dirname, 'config.json');
            const data = await fs.readFile(configPath, 'utf8');
            this.config = JSON.parse(data);
            console.log('配置加载成功');
        } catch (error) {
            console.log('未找到配置文件，使用默认配置');
            this.config = this.getDefaultConfig();
        }
    }

    // 保存配置到文件
    async saveConfigToFile() {
        const configPath = path.join(__dirname, 'config.json');
        await fs.writeFile(configPath, JSON.stringify(this.config, null, 2));
        console.log('配置已保存到文件');
    }

    // 获取默认配置
    getDefaultConfig() {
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

    // 发送测试邮件
    async sendTestEmail(config) {
        const emailConfig = config.email;
        
        const transporter = nodemailer.createTransport({
            host: emailConfig.smtpHost,
            port: emailConfig.smtpPort,
            secure: emailConfig.smtpSecure,
            auth: {
                user: emailConfig.emailUser,
                pass: emailConfig.emailPass
            }
        });

        const mailOptions = {
            from: `"早晨邮件系统" <${emailConfig.emailUser}>`,
            to: emailConfig.recipientEmail,
            subject: '测试邮件 - 早晨邮件系统',
            text: '这是一封测试邮件，用于验证您的邮件配置是否正确。\n\n如果收到此邮件，说明您的邮件配置正确。',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #3498db;">测试邮件 - 早晨邮件系统</h2>
                    <p>这是一封测试邮件，用于验证您的邮件配置是否正确。</p>
                    <p>如果收到此邮件，说明您的邮件配置正确。</p>
                    <hr>
                    <p style="color: #666; font-size: 12px;">
                        发送时间: ${new Date().toLocaleString('zh-CN')}<br>
                        系统状态: 测试模式
                    </p>
                </div>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        return `测试邮件已发送到 ${emailConfig.recipientEmail}`;
    }

    // 测试API连接
    async testAPIs(config) {
        const apiConfig = config.api;
        const results = {};

        // 测试新闻API
        if (apiConfig.newsApiKey) {
            try {
                const response = await axios.get('https://newsapi.org/v2/top-headlines', {
                    params: {
                        country: 'us',
                        apiKey: apiConfig.newsApiKey,
                        pageSize: 1
                    },
                    timeout: 10000
                });
                results.news = {
                    status: 'success',
                    message: `新闻API连接成功，获取到 ${response.data.totalResults} 条新闻`
                };
            } catch (error) {
                results.news = {
                    status: 'error',
                    message: `新闻API连接失败: ${error.message}`
                };
            }
        } else {
            results.news = {
                status: 'warning',
                message: '未配置NewsAPI密钥'
            };
        }

        // 测试天气API
        if (apiConfig.weatherApiKey) {
            try {
                const response = await axios.get('https://api.openweathermap.org/data/2.5/weather', {
                    params: {
                        q: `${apiConfig.cityName},${apiConfig.countryCode}`,
                        appid: apiConfig.weatherApiKey,
                        units: 'metric'
                    },
                    timeout: 10000
                });
                results.weather = {
                    status: 'success',
                    message: `天气API连接成功，${apiConfig.cityName} 温度: ${response.data.main.temp}°C`
                };
            } catch (error) {
                results.weather = {
                    status: 'error',
                    message: `天气API连接失败: ${error.message}`
                };
            }
        } else {
            results.weather = {
                status: 'warning',
                message: '未配置OpenWeatherMap密钥'
            };
        }

        return results;
    }

    // 获取新闻数据
    async getNewsData(apiKey) {
        try {
            const response = await axios.get('https://newsapi.org/v2/top-headlines', {
                params: {
                    country: 'us',
                    apiKey: apiKey,
                    pageSize: 5
                },
                timeout: 10000
            });

            if (response.data.articles && response.data.articles.length > 0) {
                return response.data.articles.slice(0, 3).map(article => ({
                    title: article.title,
                    description: article.description || '无描述',
                    source: article.source.name,
                    url: article.url
                }));
            }
        } catch (error) {
            console.error('获取新闻数据失败:', error.message);
        }

        // 备用数据
        return [
            {
                title: '国际新闻摘要',
                description: '今日国际新闻要点汇总',
                source: '备用数据',
                url: '#'
            },
            {
                title: '科技发展动态',
                description: '最新科技新闻和趋势',
                source: '备用数据',
                url: '#'
            }
        ];
    }

    // 获取天气数据
    async getWeatherData(apiKey, cityName, countryCode) {
        try {
            const response = await axios.get('https://api.openweathermap.org/data/2.5/weather', {
                params: {
                    q: `${cityName},${countryCode}`,
                    appid: apiKey,
                    units: 'metric',
                    lang: 'zh_cn'
                },
                timeout: 10000
            });

            const weather = response.data;
            return {
                city: weather.name,
                country: weather.sys.country,
                temperature: Math.round(weather.main.temp),
                feelsLike: Math.round(weather.main.feels_like),
                humidity: weather.main.humidity,
                description: weather.weather[0].description,
                icon: weather.weather[0].icon
            };
        } catch (error) {
            console.error('获取天气数据失败:', error.message);
            
            // 备用数据
            return {
                city: cityName,
                country: countryCode,
                temperature: 22,
                feelsLike: 23,
                humidity: 65,
                description: '晴朗',
                icon: '01d'
            };
        }
    }

    // 发送早晨邮件
    async sendMorningEmail(config) {
        const emailConfig = config.email;
        const apiConfig = config.api;
        
        // 获取数据
        const news = await this.getNewsData(apiConfig.newsApiKey);
        const weather = await this.getWeatherData(apiConfig.weatherApiKey, apiConfig.cityName, apiConfig.countryCode);
        
        // 创建邮件内容
        const date = new Date();
        const formattedDate = date.toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long'
        });

        const newsHtml = news.map(item => `
            <div style="margin-bottom: 15px; padding-bottom: 15px; border-bottom: 1px solid #eee;">
                <h3 style="margin: 0 0 5px 0; color: #2c3e50;">${item.title}</h3>
                <p style="margin: 0 0 5px 0; color: #666;">${item.description}</p>
                <p style="margin: 0; font-size: 12px; color: #999;">来源: ${item.source}</p>
            </div>
        `).join('');

        const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
                    .header { background: linear-gradient(135deg, #3498db, #2c3e50); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                    .content { padding: 30px; background: #f9f9f9; }
                    .section { background: white; padding: 20px; margin-bottom: 20px; border-radius: 8px; box-shadow: 0 2px 5px rgba(0,0,0,0.1); }
                    .weather-info { display: flex; align-items: center; gap: 20px; }
                    .weather-icon { font-size: 48px; }
                    .news-item { border-left: 4px solid #3498db; padding-left: 15px; margin-bottom: 15px; }
                    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; border-top: 1px solid #eee; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1 style="margin: 0;">早晨简报</h1>
                    <p style="margin: 10px 0 0 0; opacity: 0.9;">${formattedDate}</p>
                </div>
                
                <div class="content">
                    <div class="section">
                        <h2 style="color: #3498db; margin-top: 0;">今日天气</h2>
                        <div class="weather-info">
                            <div class="weather-icon">☀️</div>
                            <div>
                                <h3 style="margin: 0;">${weather.city}, ${weather.country}</h3>
                                <p style="margin: 5px 0; font-size: 24px; font-weight: bold;">${weather.temperature}°C</p>
                                <p style="margin: 0;">${weather.description} | 体感: ${weather.feelsLike}°C | 湿度: ${weather.humidity}%</p>
                            </div>
                        </div>
                    </div>
                    
                    <div class="section">
                        <h2 style="color: #3498db;">国际新闻摘要</h2>
                        ${newsHtml}
                    </div>
                    
                    <div class="section">
                        <h2 style="color: #3498db;">今日提醒</h2>
                        <ul>
                            <li>记得补充水分，保持身体水分平衡</li>
                            <li>合理安排工作与休息时间</li>
                            <li>关注天气预报，合理安排出行</li>
                        </ul>
                    </div>
                </div>
                
                <div class="footer">
                    <p>此邮件由早晨邮件系统自动发送</p>
                    <p>如需取消订阅或修改设置，请访问配置界面</p>
                    <p>© ${date.getFullYear()} 早晨邮件系统</p>
                </div>
            </body>
            </html>
        `;

        // 发送邮件
        const transporter = nodemailer.createTransport({
            host: emailConfig.smtpHost,
            port: emailConfig.smtpPort,
            secure: emailConfig.smtpSecure,
            auth: {
                user: emailConfig.emailUser,
                pass: emailConfig.emailPass
            }
        });

        const mailOptions = {
            from: `"早晨邮件系统" <${emailConfig.emailUser}>`,
            to: emailConfig.recipientEmail,
            subject: `早晨简报 - ${formattedDate}`,
            html: htmlContent
        };

        await transporter.sendMail(mailOptions);
        console.log(`早晨邮件已发送到 ${emailConfig.recipientEmail}`);
    }

    // 启动定时任务
    async startScheduler() {
        if (this.scheduler) {
            this.scheduler.stop();
        }

        if (!this.config.schedule.enableScheduler) {
            console.log('定时任务未启用');
            return;
        }

        const cronExpression = this.config.schedule.cronExpression;
        
        this.scheduler = cron.schedule(cronExpression, async () => {
            console.log('执行定时邮件发送任务...');
            try {
                await this.sendMorningEmail(this.config);
                console.log('定时邮件发送成功');
            } catch (error) {
                console.error('定时邮件发送失败:', error.message);
            }
        }, {
            scheduled: true,
            timezone: this.config.schedule.timezone
        });

        this.isRunning = true;
        console.log(`定时任务已启动，表达式: ${cronExpression}，时区: ${this.config.schedule.timezone}`);
    }

    // 停止定时任务
    stopScheduler() {
        if (this.scheduler) {
            this.scheduler.stop();
            this.scheduler = null;
        }
        this.isRunning = false;
        console.log('定时任务已停止');
    }

    // 获取日志
    async getLogs() {
        try {
            const logPath = path.join(__dirname, 'server.log');
            const data = await fs.readFile(logPath, 'utf8');
            return data.split('\n').filter(line => line.trim()).slice(-50); // 返回最后50行
        } catch (error) {
            return ['暂无日志'];
        }
    }

    // 启动服务器
    start() {
        this.app.listen(this.port, () => {
            console.log(`早晨邮件系统API服务器运行在 http://localhost:${this.port}`);
            console.log(`配置界面访问: http://localhost:${this.port}`);
        });
    }
}

// 启动服务器
if (require.main === module) {
    const server = new MorningMailAPIServer();
    server.start();
}

module.exports = MorningMailAPIServer;