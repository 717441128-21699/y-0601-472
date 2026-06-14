import { GuildModel, IGuild } from '../models/Guild';
import { PlayerModel } from '../models/Player';
import { AppError } from '../middleware/errorHandler';
import { playerService } from './PlayerService';
import { config } from '../config';
import {
  GuildRole,
  ApprovalStatus,
  GuildMember,
  GuildWeddingHall
} from '../types';

export class GuildService {
  async createGuild(name: string, leaderId: string): Promise<IGuild> {
    const existing = await GuildModel.findOne({ name });
    if (existing) {
      throw new AppError('公会名称已存在', 409);
    }

    const leader = await playerService.getPlayer(leaderId);
    if (leader.guildId) {
      throw new AppError('玩家已加入其他公会', 400);
    }

    const hall: GuildWeddingHall = {
      level: 1,
      upgradeContribution: 0,
      luxuryBonus: config.guildHall.baseLuxuryBonus,
      dungeonBonus: config.guildHall.baseDungeonBonus
    };

    const guild = new GuildModel({
      name,
      level: 1,
      members: [{
        playerId: leaderId,
        playerName: leader.name,
        role: GuildRole.LEADER,
        contribution: 0,
        joinedAt: new Date()
      }],
      weddingHall: hall,
      totalContribution: 0
    });

    const saved = await guild.save();

    leader.guildId = saved._id as any;
    await leader.save();

    return saved;
  }

  async getGuild(guildId: string): Promise<IGuild> {
    const guild = await GuildModel.findById(guildId);
    if (!guild) {
      throw new AppError('公会不存在', 404);
    }
    return guild;
  }

  async getGuildByName(name: string): Promise<IGuild | null> {
    return await GuildModel.findOne({ name });
  }

  async getPlayerGuild(playerId: string): Promise<IGuild | null> {
    const player = await playerService.getPlayer(playerId);
    if (!player.guildId) {
      return null;
    }
    return await this.getGuild(player.guildId.toString());
  }

  async addMember(guildId: string, playerId: string, role: GuildRole = GuildRole.MEMBER): Promise<IGuild> {
    const [guild, player] = await Promise.all([
      this.getGuild(guildId),
      playerService.getPlayer(playerId)
    ]);

    if (player.guildId) {
      throw new AppError('玩家已加入其他公会', 400);
    }

    const existingMember = guild.members.find(
      m => m.playerId.toString() === playerId
    );
    if (existingMember) {
      throw new AppError('玩家已是公会成员', 409);
    }

    guild.members.push({
      playerId,
      playerName: player.name,
      role,
      contribution: 0,
      joinedAt: new Date()
    });

    player.guildId = guild._id as any;
    await player.save();

    return await guild.save();
  }

  async removeMember(guildId: string, playerId: string, operatorId: string): Promise<IGuild> {
    const guild = await this.getGuild(guildId);

    const operator = guild.members.find(m => m.playerId.toString() === operatorId);
    if (!operator || (operator.role !== GuildRole.LEADER && operator.role !== GuildRole.VICE_LEADER)) {
      throw new AppError('没有权限移除成员', 403);
    }

    const targetMember = guild.members.find(m => m.playerId.toString() === playerId);
    if (!targetMember) {
      throw new AppError('目标玩家不是公会成员', 404);
    }

    if (targetMember.role === GuildRole.LEADER) {
      throw new AppError('不能移除公会会长', 400);
    }

    if (
      targetMember.role === GuildRole.VICE_LEADER &&
      operator.role !== GuildRole.LEADER
    ) {
      throw new AppError('只有会长可以移除副会长', 403);
    }

    guild.members = guild.members.filter(m => m.playerId.toString() !== playerId);

    const player = await playerService.getPlayer(playerId);
    player.guildId = undefined;
    await player.save();

    return await guild.save();
  }

  async setMemberRole(
    guildId: string,
    playerId: string,
    role: GuildRole,
    operatorId: string
  ): Promise<IGuild> {
    const guild = await this.getGuild(guildId);

    const operator = guild.members.find(m => m.playerId.toString() === operatorId);
    if (!operator || operator.role !== GuildRole.LEADER) {
      throw new AppError('只有会长可以设置成员职位', 403);
    }

    const member = guild.members.find(m => m.playerId.toString() === playerId);
    if (!member) {
      throw new AppError('目标玩家不是公会成员', 404);
    }

    member.role = role;
    return await guild.save();
  }

  async contribute(guildId: string, playerId: string, amount: number): Promise<IGuild> {
    const guild = await this.getGuild(guildId);

    const member = guild.members.find(m => m.playerId.toString() === playerId);
    if (!member) {
      throw new AppError('玩家不是公会成员', 404);
    }

    member.contribution += amount;
    guild.totalContribution += amount;

    if (guild.weddingHall?.pendingUpgrade) {
      guild.weddingHall.pendingUpgrade.currentContribution += amount;
    } else if (guild.weddingHall) {
      guild.weddingHall.upgradeContribution += amount;
    }

    return await guild.save();
  }

