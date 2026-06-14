import { MarriageModel, IMarriage } from '../models/Marriage';
import { PlayerModel } from '../models/Player';
import { AppError } from '../middleware/errorHandler';
import { playerService } from './PlayerService';
import { generateDailyEvent } from '../utils/randomEvents';
import { config } from '../config';
import { DailyEventType, MarriageStatus } from '../types';

const COUPLE_SKILLS: Record<number, string> = {
  100: '心灵感应 - 感知配偶位置和状态',
  500: '双剑合璧 - 联合攻击技能，伤害提升50%',
  1000: '生死与共 - 为配偶承受致命伤害，CD 24小时',
  2000: '爱的守护 - 双人护盾，吸收10000点伤害',
  5000: '永恒之约 - 复活配偶并恢复50%生命，CD 72小时'
};

const COUPLE_DUNGEONS: Record<number, string> = {
  300: '镜花水月殿 - Lv.30 双人副本',
  800: '比翼双飞谷 - Lv.60 双人副本',
  1500: '天荒地老崖 - Lv.90 双人副本',
  3000: '海枯石烂窟 - Lv.120 传说双人副本'
};

export class MarriageService {
  async getMarriage(playerId: string): Promise<IMarriage> {
    const marriage = await MarriageModel.findOne({
      $or: [{ player1Id: playerId }, { player2Id: playerId }]
    })
      .populate('player1Id', 'name level')
      .populate('player2Id', 'name level')
      .populate('weddingId', 'style luxuryScore status weddingTime');

    if (!marriage) {
      throw new AppError('婚姻关系不存在', 404);
    }
    return marriage;
  }

  async getMarriageById(marriageId: string): Promise<IMarriage> {
    const marriage = await MarriageModel.findById(marriageId)
      .populate('player1Id', 'name level')
      .populate('player2Id', 'name level')
      .populate('weddingId', 'style luxuryScore status weddingTime');

    if (!marriage) {
      throw new AppError('婚姻关系不存在', 404);
    }
    return marriage;
  }

  async addLoveValue(marriageId: string, amount: number): Promise<IMarriage> {
    const marriage = await this.getMarriageById(marriageId);
    marriage.loveValue = Math.max(0, marriage.loveValue + amount);
    marriage.dailyLoveValue += amount > 0 ? amount : 0;

    this.checkSkillUnlocks(marriage);
    this.checkDungeonUnlocks(marriage);

    return await marriage.save();
  }

  private checkSkillUnlocks(marriage: IMarriage): void {
    for (const [threshold, skill] of Object.entries(COUPLE_SKILLS)) {
      const lv = parseInt(threshold);
      if (marriage.loveValue >= lv && !marriage.coupleSkills.includes(skill)) {
        marriage.coupleSkills.push(skill);
      }
    }
  }

  private checkDungeonUnlocks(marriage: IMarriage): void {
    for (const [threshold, dungeon] of Object.entries(COUPLE_DUNGEONS)) {
      const lv = parseInt(threshold);
      if (marriage.loveValue >= lv && !marriage.unlockedDungeons.includes(dungeon)) {
        marriage.unlockedDungeons.push(dungeon);
      }
    }
  }

  async processDailyUpdate(marriageId: string): Promise<{
    marriage: IMarriage;
    event: DailyEventType;
    effect: number;
    loveGained: number;
    newSkills: string[];
    newDungeons: string[];
  }> {
    const marriage = await this.getMarriageById(marriageId);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const lastUpdate = new Date(marriage.lastDailyUpdate);
    lastUpdate.setHours(0, 0, 0, 0);

    if (today.getTime() <= lastUpdate.getTime()) {
      throw new AppError('今日已更新', 400);
    }

    const { eventType: event, effect } = generateDailyEvent();
    const baseLove = config.marriage.baseDailyLoveValue;
    const loveGained = Math.max(0, baseLove + effect);

    const previousSkills = [...marriage.coupleSkills];
    const previousDungeons = [...marriage.unlockedDungeons];

    marriage.loveValue += loveGained;
    marriage.dailyLoveValue = loveGained;
    marriage.dailyEvent = event;
    marriage.dailyEventEffect = effect;
    marriage.lastDailyUpdate = new Date();

    this.checkSkillUnlocks(marriage);
    this.checkDungeonUnlocks(marriage);

    const newSkills = marriage.coupleSkills.filter(s => !previousSkills.includes(s));
    const newDungeons = marriage.unlockedDungeons.filter(d => !previousDungeons.includes(d));

    await marriage.save();

    return { marriage, event, effect, loveGained, newSkills, newDungeons };
  }

  async getDailyEventDescription(event: DailyEventType, effect: number): Promise<string> {
    const descriptions: Record<DailyEventType, string> = {
      [DailyEventType.NORMAL]: `今日恩爱如常，获得 ${Math.abs(effect)} 恩爱值`,
      [DailyEventType.SWEET_MOMENT]: `💕 甜蜜时刻！今天你们特别恩爱，额外获得 ${Math.abs(effect)} 恩爱值，任务收益提升20%`,
      [DailyEventType.COLD_WAR]: `💔 冷战中！你们产生了一些矛盾，恩爱值减少 ${Math.abs(effect)}，任务收益降低15%`
    };
    return descriptions[event];
  }

  async getTaskRewardMultiplier(marriageId: string): Promise<number> {
    const marriage = await this.getMarriageById(marriageId);

    switch (marriage.dailyEvent) {
      case DailyEventType.SWEET_MOMENT:
        return 1.2;
      case DailyEventType.COLD_WAR:
        return 0.85;
      default:
        return 1.0;
    }
  }

  async divorce(playerId: string, partnerId: string): Promise<void> {
    const marriage = await MarriageModel.findOne({
      $or: [
        { player1Id: playerId, player2Id: partnerId },
        { player1Id: partnerId, player2Id: playerId }
      ]
    });

    if (!marriage) {
      throw new AppError('婚姻关系不存在', 404);
    }

    await MarriageModel.deleteOne({ _id: marriage._id });

    await Promise.all([
      playerService.updateMarriageStatus(playerId, MarriageStatus.SINGLE),
      playerService.updateMarriageStatus(partnerId, MarriageStatus.SINGLE)
    ]);
  }

  async getCoupleSkills(marriageId: string): Promise<string[]> {
    const marriage = await this.getMarriageById(marriageId);
    return marriage.coupleSkills;
  }

  async getUnlockedDungeons(marriageId: string): Promise<string[]> {
    const marriage = await this.getMarriageById(marriageId);
    return marriage.unlockedDungeons;
  }

  async getAllMarriages(): Promise<IMarriage[]> {
    return await MarriageModel.find()
      .populate('player1Id', 'name level')
      .populate('player2Id', 'name level')
      .sort({ loveValue: -1 });
  }

  async getAvailableSkills(): Promise<Record<number, string>> {
    return COUPLE_SKILLS;
  }

  async getAvailableDungeons(): Promise<Record<number, string>> {
    return COUPLE_DUNGEONS;
  }

  getLoveValueMilestones(): number[] {
    return config.marriage.skillUnlockLoveValue;
  }
}

export const marriageService = new MarriageService();
