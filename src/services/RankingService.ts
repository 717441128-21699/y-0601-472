import { RankingModel, IRanking } from '../models/Ranking';
import { MarriageModel } from '../models/Marriage';
import { WeddingModel } from '../models/Wedding';
import { GuildModel } from '../models/Guild';
import { config } from '../config';
import { RankingEntry, WeddingStatus } from '../types';

export type RankType = 'love_value' | 'wedding_count' | 'guild_contribution';

export class RankingService {
  async updateLoveValueRanking(): Promise<IRanking> {
    const marriages = await MarriageModel.find()
      .populate('player1Id', 'name')
      .populate('player2Id', 'name')
      .sort({ loveValue: -1 })
      .limit(config.ranking.maxEntries);

    const entries: RankingEntry[] = marriages.map((m, idx) => {
      const p1 = m.player1Id as any;
      const p2 = m.player2Id as any;
      return {
        targetId: m._id as any,
        targetName: `${p1?.name || '未知'} & ${p2?.name || '未知'}`,
        value: m.loveValue,
        rank: idx + 1
      };
    });

    return await RankingModel.findOneAndUpdate(
      { rankType: 'love_value' },
      { entries, updatedAt: new Date() },
      { upsert: true, new: true }
    );
  }

  async updateWeddingCountRanking(): Promise<IRanking> {
    const completedWeddings = await WeddingModel.aggregate([
      { $match: { status: WeddingStatus.COMPLETED } },
      {
        $group: {
          _id: { $toString: '$coupleId' },
          count: { $sum: 1 },
          player1Id: { $first: '$player1Id' },
          player2Id: { $first: '$player2Id' }
        }
      },
      { $sort: { count: -1 } },
      { $limit: config.ranking.maxEntries }
    ]);

    const entries: RankingEntry[] = [];
    for (let i = 0; i < completedWeddings.length; i++) {
      const w = completedWeddings[i];
      entries.push({
        targetId: w._id,
        targetName: `伴侣#${w._id.slice(-6)}`,
        value: w.count,
        rank: i + 1
      });
    }

    return await RankingModel.findOneAndUpdate(
      { rankType: 'wedding_count' },
      { entries, updatedAt: new Date() },
      { upsert: true, new: true }
    );
  }

  async updateGuildContributionRanking(): Promise<IRanking> {
    const guilds = await GuildModel.find()
      .sort({ totalContribution: -1 })
      .limit(config.ranking.maxEntries);

    const entries: RankingEntry[] = guilds.map((g, idx) => ({
      targetId: g._id as any,
      targetName: g.name,
      value: g.totalContribution,
      rank: idx + 1
    }));

    return await RankingModel.findOneAndUpdate(
      { rankType: 'guild_contribution' },
      { entries, updatedAt: new Date() },
      { upsert: true, new: true }
    );
  }

  async updateAllRankings(): Promise<void> {
    await Promise.all([
      this.updateLoveValueRanking(),
      this.updateWeddingCountRanking(),
      this.updateGuildContributionRanking()
    ]);
  }

  async getRanking(rankType: RankType): Promise<IRanking> {
    let ranking: any = await RankingModel.findOne({ rankType });

    if (!ranking) {
      switch (rankType) {
        case 'love_value':
          ranking = await this.updateLoveValueRanking();
          break;
        case 'wedding_count':
          ranking = await this.updateWeddingCountRanking();
          break;
        case 'guild_contribution':
          ranking = await this.updateGuildContributionRanking();
          break;
      }
    }

    return ranking as IRanking;
  }

  async getTopNRanking(rankType: RankType, n: number = 10): Promise<RankingEntry[]> {
    const ranking = await this.getRanking(rankType);
    return ranking.entries.slice(0, n);
  }

  async getPlayerRank(playerId: string): Promise<{
    loveValue?: { rank: number; value: number };
    weddingCount?: { rank: number; value: number };
  }> {
    const result: {
      loveValue?: { rank: number; value: number };
      weddingCount?: { rank: number; value: number };
    } = {};

    const loveRanking = await this.getRanking('love_value');
    const marriage = await MarriageModel.findOne({
      $or: [{ player1Id: playerId }, { player2Id: playerId }]
    });

    if (marriage) {
      const entry = loveRanking.entries.find(
        e => e.targetId.toString() === marriage._id.toString()
      );
      if (entry) {
        result.loveValue = { rank: entry.rank, value: entry.value };
      }
    }

    const weddingRanking = await this.getRanking('wedding_count');
    if (marriage) {
      const entry = weddingRanking.entries.find(
        e => e.targetId.toString() === marriage._id.toString()
      );
      if (entry) {
        result.weddingCount = { rank: entry.rank, value: entry.value };
      }
    }

    return result;
  }

  async getGuildRank(guildId: string): Promise<{ rank: number; value: number } | null> {
    const ranking = await this.getRanking('guild_contribution');
    const entry = ranking.entries.find(e => e.targetId.toString() === guildId);
    if (!entry) {
      return null;
    }
    return { rank: entry.rank, value: entry.value };
  }

  getRankTypes(): { type: RankType; name: string; description: string }[] {
    return [
      { type: 'love_value', name: '恩爱值排行', description: '全服夫妻恩爱值排名' },
      { type: 'wedding_count', name: '婚礼次数排行', description: '举办婚礼次数排名' },
      { type: 'guild_contribution', name: '公会贡献排行', description: '公会婚庆堂总贡献排名' }
    ];
  }
}

export const rankingService = new RankingService();
