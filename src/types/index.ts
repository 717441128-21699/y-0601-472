export enum ItemQuality {
  COMMON = 'common',
  UNCOMMON = 'uncommon',
  RARE = 'rare',
  EPIC = 'epic',
  LEGENDARY = 'legendary'
}

export enum MarriageStatus {
  SINGLE = 'single',
  PROPOSED = 'proposed',
  MARRIED = 'married',
  DIVORCED = 'divorced'
}

export enum WeddingStyle {
  FANTASY_FOREST = 'fantasy_forest',
  CRYSTAL_PALACE = 'crystal_palace',
  FLAME_CEREMONY = 'flame_ceremony',
  OCEAN_DEPTHS = 'ocean_depths',
  STARRY_NIGHT = 'starry_night',
  ANCIENT_DRAGON = 'ancient_dragon'
}

export enum ProposalEventType {
  NORMAL = 'normal',
  LOVE_TRIBULATION = 'love_tribulation',
  HEAVENLY_BLESSING = 'heavenly_blessing'
}

export enum DailyEventType {
  NORMAL = 'normal',
  SWEET_MOMENT = 'sweet_moment',
  COLD_WAR = 'cold_war'
}

export enum WeddingStatus {
  PLANNED = 'planned',
  ONGOING = 'ongoing',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export enum GuildRole {
  MEMBER = 'member',
  VICE_LEADER = 'vice_leader',
  LEADER = 'leader'
}

export enum ApprovalStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected'
}

export interface Player {
  _id: string;
  name: string;
  level: number;
  guildId?: string;
  marriageStatus: MarriageStatus;
  spouseId?: string;
  intimacy: Record<string, number>;
  inventory: InventoryItem[];
  skills: string[];
  createdAt: Date;
}

export interface InventoryItem {
  itemId: string;
  itemName: string;
  quality: ItemQuality;
  quantity: number;
  isToken?: boolean;
}

export interface Proposal {
  _id: string;
  proposerId: string;
  targetId: string;
  tokenItem: InventoryItem;
  intimacy: number;
  successRate: number;
  eventType: ProposalEventType;
  eventEffect: number;
  status: 'pending' | 'accepted' | 'rejected' | 'failed';
  createdAt: Date;
}

export interface Marriage {
  _id: string;
  player1Id: string;
  player2Id: string;
  loveValue: number;
  dailyLoveValue: number;
  coupleSkills: string[];
  unlockedDungeons: string[];
  dailyEvent: DailyEventType;
  dailyEventEffect: number;
  lastDailyUpdate: Date;
  weddingId?: string;
  marriedAt: Date;
}

export interface Wedding {
  _id: string;
  coupleId: string;
  player1Id: string;
  player2Id: string;
  style: WeddingStyle;
  decorations: WeddingDecoration[];
  luxuryScore: number;
  guestGifts: GuestGift[];
  totalGifts: number;
  blessingPoints: number;
  interactions: WeddingInteraction[];
  countdownStart: Date;
  weddingTime: Date;
  status: WeddingStatus;
  serverAnnounced: boolean;
  guildId?: string;
}

export interface WeddingDecoration {
  decorationId: string;
  name: string;
  category: string;
  luxuryBonus: number;
  cost: number;
}

export interface GuestGift {
  guestId: string;
  guestName: string;
  giftType: string;
  giftValue: number;
  giftedAt: Date;
}

export interface WeddingInteraction {
  playerId: string;
  playerName: string;
  action: string;
  points: number;
  timestamp: Date;
}

export interface Guild {
  _id: string;
  name: string;
  level: number;
  members: GuildMember[];
  weddingHall?: GuildWeddingHall;
  totalContribution: number;
  createdAt: Date;
}

export interface GuildMember {
  playerId: string;
  playerName: string;
  role: GuildRole;
  contribution: number;
  joinedAt: Date;
}

export interface GuildWeddingHall {
  level: number;
  upgradeContribution: number;
  luxuryBonus: number;
  dungeonBonus: number;
  pendingUpgrade?: {
    targetLevel: number;
    requiredContribution: number;
    currentContribution: number;
    status: ApprovalStatus;
    requestedBy: string;
    requestedAt: Date;
    approvals: string[];
  };
}

export interface WeeklyReport {
  _id: string;
  weekStart: Date;
  weekEnd: Date;
  weddingStyleHeatmap: Record<WeddingStyle, number>;
  loveValueCurves: Record<string, number[]>;
  transactionTrend: number[];
  totalWeddings: number;
  totalMarriages: number;
  generatedAt: Date;
  pdfUrl?: string;
}

export interface Ranking {
  _id: string;
  rankType: 'love_value' | 'wedding_count' | 'guild_contribution';
  entries: RankingEntry[];
  updatedAt: Date;
}

export interface RankingEntry {
  targetId: string;
  targetName: string;
  value: number;
  rank: number;
}

export interface CoupleDungeonProgress {
  coupleId: string;
  dungeonId: string;
  bestTime: number;
  clearedCount: number;
  rewards: string[];
  lastCleared?: Date;
}
