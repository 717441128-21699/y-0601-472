import mongoose, { Schema, Document } from 'mongoose';
import { Proposal, ProposalEventType, ItemQuality } from '../types';

export interface IProposal extends Document, Omit<Proposal, '_id'> {}

const TokenItemSchema = new Schema({
  itemId: { type: String, required: true },
  itemName: { type: String, required: true },
  quality: {
    type: String,
    enum: Object.values(ItemQuality),
    required: true
  },
  quantity: { type: Number, required: true, default: 1 },
  isToken: { type: Boolean, default: true }
}, { _id: false });

const ProposalSchema = new Schema({
  proposerId: { type: Schema.Types.ObjectId, ref: 'Player', required: true, index: true },
  targetId: { type: Schema.Types.ObjectId, ref: 'Player', required: true, index: true },
  tokenItem: { type: TokenItemSchema, required: true },
  intimacy: { type: Number, required: true, min: 0 },
  successRate: { type: Number, required: true, min: 0, max: 1 },
  eventType: {
    type: String,
    enum: Object.values(ProposalEventType),
    default: ProposalEventType.NORMAL,
    required: true
  },
  eventEffect: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'failed'],
    default: 'pending',
    required: true,
    index: true
  },
  createdAt: { type: Date, default: Date.now, index: true }
}, {
  timestamps: true
});

ProposalSchema.index({ proposerId: 1, status: 1 });
ProposalSchema.index({ targetId: 1, status: 1 });

export const ProposalModel = mongoose.model<IProposal>('Proposal', ProposalSchema);