  async requestHallUpgrade(guildId: string, playerId: string): Promise<IGuild> {
    const guild = await this.getGuild(guildId);

    if (!guild.weddingHall) {
      throw new AppError('公会婚庆堂不存在', 404);
    }

    if (guild.weddingHall.pendingUpgrade) {
      throw new AppError('已有待审批的升级申请', 409);
    }

    const member = guild.members.find(m => m.playerId.toString() === playerId);
    if (!member || member.role === GuildRole.MEMBER) {
      throw new AppError('只有会长或副会长可以申请升级', 403);
    }

    const targetLevel = guild.weddingHall.level + 1;
    const requiredContribution = targetLevel * config.guildHall.upgradeContributionPerLevel;

    if (guild.weddingHall.upgradeContribution < requiredContribution) {
      throw new AppError(
        `贡献不足，需要 ${requiredContribution}，当前 ${guild.weddingHall.upgradeContribution}`,
        400
      );
    }

    guild.weddingHall.pendingUpgrade = {
      targetLevel,
      requiredContribution,
      currentContribution: 0,
      status: ApprovalStatus.PENDING,
      requestedBy: playerId as any,
      requestedAt: new Date(),
      approvals: [playerId as any]
    };

    return await guild.save();
  }

  async approveHallUpgrade(
    guildId: string,
    playerId: string,
    approve: boolean
  ): Promise<IGuild> {
    const guild = await this.getGuild(guildId);

    if (!guild.weddingHall?.pendingUpgrade) {
      throw new AppError('没有待审批的升级申请', 404);
    }

    const member = guild.members.find(m => m.playerId.toString() === playerId);
    if (!member || (member.role !== GuildRole.LEADER && member.role !== GuildRole.VICE_LEADER)) {
      throw new AppError('只有会长或副会长可以审批', 403);
    }

    const pending = guild.weddingHall.pendingUpgrade;

    if (pending.approvals.includes(playerId as any)) {
      throw new AppError('您已审批过此申请', 409);
    }

    if (!approve) {
      pending.status = ApprovalStatus.REJECTED;
      guild.weddingHall.pendingUpgrade = undefined;
      return await guild.save();
    }

    pending.approvals.push(playerId as any);

    if (pending.approvals.length >= config.guildHall.requiredApprovals) {
      pending.status = ApprovalStatus.APPROVED;
      guild.weddingHall.level = pending.targetLevel;
      guild.weddingHall.luxuryBonus =
        config.guildHall.baseLuxuryBonus + (guild.weddingHall.level - 1) * config.guildHall.luxuryBonusPerLevel;
      guild.weddingHall.dungeonBonus =
        config.guildHall.baseDungeonBonus + (guild.weddingHall.level - 1) * config.guildHall.dungeonBonusPerLevel;
      guild.weddingHall.upgradeContribution -= pending.requiredContribution;
      guild.weddingHall.pendingUpgrade = undefined;
    }

    return await guild.save();
  }

  async getWeddingHall(guildId: string): Promise<GuildWeddingHall> {
    const guild = await this.getGuild(guildId);
    if (!guild.weddingHall) {
      throw new AppError('公会婚庆堂不存在', 404);
    }
    return guild.weddingHall;
  }

  async getHallBonus(guildId: string): Promise<{ luxuryBonus: number; dungeonBonus: number }> {
    const hall = await this.getWeddingHall(guildId);
    return {
      luxuryBonus: hall.luxuryBonus,
      dungeonBonus: hall.dungeonBonus
    };
  }

  async listGuilds(page: number = 1, limit: number = 20): Promise<{ guilds: IGuild[]; total: number }> {
    const skip = (page - 1) * limit;
    const [guilds, total] = await Promise.all([
      GuildModel.find().skip(skip).limit(limit).sort({ totalContribution: -1 }),
      GuildModel.countDocuments()
    ]);
    return { guilds, total };
  }

  getUpgradeRequirements(currentLevel: number): {
    targetLevel: number;
    requiredContribution: number;
    luxuryBonus: number;
    dungeonBonus: number;
  } {
    const targetLevel = currentLevel + 1;
    return {
      targetLevel,
      requiredContribution: targetLevel * config.guildHall.upgradeContributionPerLevel,
      luxuryBonus: config.guildHall.baseLuxuryBonus + currentLevel * config.guildHall.luxuryBonusPerLevel,
      dungeonBonus: config.guildHall.baseDungeonBonus + currentLevel * config.guildHall.dungeonBonusPerLevel
    };
  }
}

export const guildService = new GuildService();
