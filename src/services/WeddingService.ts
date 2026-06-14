import { WeddingModel, IWedding } from '../models/Wedding';
import { MarriageModel } from '../models/Marriage';
import { PlayerModel } from '../models/Player';
import { AppError } from '../middleware/errorHandler';
import { playerService } from './PlayerService';
import { marriageService } from './MarriageService';
import { config } from '../config';
import {
  WeddingStyle,
  WeddingStatus,
  WeddingDecoration,
  GuestGift
} from '../types';

const AVAILABLE_DECORATIONS: WeddingDecoration[] = [
  { decorationId: 'd1', name: '玫瑰花海', category: 'floral', luxuryBonus: 15, cost: 500 },
  { decorationId: 'd2', name: '水晶吊灯', category: 'lighting', luxuryBonus: 25, cost: 1000 },
  { decorationId: 'd3', name: '魔法地毯', category: 'floor', luxuryBonus: 20, cost: 800 },
  { decorationId: 'd4', name: '精灵乐队', category: 'entertainment', luxuryBonus: 30, cost: 1500 },
  { decorationId: 'd5', name: '烟花秀', category: 'fireworks', luxuryBonus: 35, cost: 2000 },
  { decorationId: 'd6', name: '龙凤烛台', category: 'traditional', luxuryBonus: 18, cost: 600 },
  { decorationId: 'd7', name: '爱心拱门', category: 'arch', luxuryBonus: 22, cost: 900 },
  { decorationId: 'd8', name: '梦幻喷泉', category: 'water', luxuryBonus: 28, cost: 1200 },
  { decorationId: 'd9', name: '凤凰雕像', category: 'statue', luxuryBonus: 40, cost: 3000 },
  { decorationId: 'd10', name: '星空幕布', category: 'ceiling', luxuryBonus: 32, cost: 1800 }
];

const GIFT_TYPES = ['gold', 'gem', 'flower', 'scroll', 'artifact'];

export class WeddingService {
  async createWedding(
    playerId: string,
    style: WeddingStyle,
    decorationIds: string[],
    weddingTimestamp?: number
  ): Promise<IWedding> {
    const marriage = await marriageService.getMarriage(playerId);

    if (marriage.weddingId) {
      throw new AppError('已举办过婚礼，无法重复举办', 400);
    }

    const existingWedding = await WeddingModel.findOne({
      coupleId: marriage._id,
      status: { $in: [WeddingStatus.PLANNED, WeddingStatus.ONGOING] }
    });

    if (existingWedding) {
      throw new AppError('已有待举办或进行中的婚礼', 409);
    }

    const decorations = decorationIds
      .map(id => AVAILABLE_DECORATIONS.find(d => d.decorationId === id))
      .filter((d): d is WeddingDecoration => d !== undefined);

    const baseLuxury = config.wedding.styleBaseLuxury[style] || 50;
    const decorationLuxury = decorations.reduce((sum, d) => sum + d.luxuryBonus, 0);
    const totalCost = decorations.reduce((sum, d) => sum + d.cost, 0);

    let luxuryScore = baseLuxury + decorationLuxury;

    const player = await playerService.getPlayer(playerId);
    if (player.guildId) {
      luxuryScore = this.applyGuildLuxuryBonus(luxuryScore, player.guildId.toString());
    }

    const now = new Date();
    const weddingTime = weddingTimestamp
      ? new Date(weddingTimestamp)
      : new Date(now.getTime() + config.wedding.countdownSeconds * 1000);

    const wedding = new WeddingModel({
      coupleId: marriage._id,
      player1Id: marriage.player1Id,
      player2Id: marriage.player2Id,
      style,
      decorations,
      luxuryScore,
      guestGifts: [],
      totalGifts: 0,
      blessingPoints: 0,
      interactions: [],
      countdownStart: now,
      weddingTime,
      status: WeddingStatus.PLANNED,
      serverAnnounced: false,
      guildId: player.guildId
    });

    const saved = await wedding.save();

    await MarriageModel.updateOne(
      { _id: marriage._id },
      { weddingId: saved._id }
    );

    return saved;
  }

  private applyGuildLuxuryBonus(luxuryScore: number, guildId: string): number {
    return luxuryScore;
  }

