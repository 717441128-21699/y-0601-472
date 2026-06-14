import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { playerService } from '../services/PlayerService';
import Joi from 'joi';

const createPlayerSchema = Joi.object({
  name: Joi.string().required().min(2).max(20),
  level: Joi.number().optional().min(1).max(999).default(1)
});

const addIntimacySchema = Joi.object({
  player1Id: Joi.string().required(),
  player2Id: Joi.string().required(),
  amount: Joi.number().required().min(1).max(1000)
});

const addItemSchema = Joi.object({
  itemId: Joi.string().required(),
  itemName: Joi.string().required(),
  quality: Joi.string().valid('common', 'uncommon', 'rare', 'epic', 'legendary').required(),
  quantity: Joi.number().optional().min(1).default(1),
  isToken: Joi.boolean().optional().default(false)
});

export const PlayerController = {
  createPlayer: asyncHandler(async (req: Request, res: Response) => {
    const { error, value } = createPlayerSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, error: error.details[0].message });
    }
    const player = await playerService.createPlayer(value.name, value.level);
    res.status(201).json({
      success: true,
      data: player
    });
  }),

  getPlayer: asyncHandler(async (req: Request, res: Response) => {
    const player = await playerService.getPlayer(req.params.id);
    res.json({
      success: true,
      data: player
    });
  }),

  getPlayerByName: asyncHandler(async (req: Request, res: Response) => {
    const player = await playerService.getPlayerByName(req.params.name);
    res.json({
      success: true,
      data: player
    });
  }),

  listPlayers: asyncHandler(async (req: Request, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const result = await playerService.listPlayers(page, limit);
    res.json({
      success: true,
      data: result
    });
  }),

  addIntimacy: asyncHandler(async (req: Request, res: Response) => {
    const { error, value } = addIntimacySchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, error: error.details[0].message });
    }
    await playerService.addIntimacy(value.player1Id, value.player2Id, value.amount);
    res.json({
      success: true,
      message: `亲密度已增加 ${value.amount}`
    });
  }),

  getIntimacy: asyncHandler(async (req: Request, res: Response) => {
    const { player1Id, player2Id } = req.params;
    const intimacy = await playerService.getIntimacy(player1Id, player2Id);
    res.json({
      success: true,
      data: { intimacy }
    });
  }),

  addItem: asyncHandler(async (req: Request, res: Response) => {
    const { error, value } = addItemSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, error: error.details[0].message });
    }
    await playerService.addItem(req.params.id, value);
    res.json({
      success: true,
      message: '道具已添加到背包'
    });
  }),

  getInventory: asyncHandler(async (req: Request, res: Response) => {
    const inventory = await playerService.getInventory(req.params.id);
    res.json({
      success: true,
      data: inventory
    });
  }),

  updateLevel: asyncHandler(async (req: Request, res: Response) => {
    const { level } = req.body;
    const player = await playerService.updateLevel(req.params.id, level);
    res.json({
      success: true,
      data: player
    });
  })
};
