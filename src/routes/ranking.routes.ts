import { Router } from 'express';
import { RankingController } from '../controllers/RankingController';

const router = Router();

router.get('/types', RankingController.getRankTypes);
router.get('/:type', RankingController.getRanking);
router.get('/:type/top/:n', RankingController.getTopNRanking);
router.get('/player/:playerId', RankingController.getPlayerRank);
router.get('/guild/:guildId', RankingController.getGuildRank);
router.post('/refresh-all', RankingController.updateAllRankings);

export default router;
