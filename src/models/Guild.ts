import mongoose, { Schema, Document } from 'mongoose';
import { Guild, GuildRole, ApprovalStatus } from '../types';

export interface IGuild extends Document, Omit<Guild, '_id'> {}

const GuildMemberSchema = new Schema({
  playerId: { type: Schema.Types.ObjectId, ref: 'Player', required: true },
  playerName: { type: String, required: true },
  role: {
    type: String,
    enum: Object.values(GuildRole),
    default: GuildRole.MEMBER,
    required: true
  },
  contribution: { type: Number, required: true, default: 0 },
  joinedAt: { type: Date, default: Date.now }
}, { _id: false });

const PendingUpgradeSchema = new Schema({
  targetLevel: { type: Number, required: true },
  requiredContribution: { type: Number, required: true },
  currentContribution: { type: Number, required: true, default: 0 },
  status: {
    type: String,
    enum: Object.values(ApprovalStatus),
    default: ApprovalStatus.PENDING,
    required: true
  },
  requestedBy: { type: Schema.Types.ObjectId, ref: 'Player', required: true },
  requestedAt: { type: Date, default: Date.now },
  approvals: [{ type: Schema.Types.ObjectId, ref: 'Player' }]
}, { _id: false });

const GuildWeddingHallSchema = new Schema({
  level: { type: Number, required: true, default: 1 },
  upgradeContribution: { type: Number, required: true, default: 0 },
  luxuryBonus: { type: Number, required: true, default: 0 },
  dungeonBonus: { type: Number, required: true, default: 0 },
  pendingUpgrade: PendingUpgradeSchema
}, { _id: false });

const GuildSchema = new Schema({
  name: { type: String, required: true, unique: true, index: true },
  level: { type: Number, required: true, default: 1 },
  members: [GuildMemberSchema],
  weddingHall: GuildWeddingHallSchema,
  totalContribution: { type: Number, required: true, default: 0 },
  createdAt: { type: Date, default: Date.now }
}, {
  timestamps: true
});

GuildSchema.index({ totalContribution: -1 });

export const GuildModel = mongoose.model<IGuild>('Guild', GuildSchema);
