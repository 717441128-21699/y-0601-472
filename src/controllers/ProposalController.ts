import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { proposalService } from '../services/ProposalService';
import Joi from 'joi';

const createProposalSchema = Joi.object({
  proposerId: Joi.string().required(),
  targetId: Joi.string().required(),
  tokenItemId: Joi.string().required()
});

const respondProposalSchema = Joi.object({
  targetId: Joi.string().required(),
  accepted: Joi.boolean().required()
});

export const ProposalController = {
  createProposal: asyncHandler(async (req: Request, res: Response) => {
    const { error, value } = createProposalSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, error: error.details[0].message });
    }
    const proposal = await proposalService.createProposal(
      value.proposerId,
      value.targetId,
      value.tokenItemId
    );
    const eventDesc = proposalService.getEventTypeDescription(proposal.eventType);
    res.status(201).json({
      success: true,
      data: proposal,
      message: eventDesc,
      successRate: Math.round(proposal.successRate * 100) + '%'
    });
  }),

  respondProposal: asyncHandler(async (req: Request, res: Response) => {
    const { error, value } = respondProposalSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, error: error.details[0].message });
    }
    const result = await proposalService.respondToProposal(
      req.params.id,
      value.targetId,
      value.accepted
    );

    if (result.marriage) {
      res.json({
        success: true,
        data: result,
        message: '求婚成功！恭喜你们喜结良缘！'
      });
    } else if (result.proposal.status === 'failed') {
      res.json({
        success: true,
        data: result,
        message: '很遗憾，求婚失败了...下次再来吧'
      });
    } else if (result.proposal.status === 'rejected') {
      res.json({
        success: true,
        data: result,
        message: '对方拒绝了你的求婚'
      });
    } else {
      res.json({
        success: true,
        data: result
      });
    }
  }),

  getProposal: asyncHandler(async (req: Request, res: Response) => {
    const proposal = await proposalService.getProposal(req.params.id);
    const eventDesc = proposalService.getEventTypeDescription(proposal.eventType);
    res.json({
      success: true,
      data: proposal,
      eventDescription: eventDesc
    });
  }),

  listPendingProposals: asyncHandler(async (req: Request, res: Response) => {
    const proposals = await proposalService.listPendingProposals(req.params.playerId);
    res.json({
      success: true,
      data: proposals
    });
  }),

  getProposalHistory: asyncHandler(async (req: Request, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const result = await proposalService.getProposalHistory(req.params.playerId, page, limit);
    res.json({
      success: true,
      data: result
    });
  })
};