  async getWedding(weddingId: string): Promise<IWedding> {
    const wedding = await WeddingModel.findById(weddingId)
      .populate('player1Id', 'name level')
      .populate('player2Id', 'name level')
      .populate('guildId', 'name');

    if (!wedding) {
      throw new AppError('婚礼不存在', 404);
    }
    return wedding;
  }

  async getWeddingByCouple(coupleId: string): Promise<IWedding | null> {
    return await WeddingModel.findOne({ coupleId })
      .populate('player1Id', 'name level')
      .populate('player2Id', 'name level');
  }

  async getWeddingByPlayer(playerId: string): Promise<IWedding | null> {
    return await WeddingModel.findOne({
      $or: [{ player1Id: playerId }, { player2Id: playerId }],
      status: { $in: [WeddingStatus.PLANNED, WeddingStatus.ONGOING, WeddingStatus.COMPLETED] }
    })
      .populate('player1Id', 'name level')
      .populate('player2Id', 'name level');
  }

  async startWedding(weddingId: string, playerId: string): Promise<IWedding> {
    const wedding = await this.getWedding(weddingId);

    if (
      wedding.player1Id.toString() !== playerId &&
      wedding.player2Id.toString() !== playerId
    ) {
      throw new AppError('只有新郎新娘可以开始婚礼', 403);
    }

    if (wedding.status !== WeddingStatus.PLANNED) {
      throw new AppError('婚礼状态不正确', 400);
    }

    wedding.status = WeddingStatus.ONGOING;
    return await wedding.save();
  }

  async completeWedding(weddingId: string): Promise<IWedding> {
    const wedding = await this.getWedding(weddingId);

    if (wedding.status !== WeddingStatus.ONGOING && wedding.status !== WeddingStatus.PLANNED) {
      throw new AppError('婚礼状态不正确', 400);
    }

    wedding.status = WeddingStatus.COMPLETED;
    return await wedding.save();
  }

  async cancelWedding(weddingId: string, playerId: string): Promise<IWedding> {
    const wedding = await this.getWedding(weddingId);

    if (
      wedding.player1Id.toString() !== playerId &&
      wedding.player2Id.toString() !== playerId
    ) {
      throw new AppError('只有新郎新娘可以取消婚礼', 403);
    }

    if (wedding.status !== WeddingStatus.PLANNED) {
      throw new AppError('只能取消待举办的婚礼', 400);
    }

    wedding.status = WeddingStatus.CANCELLED;
    return await wedding.save();
  }

  async sendGift(
    weddingId: string,
    guestId: string,
    giftType?: string
  ): Promise<GuestGift> {
    const wedding = await this.getWedding(weddingId);

    if (wedding.status === WeddingStatus.CANCELLED || wedding.status === WeddingStatus.COMPLETED) {
      throw new AppError('婚礼已结束或取消', 400);
    }

    if (
      wedding.player1Id.toString() === guestId ||
      wedding.player2Id.toString() === guestId
    ) {
      throw new AppError('新郎新娘不能给自己送礼', 400);
    }

    const guest = await playerService.getPlayer(guestId);
    const type = giftType || GIFT_TYPES[Math.floor(Math.random() * GIFT_TYPES.length)];
    const giftValue = config.wedding.baseGiftValue * (Math.floor(Math.random() * 5) + 1);

    const gift: GuestGift = {
      guestId,
      guestName: guest.name,
      giftType: type,
      giftValue,
      giftedAt: new Date()
    };

    wedding.guestGifts.push(gift);
    wedding.totalGifts += giftValue;
    wedding.blessingPoints += config.wedding.blessingPerInteraction;

    await wedding.save();
    return gift;
  }

  async interact(
    weddingId: string,
    playerId: string,
    action: 'bless' | 'cheer' | 'fireworks' | 'dance'
  ): Promise<{ points: number; action: string }> {
    const wedding = await this.getWedding(weddingId);

    if (wedding.status !== WeddingStatus.ONGOING) {
      throw new AppError('婚礼未进行中', 400);
    }

    const player = await playerService.getPlayer(playerId);

    const pointMap: Record<string, number> = {
      bless: 5,
      cheer: 8,
      fireworks: 15,
      dance: 10
    };

    const points = pointMap[action] || 5;

    wedding.interactions.push({
      playerId,
      playerName: player.name,
      action,
      points,
      timestamp: new Date()
    });

    wedding.blessingPoints += points;

    await wedding.save();
    return { points, action };
  }

