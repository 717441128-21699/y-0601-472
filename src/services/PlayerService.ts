import { PlayerModel, IPlayer } from '../models/Player';
import { AppError } from '../middleware/errorHandler';
import { MarriageStatus, InventoryItem } from '../types';

export class PlayerService {
  async createPlayer(name: string, level: number = 1): Promise<IPlayer> {
    const existing = await PlayerModel.findOne({ name });
    if (existing) {
      throw new AppError('玩家名称已存在', 409);
    }

    const player = new PlayerModel({
      name,
      level,
      marriageStatus: MarriageStatus.SINGLE,
      intimacy: {},
      inventory: [],
      skills: []
    });

    return await player.save();
  }

  async getPlayer(playerId: string): Promise<IPlayer> {
    const player = await PlayerModel.findById(playerId);
    if (!player) {
      throw new AppError('玩家不存在', 404);
    }
    return player;
  }

  async getPlayerByName(name: string): Promise<IPlayer | null> {
    return await PlayerModel.findOne({ name });
  }

  async addIntimacy(player1Id: string, player2Id: string, amount: number): Promise<void> {
    const [p1, p2] = await Promise.all([
      this.getPlayer(player1Id),
      this.getPlayer(player2Id)
    ]);

    const p1Intimacy = (p1.intimacy as any).get(player2Id) || 0;
    const p2Intimacy = (p2.intimacy as any).get(player1Id) || 0;

    (p1.intimacy as any).set(player2Id, Math.max(0, p1Intimacy + amount));
    (p2.intimacy as any).set(player1Id, Math.max(0, p2Intimacy + amount));

    await Promise.all([p1.save(), p2.save()]);
  }

  async getIntimacy(player1Id: string, player2Id: string): Promise<number> {
    const p1 = await this.getPlayer(player1Id);
    return ((p1.intimacy as any).get(player2Id) || 0) as number;
  }

  async addItem(playerId: string, item: InventoryItem): Promise<void> {
    const player = await this.getPlayer(playerId);
    const existingIdx = player.inventory.findIndex(
      i => i.itemId === item.itemId
    );

    if (existingIdx >= 0) {
      player.inventory[existingIdx].quantity += item.quantity;
    } else {
      player.inventory.push({ ...item });
    }

    await player.save();
  }

  async removeItem(playerId: string, itemId: string, quantity: number = 1): Promise<InventoryItem> {
    const player = await this.getPlayer(playerId);
    const idx = player.inventory.findIndex(i => i.itemId === itemId);

    if (idx < 0) {
      throw new AppError('道具不存在', 404);
    }

    if (player.inventory[idx].quantity < quantity) {
      throw new AppError('道具数量不足', 400);
    }

    const removedItem = { ...player.inventory[idx] };
    player.inventory[idx].quantity -= quantity;

    if (player.inventory[idx].quantity <= 0) {
      player.inventory.splice(idx, 1);
    }

    await player.save();
    removedItem.quantity = quantity;
    return removedItem;
  }

  async getInventory(playerId: string): Promise<InventoryItem[]> {
    const player = await this.getPlayer(playerId);
    return player.inventory;
  }

  async updateMarriageStatus(
    playerId: string,
    status: MarriageStatus,
    spouseId?: string
  ): Promise<IPlayer> {
    const player = await this.getPlayer(playerId);
    player.marriageStatus = status;
    player.spouseId = spouseId;
    return await player.save();
  }

  async addSkill(playerId: string, skill: string): Promise<void> {
    const player = await this.getPlayer(playerId);
    if (!player.skills.includes(skill)) {
      player.skills.push(skill);
      await player.save();
    }
  }

  async updateLevel(playerId: string, level: number): Promise<IPlayer> {
    const player = await this.getPlayer(playerId);
    player.level = level;
    return await player.save();
  }

  async listPlayers(page: number = 1, limit: number = 20): Promise<{ players: IPlayer[]; total: number }> {
    const skip = (page - 1) * limit;
    const [players, total] = await Promise.all([
      PlayerModel.find().skip(skip).limit(limit).sort({ createdAt: -1 }),
      PlayerModel.countDocuments()
    ]);
    return { players, total };
  }
}

export const playerService = new PlayerService();
