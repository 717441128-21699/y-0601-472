import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { guildService } from '../services/GuildService';
import Joi from 'joi';

const createGuildSchema = Joi.object({
  name: Joi.string().required().min(2).max(20),
  leaderId: Joi.string().required()
});

const addMemberSchema = Joi.object({
  guildId: Joi.string().required(),
  playerId: Joi.string().required(),
  role: Joi.string().valid('member', 'vice_leader', 'leader').optional().default('member')
});

const removeMemberSchema = Joi.object({
  guildId: Joi.string().required(),
  playerId: Joi.string().required(),
  operatorId: Joi.string().required()
});

const setRoleSchema = Joi.object({
  guildId: Joi.string().required(),
  playerId: Joi.string().required(),
  role: Joi.string().valid('member', 'vice_leader', 'leader').required(),
  operatorId: Joi.string().required()
});

const contributeSchema = Joi.object({
  guildId: Joi.string().required(),
  playerId: Joi.string().required(),
  amount: Joi.number().required().min(1).max(10000)
});

const requestUpgradeSchema = Joi.object({
  guildId: Joi.string().required(),
  playerId: Joi.string().required()
});

const approveUpgradeSchema = Joi.object({
  guildId: Joi.string().required(),
  playerId: Joi.string().required(),
  approve: Joi.boolean().required()
});

export const GuildController = {
  createGuild: asyncHandler(async (req: Request, res: Response) => {
    const { error, value } = createGuildSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, error: error.details[0].message });
    }
    const guild = await guildService.createGuild(value.name, value.leaderId);
    res.status(201).json({
      success: true,
      data: guild
    });
  }),

  getGuild: asyncHandler(async (req: Request, res: Response) => {
    const guild = await guildService.getGuild(req.params.id);
    res.json({
      success: true,
      data: guild
    });
  }),

  getGuildByName: asyncHandler(async (req: Request, res: Response) => {
    const guild = await guildService.getGuildByName(req.params.name);
    res.json({
      success: true,
      data: guild
    });
  }),

  getPlayerGuild: asyncHandler(async (req: Request, res: Response) => {
    const guild = await guildService.getPlayerGuild(req.params.playerId);
    res.json({
      success: true,
      data: guild
    });
  }),

  addMember: asyncHandler(async (req: Request, res: Response) => {
    const { error, value } = addMemberSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, error: error.details[0].message });
    }
    const guild = await guildService.addMember(value.guildId, value.playerId, value.role);
    res.json({
      success: true,
      data: guild,
      message: '成员添加成功'
    });
  }),

  removeMember: asyncHandler(async (req: Request, res: Response) => {
    const { error, value } = removeMemberSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, error: error.details[0].message });
    }
    const guild = await guildService.removeMember(value.guildId, value.playerId, value.operatorId);
    res.json({
      success: true,
      data: guild,
      message: '成员已移除'
    });
  }),

  setMemberRole: asyncHandler(async (req: Request, res: Response) => {
    const { error, value } = setRoleSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, error: error.details[0].message });
    }
    const guild = await guildService.setMemberRole(
      value.guildId,
      value.playerId,
      value.role,
      value.operatorId
    );
    res.json({
      success: true,
      data: guild,
      message: '职位已更新'
    });
  }),

  contribute: asyncHandler(async (req: Request, res: Response) => {
    const { error, value } = contributeSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, error: error.details[0].message });
    }
    const guild = await guildService.contribute(value.guildId, value.playerId, value.amount);
    res.json({
      success: true,
      data: guild,
      message: `贡献 ${value.amount} 成功`
    });
  }),

  requestHallUpgrade: asyncHandler(async (req: Request, res: Response) => {
    const { error, value } = requestUpgradeSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, error: error.details[0].message });
    }
    const guild = await guildService.requestHallUpgrade(value.guildId, value.playerId);
    res.json({
      success: true,
      data: guild,
      message: '升级申请已提交，等待审批'
    });
  }),

  approveHallUpgrade: asyncHandler(async (req: Request, res: Response) => {
    const { error, value } = approveUpgradeSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, error: error.details[0].message });
    }
    const guild = await guildService.approveHallUpgrade(
      value.guildId,
      value.playerId,
      value.approve
    );
    res.json({
      success: true,
      data: guild,
      message: value.approve ? '已批准升级申请' : '已拒绝升级申请'
    });
  }),

  getWeddingHall: asyncHandler(async (req: Request, res: Response) => {
    const hall = await guildService.getWeddingHall(req.params.id);
    res.json({
      success: true,
      data: hall
    });
  }),

  getHallBonus: asyncHandler(async (req: Request, res: Response) => {
    const bonus = await guildService.getHallBonus(req.params.id);
    res.json({
      success: true,
      data: bonus
    });
  }),

  listGuilds: asyncHandler(async (req: Request, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const result = await guildService.listGuilds(page, limit);
    res.json({
      success: true,
      data: result
    });
  }),

  getUpgradeRequirements: asyncHandler(async (req: Request, res: Response) => {
    const currentLevel = parseInt(req.query.level as string) || 1;
    const requirements = guildService.getUpgradeRequirements(currentLevel);
    res.json({
      success: true,
      data: requirements
    });
  })
};
