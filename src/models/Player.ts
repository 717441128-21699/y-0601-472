import mongoose, { Schema, Document } from 'mongoose';
import { Player, MarriageStatus, ItemQuality } from '../types';

export interface IPlayer extends Document, Omit<Player, '_id'> {}

const InventoryItemSchema = new Schema({
  itemId: { type: String, required: true },
  itemName: { type: String, required: true },
  quality: {
    type: String,
    enum: Object.values(ItemQuality),
    required: true
  },
  quantity: { type: Number, required: true, default: 1 },
  isToken: { type: Boolean, default: false }
}, { _id: false });

const PlayerSchema = new Schema({
  name: { type: String, required: true, unique: true, index: true },
  level: { type: Number, required: true, default: 1 },
  guildId: { type: Schema.Types.ObjectId, ref: 'Guild' },
  marriageStatus: {
    type: String,
    enum: Object.values(MarriageStatus),
    default: MarriageStatus.SINGLE,
    required: true
  },
  spouseId: { type: Schema.Types.ObjectId, ref: 'Player' },
  intimacy: {
    type: Map,
    of: Number,
    default: {}
  },
  inventory: [InventoryItemSchema],
  skills: [{ type: String }],
  createdAt: { type: Date, default: Date.now }
}, {
  timestamps: true
});

PlayerSchema.index({ marriageStatus: 1 });
PlayerSchema.index({ guildId: 1 });

export const PlayerModel = mongoose.model<IPlayer>('Player', PlayerSchema);
