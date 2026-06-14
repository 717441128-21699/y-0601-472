import mongoose from 'mongoose';
import { config } from '../config';
import { PlayerModel } from '../models/Player';
import { GuildModel } from '../models/Guild';
import { MarriageModel } from '../models/Marriage';
import { WeddingModel } from '../models/Wedding';
import { ProposalModel } from '../models/Proposal';
import {
  MarriageStatus,
  ItemQuality,
  GuildRole,
  WeddingStyle,
  WeddingStatus
} from '../types';

const seed = async () => {
  try {
    console.log('🌱 开始填充测试数据...');
    await mongoose.connect(config.mongodbUri);
    console.log('✅ 已连接到数据库');

    await Promise.all([
      PlayerModel.deleteMany({}),
      GuildModel.deleteMany({}),
      MarriageModel.deleteMany({}),
      WeddingModel.deleteMany({}),
      ProposalModel.deleteMany({})
    ]);
    console.log('🧹 已清空旧数据');

    const playerData = [
      { name: '凌天战尊', level: 85 },
      { name: '紫霞仙子', level: 82 },
      { name: '剑啸九天', level: 90 },
      { name: '冰雪女王', level: 88 },
      { name: '龙族太子', level: 95 },
      { name: '凤舞九天', level: 93 },
      { name: '逍遥散仙', level: 78 },
      { name: '幽冥教主', level: 87 },
      { name: '青丘狐帝', level: 91 },
      { name: '南海观音', level: 99 }
    ];

    const createdPlayers = [];
    for (const p of playerData) {
      const player = new PlayerModel({
        ...p,
        marriageStatus: MarriageStatus.SINGLE,
        intimacy: {},
        inventory: [],
        skills: ['火球术', '治疗术']
      });
      createdPlayers.push(await player.save());
    }
    console.log(`👤 已创建 ${createdPlayers.length} 个玩家`);

    const tokenItems = [
      { itemId: 'token_epic', itemName: '永恒之心', quality: ItemQuality.EPIC, isToken: true },
      { itemId: 'token_legendary', itemName: '三生石', quality: ItemQuality.LEGENDARY, isToken: true },
      { itemId: 'token_rare', itemName: '定情玉佩', quality: ItemQuality.RARE, isToken: true },
      { itemId: 'token_uncommon', itemName: '相思红豆', quality: ItemQuality.UNCOMMON, isToken: true }
    ];

    for (let i = 0; i < createdPlayers.length; i++) {
      for (let j = 0; j < 3; j++) {
        const token = tokenItems[Math.floor(Math.random() * tokenItems.length)];
        const idx = createdPlayers[i].inventory.findIndex(
          (item: any) => item.itemId === token.itemId
        );
        if (idx >= 0) {
          (createdPlayers[i].inventory as any)[idx].quantity += 1;
        } else {
          createdPlayers[i].inventory.push({ ...token, quantity: 1 });
        }
      }
      await createdPlayers[i].save();
    }
    console.log('💍 已分配定情信物');

    for (let i = 0; i < createdPlayers.length; i++) {
      for (let j = i + 1; j < createdPlayers.length; j++) {
        const intimacyValue = Math.floor(Math.random() * 150);
        (createdPlayers[i].intimacy as any).set(
          createdPlayers[j]._id.toString(),
          intimacyValue
        );
        (createdPlayers[j].intimacy as any).set(
          createdPlayers[i]._id.toString(),
          intimacyValue
        );
      }
      await createdPlayers[i].save();
    }
    console.log('❤️ 已设置玩家亲密度');

    const guildData = [
      { name: '天界神殿', leaderIdx: 0 },
      { name: '九幽魔宫', leaderIdx: 7 },
      { name: '四海龙宫', leaderIdx: 4 },
      { name: '青丘九尾', leaderIdx: 8 }
    ];

    const createdGuilds = [];
    for (const g of guildData) {
      const leader = createdPlayers[g.leaderIdx];
      const guild = new GuildModel({
        name: g.name,
        level: 1 + Math.floor(Math.random() * 5),
        members: [{
          playerId: leader._id,
          playerName: leader.name,
          role: GuildRole.LEADER,
          contribution: 5000 + Math.floor(Math.random() * 5000),
          joinedAt: new Date()
        }],
        weddingHall: {
          level: 1 + Math.floor(Math.random() * 3),
          upgradeContribution: Math.floor(Math.random() * 3000),
          luxuryBonus: 5 + Math.floor(Math.random() * 30),
          dungeonBonus: 0.02 + Math.random() * 0.1
        },
        totalContribution: 10000 + Math.floor(Math.random() * 20000)
      });

      const memberCount = 2 + Math.floor(Math.random() * 3);
      const usedIndices = new Set([g.leaderIdx]);
      for (let m = 0; m < memberCount; m++) {
        let idx;
        do {
          idx = Math.floor(Math.random() * createdPlayers.length);
        } while (usedIndices.has(idx));
        usedIndices.add(idx);

        const member = createdPlayers[idx];
        guild.members.push({
          playerId: member._id,
          playerName: member.name,
          role: m === 0 ? GuildRole.VICE_LEADER : GuildRole.MEMBER,
          contribution: Math.floor(Math.random() * 3000),
          joinedAt: new Date()
        });
        member.guildId = guild._id as any;
        await member.save();
      }

      createdGuilds.push(await guild.save());
    }
    console.log(`🏰 已创建 ${createdGuilds.length} 个公会`);

    const couplePairs = [[0, 1], [2, 3], [4, 5], [6, 7]];
    const createdMarriages = [];

    for (const [p1Idx, p2Idx] of couplePairs) {
      const p1 = createdPlayers[p1Idx];
      const p2 = createdPlayers[p2Idx];

      const loveValue = 100 + Math.floor(Math.random() * 3000);
      const marriage = new MarriageModel({
        player1Id: p1._id,
        player2Id: p2._id,
        loveValue,
        dailyLoveValue: Math.floor(Math.random() * 50),
        coupleSkills: [],
        unlockedDungeons: [],
        dailyEvent: 'normal',
        dailyEventEffect: 0,
        marriedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000)
      });

      if (loveValue >= 100) marriage.coupleSkills.push('心灵感应 - 感知配偶位置和状态');
      if (loveValue >= 500) marriage.coupleSkills.push('双剑合璧 - 联合攻击技能，伤害提升50%');
      if (loveValue >= 300) marriage.unlockedDungeons.push('镜花水月殿 - Lv.30 双人副本');
      if (loveValue >= 800) marriage.unlockedDungeons.push('比翼双飞谷 - Lv.60 双人副本');

      createdMarriages.push(await marriage.save());

      p1.marriageStatus = MarriageStatus.MARRIED;
      p1.spouseId = p2._id as any;
      p2.marriageStatus = MarriageStatus.MARRIED;
      p2.spouseId = p1._id as any;
      await Promise.all([p1.save(), p2.save()]);
    }
    console.log(`💑 已创建 ${createdMarriages.length} 对夫妻`);

    const weddingStyles = Object.values(WeddingStyle);
    for (let i = 0; i < createdMarriages.length; i++) {
      const marriage = createdMarriages[i];
      const style = weddingStyles[i % weddingStyles.length];
      const wedding = new WeddingModel({
        coupleId: marriage._id,
        player1Id: marriage.player1Id,
        player2Id: marriage.player2Id,
        style,
        decorations: [
          { decorationId: 'd1', name: '玫瑰花海', category: 'floral', luxuryBonus: 15, cost: 500 },
          { decorationId: 'd4', name: '精灵乐队', category: 'entertainment', luxuryBonus: 30, cost: 1500 }
        ],
        luxuryScore: 100 + Math.floor(Math.random() * 200),
        guestGifts: [],
        totalGifts: Math.floor(Math.random() * 10000),
        blessingPoints: Math.floor(Math.random() * 500),
        interactions: [],
        countdownStart: new Date(),
        weddingTime: new Date(Date.now() + (i === 0 ? 60000 : Math.random() * 7 * 24 * 60 * 60 * 1000)),
        status: i === 0 ? WeddingStatus.PLANNED : WeddingStatus.COMPLETED,
        serverAnnounced: i !== 0,
        guildId: i < 2 ? createdGuilds[i]._id : undefined
      });

      const savedWedding = await wedding.save();
      if (i !== 0) {
        marriage.weddingId = savedWedding._id as any;
        await marriage.save();
      }
    }
    console.log(`💒 已创建 ${createdMarriages.length} 场婚礼数据`);

    console.log('\n🎉 测试数据填充完成！');
    console.log('\n📋 测试玩家账号:');
    for (const p of createdPlayers) {
      console.log(`  - ${p.name} (ID: ${p._id}, Lv.${p.level})`);
    }
    console.log('\n🏰 测试公会:');
    for (const g of createdGuilds) {
      console.log(`  - ${g.name} (ID: ${g._id}, Lv.${g.level})`);
    }
    console.log('\n💑 测试夫妻:');
    for (const m of createdMarriages) {
      const p1 = createdPlayers.find(p => p._id.toString() === m.player1Id.toString());
      const p2 = createdPlayers.find(p => p._id.toString() === m.player2Id.toString());
      console.log(`  - ${p1?.name} & ${p2?.name} (恩爱值: ${m.loveValue})`);
    }

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ 数据填充失败:', error);
    process.exit(1);
  }
};

seed();
