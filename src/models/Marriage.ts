import mongoose, { Schema, Document } from 'mongoose';
import { Marriage, DailyEventType } from '../types';

export interface IMarriage extends Document, Omit<Marriage, '_id'> {}

const MarriageSchema = new Schema({
  player1Id: { type: Schema.Types.ObjectId, ref: 'Player', required: true, index: true },
  player2Id: { type: Schema.Types.ObjectId, ref: 'Player', required: true, index: true },
  loveValue: { type: Number, required: true, default: 0, min: 0, index: true },
  dailyLoveValue: { type: Number, required: true, default: 0 },
  coupleSkills: [{ type: String }],
  unlockedDungeons: [{ type: String }],
  dailyEvent: {
    type: String,
    enum: Object.values(DailyEventType),
    default: DailyEventType.NORMAL,
    required: true
  },
  dailyEventEffect: { type: Number, default: 0 },
  lastDailyUpdate: { type: Date, default: Date.now },
  weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding' },
  marriedAt: { type: Date, default: Date.now, index: true }
}, {
  timestamps: true
});

MarriageSchema.index({ player1Id: 1, player2Id: 1 }, { unique: true });
MarriageSchema.index({ loveValue: -1 });

export const MarriageModel = mongoose.model<IMarriage>('Marriage', MarriageSchema);
