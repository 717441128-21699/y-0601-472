import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/magic_wedding',
  env: process.env.NODE_ENV || 'development',

  proposal: {
    baseSuccessRate: 0.3,
    intimacyWeight: 0.004,
    qualityBonus: {
      common: 0,
      uncommon: 0.1,
      rare: 0.2,
      epic: 0.35,
      legendary: 0.5
    },
    eventChance: 0.15,
    loveTribulationPenalty: -0.3,
    heavenlyBlessingBonus: 0.3
  },

  marriage: {
    baseDailyLoveValue: 10,
    sweetMomentBonus: 20,
    coldWarPenalty: -15,
    dailyEventChance: 0.25,
    skillUnlockLoveValue: [100, 500, 1000, 2000, 5000],
    dungeonUnlockLoveValue: [300, 800, 1500, 3000]
  },

  wedding: {
    styleBaseLuxury: {
      fantasy_forest: 50,
      crystal_palace: 80,
      flame_ceremony: 60,
      ocean_depths: 70,
      starry_night: 75,
      ancient_dragon: 100
    },
    countdownSeconds: 3600,
    blessingPerInteraction: 5,
    baseGiftValue: 10
  },

  guildHall: {
    baseLuxuryBonus: 5,
    luxuryBonusPerLevel: 10,
    baseDungeonBonus: 0.02,
    dungeonBonusPerLevel: 0.03,
    upgradeContributionPerLevel: 1000,
    requiredApprovals: 2
  },

  ranking: {
    maxEntries: 100,
    updateIntervalMinutes: 10
  }
};
