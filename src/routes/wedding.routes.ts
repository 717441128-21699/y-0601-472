import { Router } from 'express';
import { WeddingController } from '../controllers/WeddingController';

const router = Router();

router.get('/styles', WeddingController.getWeddingStyles);
router.get('/decorations', WeddingController.getAvailableDecorations);
router.get('/upcoming', WeddingController.listUpcomingWeddings);
router.post('/', WeddingController.createWedding);
router.get('/:id', WeddingController.getWedding);
router.get('/player/:playerId', WeddingController.getWeddingByPlayer);
router.get('/history/:playerId', WeddingController.getWeddingHistory);
router.post('/:id/start', WeddingController.startWedding);
router.post('/:id/complete', WeddingController.completeWedding);
router.post('/:id/cancel', WeddingController.cancelWedding);
router.post('/:id/gift', WeddingController.sendGift);
router.post('/:id/interact', WeddingController.interact);
router.post('/:id/announce', WeddingController.announceWedding);
router.get('/:id/stats', WeddingController.getRealTimeStats);

export default router;
