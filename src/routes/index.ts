import { Router, Request, Response } from 'express';
import playerRoutes from './player.routes';
import proposalRoutes from './proposal.routes';
import marriageRoutes from './marriage.routes';
import weddingRoutes from './wedding.routes';
import guildRoutes from './guild.routes';
import rankingRoutes from './ranking.routes';
import reportRoutes from './report.routes';
import schedulerRoutes from './scheduler.routes';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  res.json({
    name: 'Magic Wedding System API',
    version: '1.0.0',
    description: '多人在线魔法世界婚礼系统',
    endpoints: {
      players: '/api/players',
      proposals: '/api/proposals',
      marriages: '/api/marriages',
      weddings: '/api/weddings',
      guilds: '/api/guilds',
      rankings: '/api/rankings',
      reports: '/api/reports',
      scheduler: '/api/scheduler'
    }
  });
});

router.use('/players', playerRoutes);
router.use('/proposals', proposalRoutes);
router.use('/marriages', marriageRoutes);
router.use('/weddings', weddingRoutes);
router.use('/guilds', guildRoutes);
router.use('/rankings', rankingRoutes);
router.use('/reports', reportRoutes);
router.use('/scheduler', schedulerRoutes);

export default router;
