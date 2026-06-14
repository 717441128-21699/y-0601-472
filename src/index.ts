import express from 'express';
import cors from 'cors';
import { config } from './config';
import { connectDatabase, disconnectDatabase } from './config/database';
import { errorHandler, AppError } from './middleware/errorHandler';
import routes from './routes';
import { schedulerService } from './services/SchedulerService';

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api', routes);

app.get('/', (req, res) => {
  res.json({
    name: 'Magic Wedding System',
    version: '1.0.0',
    status: 'running',
    message: '欢迎来到魔法世界婚礼系统 API',
    docs: '/api'
  });
});

app.use((req, res, next) => {
  next(new AppError(`路由 ${req.originalUrl} 不存在`, 404));
});

app.use(errorHandler);

const startServer = async () => {
  try {
    await connectDatabase();

    const server = app.listen(config.port, () => {
      console.log(`\n🚀 服务器已启动`);
      console.log(`📡 地址: http://localhost:${config.port}`);
      console.log(`📚 API 文档: http://localhost:${config.port}/api`);
      console.log(`🌍 环境: ${config.env}\n`);
    });

    if (config.env !== 'test') {
      schedulerService.start();
    }

    const gracefulShutdown = async (signal: string) => {
      console.log(`\n${signal} 信号收到，正在优雅关闭...`);
      schedulerService.stop();
      server.close(async () => {
        await disconnectDatabase();
        console.log('✅ 服务器已关闭');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  } catch (error) {
    console.error('❌ 服务器启动失败:', error);
    process.exit(1);
  }
};

startServer();

export default app;
