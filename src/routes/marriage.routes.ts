import { Router } from 'express';
import { MarriageController } from '../controllers/MarriageController';

const router = Router();

router.get('/', MarriageController.getAllMarriages);
router.get('/player/:playerId', MarriageController.getMarriage);
router.get('/:id', MarriageController.getMarriageById);
router.post('/love', MarriageController.addLoveValue);
router.post('/:id/daily-update', MarriageController.processDailyUpdate);
router.post('/divorce', MarriageController.divorce);
router.get('/:id/skills', MarriageController.getCoupleSkills);
router.get('/:id/dungeons', MarriageController.getUnlockedDungeons);
router.get('/meta/skills', MarriageController.getAvailableSkills);
router.get('/meta/dungeons', MarriageController.getAvailableDungeons);

export default router;
