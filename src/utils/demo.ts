import mongoose from 'mongoose';
import { config } from '../config';
import { playerService } from '../services/PlayerService';
import { proposalService } from '../services/ProposalService';
import { marriageService } from '../services/MarriageService';
import { weddingService } from '../services/WeddingService';
import { guildService } from '../services/GuildService';
import { rankingService } from '../services/RankingService';
import { reportService } from '../services/ReportService';
import {
  ItemQuality,
  WeddingStyle,
  GuildRole
} from '../types';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const demo = async () => {
  console.log('\n' + '='.repeat(70));
  console.log('✨ 魔法世界婚礼系统 - 功能演示 ✨');
  console.log('='.repeat(70) + '\n');

  try {
    await mongoose.connect(config.mongodbUri);
    console.log('✅ 已连接到数据库\n');

    console.log('📝 --- 步骤 1: 创建测试玩家 ---');
    const p1 = await playerService.createPlayer('演示玩家A', 60);
    const p2 = await playerService.createPlayer('演示玩家B', 58);
    console.log(`  已创建: ${p1.name} (ID: ${p1._id})`);
    console.log(`  已创建: ${p2.name} (ID: ${p2._id})\n`);

    await delay(500);

    console.log('💝 --- 步骤 2: 增加亲密度 & 添加定情信物 ---');
    await playerService.addIntimacy(p1._id.toString(), p2._id.toString(), 120);
    await playerService.addItem(p1._id.toString(), {
      itemId: 'demo_token',
      itemName: '测试定情信物',
      quality: ItemQuality.EPIC,
      quantity: 3,
      isToken: true
    });
    const intimacy = await playerService.getIntimacy(p1._id.toString(), p2._id.toString());
    console.log(`  亲密度已增加至: ${intimacy}`);
    console.log(`  已添加史诗品质定情信物到 ${p1.name} 背包\n`);

    await delay(500);

    console.log('💍 --- 步骤 3: 创建求婚请求 ---');
    const proposal = await proposalService.createProposal(
      p1._id.toString(),
      p2._id.toString(),
      'demo_token'
    );
    console.log(`  求婚ID: ${proposal._id}`);
    console.log(`  基础成功率: ${Math.round((proposal.successRate - proposal.eventEffect) * 100)}%`);
    console.log(`  事件类型: ${proposal.eventType}`);
    console.log(`  事件影响: ${proposal.eventEffect > 0 ? '+' : ''}${Math.round(proposal.eventEffect * 100)}%`);
    console.log(`  最终成功率: ${Math.round(proposal.successRate * 100)}%`);
    console.log(`  事件描述: ${proposalService.getEventTypeDescription(proposal.eventType)}\n`);

    await delay(500);

    console.log('💕 --- 步骤 4: 接受求婚 ---');
    const result = await proposalService.respondToProposal(
      proposal._id.toString(),
      p2._id.toString(),
      true
    );
    if (result.marriage) {
      console.log(`  ✅ 求婚成功！婚姻ID: ${result.marriage._id}`);
      console.log(`  初始恩爱值: ${result.marriage.loveValue}\n`);

      await delay(500);

      console.log('💑 --- 步骤 5: 婚姻系统 - 增加恩爱值 ---');
      let marriage = await marriageService.addLoveValue(result.marriage._id.toString(), 280);
      console.log(`  当前恩爱值: ${marriage.loveValue}`);
      console.log(`  已解锁技能: ${marriage.coupleSkills.length} 个`);
      marriage.coupleSkills.forEach(s => console.log(`    - ${s}`));
      console.log(`  已解锁副本: ${marriage.unlockedDungeons.length} 个`);
      marriage.unlockedDungeons.forEach(d => console.log(`    - ${d}`));

      await delay(500);
      console.log('\n📅 --- 步骤 6: 每日恩爱值更新 (触发随机事件) ---');
      const dailyResult = await marriageService.processDailyUpdate(marriage._id.toString());
      const eventDesc = await marriageService.getDailyEventDescription(
        dailyResult.event,
        dailyResult.effect
      );
      console.log(`  事件: ${eventDesc}`);
      console.log(`  今日获得恩爱值: ${dailyResult.loveGained}`);
      if (dailyResult.newSkills.length > 0) {
        console.log(`  🎉 新解锁技能: ${dailyResult.newSkills.join(', ')}`);
      }
      if (dailyResult.newDungeons.length > 0) {
        console.log(`  🎉 新解锁副本: ${dailyResult.newDungeons.join(', ')}`);
      }

      const multiplier = await marriageService.getTaskRewardMultiplier(marriage._id.toString());
      console.log(`  当前任务收益倍率: ${multiplier}x\n`);

      await delay(500);

      console.log('💒 --- 步骤 7: 筹备婚礼 ---');
      const styles = weddingService.getWeddingStyles();
      console.log('  可选婚礼风格:');
      Object.entries(styles).forEach(([key, s]) => {
        console.log(`    - ${key}: ${s.name} (基础豪华度: ${s.baseLuxury}) - ${s.description}`);
      });

      const decorations = weddingService.getAvailableDecorations();
      console.log(`\n  可选装饰数量: ${decorations.length} 种`);

      const wedding = await weddingService.createWedding(
        p1._id.toString(),
        WeddingStyle.CRYSTAL_PALACE,
        ['d1', 'd2', 'd4', 'd5', 'd9'],
        Date.now() + 3600000
      );
      console.log(`\n  ✅ 婚礼创建成功！`);
      console.log(`  婚礼ID: ${wedding._id}`);
      console.log(`  婚礼风格: ${wedding.style}`);
      console.log(`  豪华度: ${wedding.luxuryScore}`);
      console.log(`  婚礼时间: ${new Date(wedding.weddingTime).toLocaleString()}`);
      console.log(`  使用装饰: ${wedding.decorations.map(d => d.name).join(', ')}\n`);

      await delay(500);

      console.log('🎁 --- 步骤 8: 宾客送礼 & 互动 ---');
      await playerService.createPlayer('宾客甲', 50);
      await playerService.createPlayer('宾客乙', 45);

      const allPlayers = await playerService.listPlayers(1, 10);
      const guest1 = allPlayers.players.find(p => p.name === '宾客甲');
      const guest2 = allPlayers.players.find(p => p.name === '宾客乙');

      if (guest1 && guest2) {
        const gift1 = await weddingService.sendGift(wedding._id.toString(), guest1._id.toString(), 'gem');
        const gift2 = await weddingService.sendGift(wedding._id.toString(), guest2._id.toString(), 'artifact');
        console.log(`  ${gift1.guestName} 送出了 ${gift1.giftType} (价值: ${gift1.giftValue})`);
        console.log(`  ${gift2.guestName} 送出了 ${gift2.giftType} (价值: ${gift2.giftValue})`);

        await weddingService.interact(wedding._id.toString(), guest1._id.toString(), 'bless');
        const interact = await weddingService.interact(wedding._id.toString(), guest2._id.toString(), 'fireworks');
        console.log(`  宾客互动获得 ${interact.points} 祝福积分\n`);
      }

      const stats = await weddingService.getRealTimeStats(wedding._id.toString());
      console.log('📊 婚礼实时统计:');
      console.log(`  豪华度: ${stats.luxuryScore}`);
      console.log(`  祝福积分: ${stats.blessingPoints}`);
      console.log(`  礼金总额: ${stats.totalGifts}`);
      console.log(`  宾客人数: ${stats.guestCount}`);
      console.log(`  互动次数: ${stats.interactionCount}`);
      console.log(`  距离开始: ${Math.floor(stats.timeRemaining / 1000)} 秒`);

      await delay(500);
      console.log('\n📢 --- 步骤 9: 全服公告婚礼 ---');
      const announcement = await weddingService.announceWedding(wedding._id.toString());
      console.log(`  ${announcement.message}\n`);
    } else {
      console.log(`  ❌ 求婚结果: ${result.proposal.status}`);
    }

    await delay(500);

    console.log('🏰 --- 步骤 10: 创建公会 & 婚庆堂 ---');
    const guildLeader = await playerService.createPlayer('公会会长', 95);
    const viceLeader = await playerService.createPlayer('公会副会长', 90);
    const member = await playerService.createPlayer('普通成员', 65);

    const guild = await guildService.createGuild('演示公会', guildLeader._id.toString());
    await guildService.addMember(guild._id.toString(), viceLeader._id.toString(), GuildRole.VICE_LEADER);
    await guildService.addMember(guild._id.toString(), member._id.toString(), GuildRole.MEMBER);

    console.log(`  ✅ 公会创建成功: ${guild.name}`);
    console.log(`  公会ID: ${guild._id}`);
    console.log(`  成员数量: ${guild.members.length}`);
    console.log(`  婚庆堂等级: ${guild.weddingHall?.level || 1}`);
    console.log(`  豪华度加成: +${guild.weddingHall?.luxuryBonus || 0}`);
    console.log(`  副本收益加成: +${Math.round((guild.weddingHall?.dungeonBonus || 0) * 100)}%\n`);

    await delay(500);

    console.log('💰 --- 步骤 11: 贡献公会 & 申请升级婚庆堂 ---');
    await guildService.contribute(guild._id.toString(), member._id.toString(), 2500);
    const upgradeReq = guildService.getUpgradeRequirements(guild.weddingHall?.level || 1);
    console.log(`  升级需求: Lv.${upgradeReq.targetLevel}, 贡献 ${upgradeReq.requiredContribution}`);

    try {
      await guildService.requestHallUpgrade(guild._id.toString(), guildLeader._id.toString());
      console.log('  升级申请已提交 (需要会长/副会长审批)');
      await guildService.approveHallUpgrade(
        guild._id.toString(),
        viceLeader._id.toString(),
        true
      );
      console.log('  副会长已批准');
      const updatedGuild = await guildService.getGuild(guild._id.toString());
      console.log(`  ✅ 婚庆堂升级成功！当前等级: ${updatedGuild.weddingHall?.level}`);
      console.log(`  新豪华度加成: +${updatedGuild.weddingHall?.luxuryBonus}`);
      console.log(`  新副本收益加成: +${Math.round((updatedGuild.weddingHall?.dungeonBonus || 0) * 100)}%\n`);
    } catch (e: any) {
      console.log(`  升级提示: ${e.message}\n`);
    }

    await delay(500);

    console.log('🏆 --- 步骤 12: 更新排行榜 ---');
    await rankingService.updateAllRankings();
    const rankTypes = rankingService.getRankTypes();
    for (const rt of rankTypes) {
      const top5 = await rankingService.getTopNRanking(rt.type as any, 5);
      console.log(`\n  【${rt.name}】TOP 5:`);
      top5.forEach(e => {
        console.log(`    ${e.rank}. ${e.targetName} - ${e.value}`);
      });
    }

    await delay(500);

    console.log('\n📊 --- 步骤 13: 生成每周姻缘报告 ---');
    const report = await reportService.generateWeeklyReport();
    console.log(`  报告ID: ${report._id}`);
    console.log(`  报告周期: ${report.weekStart.toLocaleDateString()} - ${report.weekEnd.toLocaleDateString()}`);
    console.log(`  本周婚礼数: ${report.totalWeddings}`);
    console.log(`  本周新增婚姻: ${report.totalMarriages}`);
    console.log(`  婚礼风格统计:`);
    const styleNames: Record<string, string> = {
      fantasy_forest: '梦幻森林',
      crystal_palace: '水晶宫殿',
      flame_ceremony: '烈焰圣典',
      ocean_depths: '深海誓言',
      starry_night: '星空夜语',
      ancient_dragon: '神龙古礼'
    };
    Object.entries(report.weddingStyleHeatmap || {}).forEach(([style, count]) => {
      console.log(`    - ${styleNames[style] || style}: ${count} 场`);
    });
    console.log(`  交易走势: ${report.transactionTrend.join(', ')}`);

    console.log('\n📄 尝试生成PDF报告...');
    try {
      const pdfPath = await reportService.saveReportPdf(report._id.toString());
      console.log(`  ✅ PDF报告已保存: ${pdfPath}`);
      console.log(`  下载链接: /api/reports/${report._id}/download`);
    } catch (pdfError: any) {
      console.log(`  ⚠️ PDF生成跳过: ${pdfError.message}`);
    }

    console.log('\n' + '='.repeat(70));
    console.log('🎉 全部功能演示完成！');
    console.log('='.repeat(70));
    console.log('\n📚 可用API端点:');
    console.log('  GET    /api                          - API总览');
    console.log('  POST   /api/players                  - 创建玩家');
    console.log('  GET    /api/players/:id              - 获取玩家信息');
    console.log('  POST   /api/proposals                - 创建求婚');
    console.log('  POST   /api/proposals/:id/respond    - 回应求婚');
    console.log('  GET    /api/marriages/player/:id     - 获取婚姻信息');
    console.log('  POST   /api/marriages/love           - 增加恩爱值');
    console.log('  POST   /api/weddings                 - 举办婚礼');
    console.log('  GET    /api/weddings/:id/stats       - 婚礼实时数据');
    console.log('  POST   /api/weddings/:id/announce    - 全服公告');
    console.log('  POST   /api/guilds                   - 创建公会');
    console.log('  POST   /api/guilds/hall/upgrade-request  - 申请升级婚庆堂');
    console.log('  GET    /api/rankings/:type           - 获取排行榜');
    console.log('  GET    /api/reports/current          - 当前周报告');
    console.log('  GET    /api/reports/:id/download     - 下载PDF报告');

  } catch (error) {
    console.error('\n❌ 演示过程出错:', error);
  } finally {
    await mongoose.disconnect();
  }
};

demo();
