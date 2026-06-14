import cron from 'node-cron';
import { MarriageModel } from '../models/Marriage';
import { WeddingModel, IWedding } from '../models/Wedding';
import { generateDailyEvent } from '../utils/randomEvents';
import { config } from '../config';
import { rankingService } from './RankingService';
import { reportService } from './ReportService';
import { WeddingStatus } from '../types';

export class SchedulerService {
  private tasks: Map<string, cron.ScheduledTask> = new Map();
  private weddingTimers: Map<string, NodeJS.Timeout> = new Map();

  start(): void {
    console.log('⏰ 启动定时任务调度器...');

    this.tasks.set(
      'dailyLoveUpdate',
      cron.schedule('0 0 0 * * *', () => {
        console.log('📅 执行每日恩爱值更新任务');
        this.processDailyLoveValueUpdate();
      })
    );

    this.tasks.set(
      'weeklyReport',
      cron.schedule('0 0 1 * * 1', () => {
        console.log('📊 生成每周姻缘报告');
        this.generateWeeklyReport();
      })
    );

    this.tasks.set(
      'rankingUpdate',
      cron.schedule(`*/${config.ranking.updateIntervalMinutes} * * * *`, () => {
        console.log('🏆 更新排行榜数据');
        rankingService.updateAllRankings();
      })
    );

    this.tasks.set(
      'weddingStatusCheck',
      cron.schedule('* * * * *', () => {
        this.checkWeddingStatus();
      })
    );

    this.setupOngoingWeddingTimers();
    console.log('✅ 所有定时任务已启动');
  }

  stop(): void {
    console.log('🛑 停止定时任务调度器...');
    this.tasks.forEach(task => task.stop());
    this.tasks.clear();

    this.weddingTimers.forEach(timer => clearTimeout(timer));
    this.weddingTimers.clear();
    console.log('✅ 所有定时任务已停止');
  }

