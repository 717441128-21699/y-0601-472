import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { weddingService } from '../services/WeddingService';
import { schedulerService } from '../services/SchedulerService';
import Joi from 'joi';

const createWeddingSchema = Joi.object({
  playerId: Joi.string().required(),
  style: Joi.string().valid(
    'fantasy_forest', 'crystal_palace', 'flame_ceremony',
    'ocean_depths', 'starry_night', 'ancient_dragon'
  ).required(),
  decorationIds: Joi.array().items(Joi.string()).optional().default([]),
  weddingTimestamp: Joi.number().optional()
});

const sendGiftSchema = Joi.object({
  guestId: Joi.string().required(),
  giftType: Joi.string().optional()
});

const interactSchema = Joi.object({
  playerId: Joi.string().required(),
  action: Joi.string().valid('bless', 'cheer', 'fireworks', 'dance').required()
});

export const WeddingController = {
  createWedding: asyncHandler(async (req: Request, res: Response) => {
    const { error, value } = createWeddingSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, error: error.details[0].message });
    }
    const wedding = await weddingService.createWedding(
      value.playerId,
      value.style,
      value.decorationIds,
      value.weddingTimestamp
    );
    schedulerService.scheduleWeddingCompletion(wedding as any);
    res.status(201).json({
      success: true,
      data: wedding,
      message: '婚礼筹备中！'
    });
  }),

  getWedding: asyncHandler(async (req: Request, res: Response) => {
    const wedding = await weddingService.getWedding(req.params.id);
    res.json({
      success: true,
      data: wedding
    });
  }),

  getWeddingByPlayer: asyncHandler(async (req: Request, res: Response) => {
    const wedding = await weddingService.getWeddingByPlayer(req.params.playerId);
    res.json({
      success: true,
      data: wedding
    });
  }),

  startWedding: asyncHandler(async (req: Request, res: Response) => {
    const { playerId } = req.body;
    const wedding = await weddingService.startWedding(req.params.id, playerId);
    schedulerService.scheduleWeddingCompletion(wedding as any);
    res.json({
      success: true,
      data: wedding,
      message: '💒 婚礼开始！祝福新人！'
    });
  }),

  completeWedding: asyncHandler(async (req: Request, res: Response) => {
    const wedding = await weddingService.completeWedding(req.params.id);
    res.json({
      success: true,
      data: wedding,
      message: '🎉 婚礼圆满完成！'
    });
  }),

  cancelWedding: asyncHandler(async (req: Request, res: Response) => {
    const { playerId } = req.body;
    const wedding = await weddingService.cancelWedding(req.params.id, playerId);
    res.json({
      success: true,
      data: wedding,
      message: '婚礼已取消'
    });
  }),

  sendGift: asyncHandler(async (req: Request, res: Response) => {
    const { error, value } = sendGiftSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, error: error.details[0].message });
    }
    const gift = await weddingService.sendGift(req.params.id, value.guestId, value.giftType);
    res.json({
      success: true,
      data: gift,
      message: `成功送出 ${gift.giftType}，价值 ${gift.giftValue}！`
    });
  }),

  interact: asyncHandler(async (req: Request, res: Response) => {
    const { error, value } = interactSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, error: error.details[0].message });
    }
    const result = await weddingService.interact(req.params.id, value.playerId, value.action);
    res.json({
      success: true,
      data: result,
      message: `互动成功！获得 ${result.points} 祝福积分`
    });
  }),

  announceWedding: asyncHandler(async (req: Request, res: Response) => {
    const result = await weddingService.announceWedding(req.params.id);
    res.json({
      success: true,
      announcement: result.message,
      data: result.wedding
    });
  }),

  getRealTimeStats: asyncHandler(async (req: Request, res: Response) => {
    const stats = await weddingService.getRealTimeStats(req.params.id);
    res.json({
      success: true,
      data: stats
    });
  }),

  listUpcomingWeddings: asyncHandler(async (req: Request, res: Response) => {
    const limit = parseInt(req.query.limit as string) || 10;
    const weddings = await weddingService.listUpcomingWeddings(limit);
    res.json({
      success: true,
      data: weddings
    });
  }),

  getWeddingStyles: asyncHandler((req: Request, res: Response) => {
    const styles = weddingService.getWeddingStyles();
    res.json({
      success: true,
      data: styles
    });
  }),

  getAvailableDecorations: asyncHandler((req: Request, res: Response) => {
    const decorations = weddingService.getAvailableDecorations();
    res.json({
      success: true,
      data: decorations
    });
  }),

  getWeddingHistory: asyncHandler(async (req: Request, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const result = await weddingService.getWeddingHistory(req.params.playerId, page, limit);
    res.json({
      success: true,
      data: result
    });
  })
};
