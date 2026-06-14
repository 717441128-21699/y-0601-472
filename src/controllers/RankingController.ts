import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { rankingService, RankType } from '../services/RankingService';
import Joi from 'joi';

const validRankTypes: RankType[] = ['love_value', 'wedding_count', 'guild_contribution'];

export const RankingController = {
  getRanking: asyncHandler(async (req: Request, res: Response) => {
    const rankType = req.params.type as RankType;
    if (!validRankTypes.includes(rankType)) {
      return res.status(400).json({
        success: false,
        error: `无效的排行类型，有效值为: ${validRankTypes.join(', ')}`
      });
    }
    const ranking = await rankingService.getRanking(rankType);
    res.json({
      success: true,
      data: ranking
    });
  }),

  getTopNRanking: asyncHandler(async (req: Request, res: Response) => {
    const rankType = req.params.type as RankType;
    const n = parseInt(req.params.n) || 10;
    if (!validRankTypes.includes(rankType)) {
      return res.status(400).json({
        success: false,
        error: `无效的排行类型，有效值为: ${validRankTypes.join(', ')}`
      });
    }
    const entries = await rankingService.getTopNRanking(rankType, n);
    res.json({
      success: true,
      data: entries
    });
  }),

  getPlayerRank: asyncHandler(async (req: Request, res: Response) => {
    const rank = await rankingService.getPlayerRank(req.params.playerId);
    res.json({
      success: true,
      data: rank
    });
  }),

  getGuildRank: asyncHandler(async (req: Request, res: Response) => {
    const rank = await rankingService.getGuildRank(req.params.guildId);
    res.json({
      success: true,
      data: rank
    });
  }),

  updateAllRankings: asyncHandler(async (req: Request, res: Response) => {
    await rankingService.updateAllRankings();
    res.json({
      success: true,
      message: '所有排行榜已更新'
    });
  }),

  getRankTypes: asyncHandler((req: Request, res: Response) => {
    const types = rankingService.getRankTypes();
    res.json({
      success: true,
      data: types
    });
  })
};
