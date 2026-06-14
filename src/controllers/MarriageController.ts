import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { marriageService } from '../services/MarriageService';
import Joi from 'joi';

const addLoveValueSchema = Joi.object({
  marriageId: Joi.string().required(),
  amount: Joi.number().required().min(1).max(1000)
});

const divorceSchema = Joi.object({
  playerId: Joi.string().required(),
  partnerId: Joi.string().required()
});

export const MarriageController = {
  getMarriage: asyncHandler(async (req: Request, res: Response) => {
    const marriage = await marriageService.getMarriage(req.params.playerId);
    const eventDesc = await marriageService.getDailyEventDescription(
      marriage.dailyEvent,
      marriage.dailyEventEffect
    );
    const rewardMultiplier = await marriageService.getTaskRewardMultiplier(marriage._id.toString());
    res.json({
      success: true,
      data: marriage,
      dailyEventDescription: eventDesc,
      taskRewardMultiplier: rewardMultiplier
    });
  }),

  getMarriageById: asyncHandler(async (req: Request, res: Response) => {
    const marriage = await marriageService.getMarriageById(req.params.id);
    res.json({
      success: true,
      data: marriage
    });
  }),

  addLoveValue: asyncHandler(async (req: Request, res: Response) => {
    const { error, value } = addLoveValueSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, error: error.details[0].message });
    }
    const marriage = await marriageService.addLoveValue(value.marriageId, value.amount);
    res.json({
      success: true,
      data: marriage,
      message: `恩爱值增加 ${value.amount}`
    });
  }),

  processDailyUpdate: asyncHandler(async (req: Request, res: Response) => {
    const result = await marriageService.processDailyUpdate(req.params.id);
    const eventDesc = await marriageService.getDailyEventDescription(
      result.event,
      result.effect
    );
    res.json({
      success: true,
      data: result,
      dailyEventDescription: eventDesc
    });
  }),

  divorce: asyncHandler(async (req: Request, res: Response) => {
    const { error, value } = divorceSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, error: error.details[0].message });
    }
    await marriageService.divorce(value.playerId, value.partnerId);
    res.json({
      success: true,
      message: '婚姻关系已解除'
    });
  }),

  getCoupleSkills: asyncHandler(async (req: Request, res: Response) => {
    const skills = await marriageService.getCoupleSkills(req.params.id);
    res.json({
      success: true,
      data: skills
    });
  }),

  getUnlockedDungeons: asyncHandler(async (req: Request, res: Response) => {
    const dungeons = await marriageService.getUnlockedDungeons(req.params.id);
    res.json({
      success: true,
      data: dungeons
    });
  }),

  getAllMarriages: asyncHandler(async (req: Request, res: Response) => {
    const marriages = await marriageService.getAllMarriages();
    res.json({
      success: true,
      data: marriages
    });
  }),

  getAvailableSkills: asyncHandler(async (req: Request, res: Response) => {
    const skills = await marriageService.getAvailableSkills();
    res.json({
      success: true,
      data: skills
    });
  }),

  getAvailableDungeons: asyncHandler(async (req: Request, res: Response) => {
    const dungeons = await marriageService.getAvailableDungeons();
    res.json({
      success: true,
      data: dungeons
    });
  })
};
