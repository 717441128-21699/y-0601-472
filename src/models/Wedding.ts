import mongoose, { Schema, Document } from 'mongoose';
import { Wedding, WeddingStyle, WeddingStatus } from '../types';

export interface IWedding extends Document, Omit<Wedding, '_id'> {}

const WeddingDecorationSchema = new Schema({
  decorationId: { type: String, required: true },
  name: { type: String, required: true },
  category: { type: String, required: true },
  luxuryBonus: { type: Number, required: true, default: 0 },
  cost: { type: Number, required: true, default: 0 }
}, { _id: false });

const GuestGiftSchema = new Schema({
  guestId: { type: Schema.Types.ObjectId, ref: 'Player', required: true },
  guestName: { type: String, required: true },
  giftType: { type: String, required: true },
  giftValue: { type: Number, required: true, default: 0 },
  giftedAt: { type: Date, default: Date.now }
}, { _id: false });

const WeddingInteractionSchema = new Schema({
  playerId: { type: Schema.Types.ObjectId, ref: 'Player', required: true },
  playerName: { type: String, required: true },
  action: { type: String, required: true },
  points: { type: Number, required: true, default: 0 },
  timestamp: { type: Date, default: Date.now }
}, { _id: false });

const WeddingSchema = new Schema({
  coupleId: { type: Schema.Types.ObjectId, ref: 'Marriage', required: true, index: true },
  player1Id: { type: Schema.Types.ObjectId, ref: 'Player', required: true, index: true },
  player2Id: { type: Schema.Types.ObjectId, ref: 'Player', required: true, index: true },
  style: {
    type: String,
    enum: Object.values(WeddingStyle),
    required: true
  },
  decorations: [WeddingDecorationSchema],
  luxuryScore: { type: Number, required: true, default: 0, index: true },
  guestGifts: [GuestGiftSchema],
  totalGifts: { type: Number, required: true, default: 0 },
  blessingPoints: { type: Number, required: true, default: 0, index: true },
  interactions: [WeddingInteractionSchema],
  countdownStart: { type: Date, required: true },
  weddingTime: { type: Date, required: true, index: true },
  status: {
    type: String,
    enum: Object.values(WeddingStatus),
    default: WeddingStatus.PLANNED,
    required: true,
    index: true
  },
  serverAnnounced: { type: Boolean, default: false },
  guildId: { type: Schema.Types.ObjectId, ref: 'Guild' }
}, {
  timestamps: true
});

WeddingSchema.index({ status: 1, weddingTime: 1 });
WeddingSchema.index({ blessingPoints: -1 });
WeddingSchema.index({ luxuryScore: -1 });

export const WeddingModel = mongoose.model<IWedding>('Wedding', WeddingSchema);
