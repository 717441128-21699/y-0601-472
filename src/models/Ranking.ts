import mongoose, { Schema, Document } from 'mongoose';
import { Ranking, WeeklyReport, WeddingStyle } from '../types';

export interface IRanking extends Document, Omit<Ranking, '_id'> {}

const RankingEntrySchema = new Schema({
  targetId: { type: Schema.Types.ObjectId, required: true },
  targetName: { type: String, required: true },
  value: { type: Number, required: true },
  rank: { type: Number, required: true }
}, { _id: false });

const RankingSchema = new Schema({
  rankType: {
    type: String,
    enum: ['love_value', 'wedding_count', 'guild_contribution'],
    required: true,
    unique: true,
    index: true
  },
  entries: [RankingEntrySchema],
  updatedAt: { type: Date, default: Date.now, index: true }
}, {
  timestamps: true
});

export const RankingModel = mongoose.model<IRanking>('Ranking', RankingSchema);

export interface IWeeklyReport extends Document, Omit<WeeklyReport, '_id'> {}

const WeeklyReportSchema = new Schema({
  weekStart: { type: Date, required: true, index: true },
  weekEnd: { type: Date, required: true },
  weddingStyleHeatmap: {
    type: Map,
    of: Number,
    default: {}
  },
  loveValueCurves: {
    type: Map,
    of: [Number],
    default: {}
  },
  transactionTrend: [{ type: Number }],
  totalWeddings: { type: Number, required: true, default: 0 },
  totalMarriages: { type: Number, required: true, default: 0 },
  generatedAt: { type: Date, default: Date.now },
  pdfUrl: { type: String }
}, {
  timestamps: true
});

WeeklyReportSchema.index({ weekStart: 1, weekEnd: 1 }, { unique: true });

export const WeeklyReportModel = mongoose.model<IWeeklyReport>('WeeklyReport', WeeklyReportSchema);
