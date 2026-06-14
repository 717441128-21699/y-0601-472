import { ItemQuality, ProposalEventType, DailyEventType } from '../types';
import { config } from '../config';

export const getRandomInt = (min: number, max: number): number => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

export const getRandomFloat = (min: number, max: number): number => {
  return Math.random() * (max - min) + min;
};

export const pickRandom = <T>(arr: T[]): T => {
  return arr[Math.floor(Math.random() * arr.length)];
};

export const chance = (probability: number): boolean => {
  return Math.random() < probability;
};

export const getQualityBonus = (quality: ItemQuality): number => {
  return config.proposal.qualityBonus[quality] || 0;
};

export const calculateProposalSuccessRate = (
  intimacy: number,
  tokenQuality: ItemQuality
): { baseRate: number; eventType: ProposalEventType; eventEffect: number; finalRate: number } => {
  const baseRate = Math.min(
    0.95,
    config.proposal.baseSuccessRate +
    intimacy * config.proposal.intimacyWeight +
    getQualityBonus(tokenQuality)
  );

  let eventType: ProposalEventType = ProposalEventType.NORMAL;
  let eventEffect = 0;

  if (chance(config.proposal.eventChance)) {
    if (chance(0.5)) {
      eventType = ProposalEventType.LOVE_TRIBULATION;
      eventEffect = config.proposal.loveTribulationPenalty;
    } else {
      eventType = ProposalEventType.HEAVENLY_BLESSING;
      eventEffect = config.proposal.heavenlyBlessingBonus;
    }
  }

  const finalRate = Math.max(0.01, Math.min(0.99, baseRate + eventEffect));

  return { baseRate, eventType, eventEffect, finalRate };
};

export const rollProposal = (successRate: number): boolean => {
  return chance(successRate);
};

export const generateDailyEvent = (): { eventType: DailyEventType; effect: number } => {
  if (!chance(config.marriage.dailyEventChance)) {
    return { eventType: DailyEventType.NORMAL, effect: 0 };
  }

  if (chance(0.5)) {
    return {
      eventType: DailyEventType.SWEET_MOMENT,
      effect: config.marriage.sweetMomentBonus
    };
  } else {
    return {
      eventType: DailyEventType.COLD_WAR,
      effect: config.marriage.coldWarPenalty
    };
  }
};

export const calculateDailyLoveValue = (): number => {
  const base = config.marriage.baseDailyLoveValue;
  const { effect } = generateDailyEvent();
  return Math.max(0, base + effect);
};

export const formatDate = (date: Date): string => {
  return date.toISOString().split('T')[0];
};

export const getWeekRange = (date: Date = new Date()): { start: Date; end: Date } => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const start = new Date(d.setDate(diff));
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { start, end };
};
