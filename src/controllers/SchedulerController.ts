import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { schedulerService } from '../services/SchedulerService';

export const SchedulerController = {
  start: asyncHandler((req: Request, res: Response) => {
    schedulerService.start();
    res.json({
      success: true,
      message: '定时任务调度器已启动',
      tasks: schedulerService.getRunningTasks()
    });
  }),

  stop: asyncHandler((req: Request, res: Response) => {
    schedulerService.stop();
    res.json({
      success: true,
      message: '定时任务调度器已停止'
    });
  }),

  status: asyncHandler((req: Request, res: Response) => {
    res.json({
      success: true,
      data: {
        runningTasks: schedulerService.getRunningTasks(),
        taskCount: schedulerService.getRunningTasks().length
      }
    });
  }),

  triggerTask: asyncHandler(async (req: Request, res: Response) => {
    const { taskName } = req.body;
    if (!taskName) {
      return res.status(400).json({
        success: false,
        error: 'taskName is required'
      });
    }
    await schedulerService.triggerTask(taskName);
    res.json({
      success: true,
      message: `任务 ${taskName} 已手动执行`
    });
  }),

  getAvailableTasks: asyncHandler((req: Request, res: Response) => {
    res.json({
      success: true,
      data: {
        tasks: [
          { name: 'dailyLoveUpdate', description: '每日恩爱值更新（每日0点）' },
          { name: 'weeklyReport', description: '每周姻缘报告生成（每周一1点）' },
          { name: 'rankingUpdate', description: '排行榜更新（每10分钟）' },
          { name: 'weddingStatusCheck', description: '婚礼状态检查（每分钟）' }
        ]
      }
    });
  })
};
