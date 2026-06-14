import { ProposalModel, IProposal } from '../models/Proposal';
import { PlayerModel, IPlayer } from '../models/Player';
import { MarriageModel, IMarriage } from '../models/Marriage';
import { AppError } from '../middleware/errorHandler';
import { playerService } from './PlayerService';
import { calculateProposalSuccessRate, rollProposal } from '../utils/randomEvents';
import {
  MarriageStatus,
  ProposalEventType,
  InventoryItem,
  ItemQuality
} from '../types';

export class ProposalService {
  async createProposal(
    proposerId: string,
    targetId: string,
    tokenItemId: string
  ): Promise<IProposal> {
    if (proposerId === targetId) {
      throw new AppError('不能向自己求婚', 400);
    }

    const [proposer, target] = await Promise.all([
      playerService.getPlayer(proposerId),
      playerService.getPlayer(targetId)
    ]);

    if (proposer.marriageStatus !== MarriageStatus.SINGLE) {
      throw new AppError('求婚者已处于婚姻或求婚状态', 400);
    }

    if (target.marriageStatus !== MarriageStatus.SINGLE) {
      throw new AppError('对方已处于婚姻或求婚状态', 400);
    }

    const existingProposal = await ProposalModel.findOne({
      $or: [
        { proposerId, targetId, status: 'pending' },
        { proposerId: targetId, targetId: proposerId, status: 'pending' }
      ]
    });

    if (existingProposal) {
      throw new AppError('已有待处理的求婚请求', 409);
    }

    const tokenIdx = proposer.inventory.findIndex(
      (item: any) => item.itemId === tokenItemId && item.isToken
    );

    if (tokenIdx < 0) {
      throw new AppError('定情信物不存在', 404);
    }

    const tokenItem = proposer.inventory[tokenIdx];
    const intimacy = await playerService.getIntimacy(proposerId, targetId);

    const { baseRate, eventType, eventEffect, finalRate } = calculateProposalSuccessRate(
      intimacy,
      tokenItem.quality as ItemQuality
    );

    const proposal = new ProposalModel({
      proposerId,
      targetId,
      tokenItem: {
        itemId: tokenItem.itemId,
        itemName: tokenItem.itemName,
        quality: tokenItem.quality,
        quantity: 1,
        isToken: true
      },
      intimacy,
      successRate: finalRate,
      eventType,
      eventEffect
    });

    proposer.inventory[tokenIdx].quantity -= 1;
    if (proposer.inventory[tokenIdx].quantity <= 0) {
      proposer.inventory.splice(tokenIdx, 1);
    }
    await proposer.save();

    await Promise.all([
      playerService.updateMarriageStatus(proposerId, MarriageStatus.PROPOSED),
      playerService.updateMarriageStatus(targetId, MarriageStatus.PROPOSED)
    ]);

    return await proposal.save();
  }

  async respondToProposal(
    proposalId: string,
    targetId: string,
    accepted: boolean
  ): Promise<{ proposal: IProposal; marriage?: IMarriage }> {
    const proposal = await ProposalModel.findById(proposalId);
    if (!proposal) {
      throw new AppError('求婚请求不存在', 404);
    }

    if (proposal.targetId.toString() !== targetId) {
      throw new AppError('无权处理此求婚请求', 403);
    }

    if (proposal.status !== 'pending') {
      throw new AppError('求婚请求已处理', 400);
    }

    if (!accepted) {
      proposal.status = 'rejected';
      await proposal.save();

      await Promise.all([
        playerService.updateMarriageStatus(proposal.proposerId.toString(), MarriageStatus.SINGLE),
        playerService.updateMarriageStatus(proposal.targetId.toString(), MarriageStatus.SINGLE)
      ]);

      return { proposal };
    }

    const success = rollProposal(proposal.successRate);

    if (!success) {
      proposal.status = 'failed';
      await proposal.save();

      await Promise.all([
        playerService.updateMarriageStatus(proposal.proposerId.toString(), MarriageStatus.SINGLE),
        playerService.updateMarriageStatus(proposal.targetId.toString(), MarriageStatus.SINGLE)
      ]);

      return { proposal };
    }

    proposal.status = 'accepted';
    await proposal.save();

    const marriage = await this.createMarriage(
      proposal.proposerId.toString(),
      proposal.targetId.toString()
    );

    return { proposal, marriage };
  }

  private async createMarriage(player1Id: string, player2Id: string): Promise<IMarriage> {
    const existing = await MarriageModel.findOne({
      $or: [
        { player1Id, player2Id },
        { player1Id: player2Id, player2Id: player1Id }
      ]
    });

    if (existing) {
      throw new AppError('双方已存在婚姻关系', 409);
    }

    const marriage = new MarriageModel({
      player1Id,
      player2Id,
      loveValue: 50,
      dailyLoveValue: 0,
      coupleSkills: [],
      unlockedDungeons: [],
      dailyEvent: 'normal',
      dailyEventEffect: 0
    });

    await Promise.all([
      playerService.updateMarriageStatus(player1Id, MarriageStatus.MARRIED, player2Id),
      playerService.updateMarriageStatus(player2Id, MarriageStatus.MARRIED, player1Id)
    ]);

    return await marriage.save();
  }

  async getProposal(proposalId: string): Promise<IProposal> {
    const proposal = await ProposalModel.findById(proposalId)
      .populate('proposerId', 'name level')
      .populate('targetId', 'name level');

    if (!proposal) {
      throw new AppError('求婚请求不存在', 404);
    }
    return proposal;
  }

  async listPendingProposals(playerId: string): Promise<IProposal[]> {
    return await ProposalModel.find({
      $or: [{ proposerId: playerId }, { targetId: playerId }],
      status: 'pending'
    })
      .populate('proposerId', 'name level')
      .populate('targetId', 'name level')
      .sort({ createdAt: -1 });
  }

  async getProposalHistory(playerId: string, page: number = 1, limit: number = 20): Promise<{ proposals: IProposal[]; total: number }> {
    const skip = (page - 1) * limit;
    const query = {
      $or: [{ proposerId: playerId }, { targetId: playerId }]
    };
    const [proposals, total] = await Promise.all([
      ProposalModel.find(query)
        .skip(skip)
        .limit(limit)
        .populate('proposerId', 'name level')
        .populate('targetId', 'name level')
        .sort({ createdAt: -1 }),
      ProposalModel.countDocuments(query)
    ]);
    return { proposals, total };
  }

  getEventTypeDescription(eventType: ProposalEventType): string {
    const descriptions: Record<ProposalEventType, string> = {
      [ProposalEventType.NORMAL]: '求婚顺利进行',
      [ProposalEventType.LOVE_TRIBULATION]: '⚠️ 遭遇情劫！成功率大幅下降',
      [ProposalEventType.HEAVENLY_BLESSING]: '✨ 天降祥瑞！成功率大幅提升'
    };
    return descriptions[eventType];
  }
}

export const proposalService = new ProposalService();