  async announceWedding(weddingId: string): Promise<{ message: string; wedding: IWedding }> {
    const wedding = await this.getWedding(weddingId);

    if (wedding.serverAnnounced) {
      throw new AppError('婚礼已公告', 400);
    }

    const p1 = wedding.player1Id as any;
    const p2 = wedding.player2Id as any;

    const message = `🎉【全服公告】恭喜 ${p1.name} 与 ${p2.name} 喜结良缘！婚礼将在 ${wedding.weddingTime.toLocaleString()} 隆重举行，诚邀全服道友莅临观礼，送上祝福！豪华度：${wedding.luxuryScore}`;

    wedding.serverAnnounced = true;
    await wedding.save();

    return { message, wedding };
  }

  async getRealTimeStats(weddingId: string): Promise<{
    blessingPoints: number;
    totalGifts: number;
    guestCount: number;
    interactionCount: number;
    luxuryScore: number;
    timeRemaining: number;
    status: WeddingStatus;
  }> {
    const wedding = await this.getWedding(weddingId);

    const now = new Date().getTime();
    const weddingTime = new Date(wedding.weddingTime).getTime();
    const timeRemaining = Math.max(0, weddingTime - now);

    const uniqueGuests = new Set(wedding.guestGifts.map(g => g.guestId.toString()));

    return {
      blessingPoints: wedding.blessingPoints,
      totalGifts: wedding.totalGifts,
      guestCount: uniqueGuests.size,
      interactionCount: wedding.interactions.length,
      luxuryScore: wedding.luxuryScore,
      timeRemaining,
      status: wedding.status
    };
  }

  async listUpcomingWeddings(limit: number = 10): Promise<IWedding[]> {
    return await WeddingModel.find({
      status: { $in: [WeddingStatus.PLANNED, WeddingStatus.ONGOING] }
    })
      .populate('player1Id', 'name level')
      .populate('player2Id', 'name level')
      .sort({ weddingTime: 1 })
      .limit(limit);
  }

  getAvailableDecorations(): WeddingDecoration[] {
    return AVAILABLE_DECORATIONS;
  }

  getWeddingStyles(): Record<WeddingStyle, { name: string; description: string; baseLuxury: number }> {
    return {
      [WeddingStyle.FANTASY_FOREST]: {
        name: '梦幻森林',
        description: '精灵祝福的古老森林婚礼，花香鸟语',
        baseLuxury: config.wedding.styleBaseLuxury.fantasy_forest
      },
      [WeddingStyle.CRYSTAL_PALACE]: {
        name: '水晶宫殿',
        description: '璀璨水晶宫，奢华无比的皇室婚礼',
        baseLuxury: config.wedding.styleBaseLuxury.crystal_palace
      },
      [WeddingStyle.FLAME_CEREMONY]: {
        name: '烈焰圣典',
        description: '火神见证下的热血婚礼，激情燃烧',
        baseLuxury: config.wedding.styleBaseLuxury.flame_ceremony
      },
      [WeddingStyle.OCEAN_DEPTHS]: {
        name: '深海誓言',
        description: '人鱼公主的梦幻海底婚礼',
        baseLuxury: config.wedding.styleBaseLuxury.ocean_depths
      },
      [WeddingStyle.STARRY_NIGHT]: {
        name: '星空夜语',
        description: '星空下的浪漫誓言，星月为媒',
        baseLuxury: config.wedding.styleBaseLuxury.starry_night
      },
      [WeddingStyle.ANCIENT_DRAGON]: {
        name: '神龙古礼',
        description: '上古龙族的传统婚礼，神圣庄严',
        baseLuxury: config.wedding.styleBaseLuxury.ancient_dragon
      }
    };
  }

  async getWeddingHistory(playerId: string, page: number = 1, limit: number = 20): Promise<{ weddings: IWedding[]; total: number }> {
    const skip = (page - 1) * limit;
    const query = {
      $or: [{ player1Id: playerId }, { player2Id: playerId }],
      status: WeddingStatus.COMPLETED
    };
    const [weddings, total] = await Promise.all([
      WeddingModel.find(query)
        .skip(skip)
        .limit(limit)
        .populate('player1Id', 'name level')
        .populate('player2Id', 'name level')
        .sort({ weddingTime: -1 }),
      WeddingModel.countDocuments(query)
    ]);
    return { weddings, total };
  }
}

export const weddingService = new WeddingService();