  private async processDailyLoveValueUpdate(): Promise<void> {
    try {
      const marriages = await MarriageModel.find();
      let updatedCount = 0;

      for (const marriage of marriages) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const lastUpdate = new Date(marriage.lastDailyUpdate);
        lastUpdate.setHours(0, 0, 0, 0);

        if (today.getTime() <= lastUpdate.getTime()) {
          continue;
        }

        const { eventType: event, effect } = generateDailyEvent();
        const baseLove = config.marriage.baseDailyLoveValue;
        const loveGained = Math.max(0, baseLove + effect);

        marriage.loveValue += loveGained;
        marriage.dailyLoveValue = loveGained;
        marriage.dailyEvent = event;
        marriage.dailyEventEffect = effect;
        marriage.lastDailyUpdate = new Date();

        const skillThresholds = config.marriage.skillUnlockLoveValue;
        for (const threshold of skillThresholds) {
          if (marriage.loveValue >= threshold) {
            const skill = this.getSkillByThreshold(threshold);
            if (skill && !marriage.coupleSkills.includes(skill)) {
              marriage.coupleSkills.push(skill);
            }
          }
        }

        const dungeonThresholds = config.marriage.dungeonUnlockLoveValue;
        for (const threshold of dungeonThresholds) {
          if (marriage.loveValue >= threshold) {
            const dungeon = this.getDungeonByThreshold(threshold);
            if (dungeon && !marriage.unlockedDungeons.includes(dungeon)) {
              marriage.unlockedDungeons.push(dungeon);
            }
          }
        }

        await marriage.save();
        updatedCount++;
      }

      console.log(`✅ 每日恩爱值更新完成，共更新 ${updatedCount} 对夫妻`);
    } catch (error) {
      console.error('❌ 每日恩爱值更新失败:', error);
    }
  }

  private getSkillByThreshold(threshold: number): string | null {
    const skills: Record<number, string> = {
      100: '心灵感应 - 感知配偶位置和状态',
      500: '双剑合璧 - 联合攻击技能，伤害提升50%',
      1000: '生死与共 - 为配偶承受致命伤害，CD 24小时',
      2000: '爱的守护 - 双人护盾，吸收10000点伤害',
      5000: '永恒之约 - 复活配偶并恢复50%生命，CD 72小时'
    };
    return skills[threshold] || null;
  }

  private getDungeonByThreshold(threshold: number): string | null {
    const dungeons: Record<number, string> = {
      300: '镜花水月殿 - Lv.30 双人副本',
      800: '比翼双飞谷 - Lv.60 双人副本',
      1500: '天荒地老崖 - Lv.90 双人副本',
      3000: '海枯石烂窟 - Lv.120 传说双人副本'
    };
    return dungeons[threshold] || null;
  }

  private async generateWeeklyReport(): Promise<void> {
    try {
      const report = await reportService.generateWeeklyReport();
      console.log(`✅ 每周姻缘报告已生成: ${report._id}`);

      try {
        const pdfPath = await reportService.saveReportPdf(report._id.toString());
        console.log(`📄 报告PDF已保存: ${pdfPath}`);
      } catch (pdfError) {
        console.error('❌ PDF生成失败，但报告数据已保存:', pdfError);
      }
    } catch (error) {
      console.error('❌ 每周报告生成失败:', error);
    }
  }

  private async checkWeddingStatus(): Promise<void> {
    try {
      const now = new Date();
      const plannedWeddings = await WeddingModel.find({
        status: WeddingStatus.PLANNED,
        weddingTime: { $lte: now }
      });

      for (const wedding of plannedWeddings) {
        wedding.status = WeddingStatus.ONGOING;
        await wedding.save();
        console.log(`💒 婚礼 ${wedding._id} 已自动开始`);
        this.scheduleWeddingCompletion(wedding);
      }
    } catch (error) {
      console.error('❌ 婚礼状态检查失败:', error);
    }
  }

  private async setupOngoingWeddingTimers(): Promise<void> {
    try {
      const ongoingWeddings = await WeddingModel.find({
        status: WeddingStatus.ONGOING
      });

      for (const wedding of ongoingWeddings) {
        this.scheduleWeddingCompletion(wedding);
      }

      console.log(`✅ 已为 ${ongoingWeddings.length} 场进行中的婚礼设置计时器`);
    } catch (error) {
      console.error('❌ 设置进行中婚礼计时器失败:', error);
    }
  }

  scheduleWeddingCompletion(wedding: IWedding): void {
    const existingTimer = this.weddingTimers.get(wedding._id.toString());
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    const weddingDuration = 2 * 60 * 60 * 1000;
    const now = new Date().getTime();
    const weddingEndTime = new Date(wedding.weddingTime).getTime() + weddingDuration;
    const delay = Math.max(0, weddingEndTime - now);

    const timer = setTimeout(async () => {
      try {
        const currentWedding = await WeddingModel.findById(wedding._id);
        if (currentWedding && currentWedding.status === WeddingStatus.ONGOING) {
          currentWedding.status = WeddingStatus.COMPLETED;
          await currentWedding.save();
          console.log(`💒 婚礼 ${wedding._id} 已自动完成`);
        }
      } catch (error) {
        console.error(`❌ 婚礼 ${wedding._id} 自动完成失败:`, error);
      } finally {
        this.weddingTimers.delete(wedding._id.toString());
      }
    }, delay);

    this.weddingTimers.set(wedding._id.toString(), timer);
  }

  getRunningTasks(): string[] {
    return Array.from(this.tasks.keys());
  }

  async triggerTask(taskName: string): Promise<void> {
    switch (taskName) {
      case 'dailyLoveUpdate':
        await this.processDailyLoveValueUpdate();
        break;
      case 'weeklyReport':
        await this.generateWeeklyReport();
        break;
      case 'rankingUpdate':
        await rankingService.updateAllRankings();
        break;
      case 'weddingStatusCheck':
        await this.checkWeddingStatus();
        break;
      default:
        throw new Error(`未知的任务: ${taskName}`);
    }
  }
}

export const schedulerService = new SchedulerService();
