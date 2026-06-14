import { Router } from 'express';
import { SchedulerController } from '../controllers/SchedulerController';

const router = Router();

router.get('/tasks', SchedulerController.getAvailableTasks);
router.get('/status', SchedulerController.status);
router.post('/start', SchedulerController.start);
router.post('/stop', SchedulerController.stop);
router.post('/trigger', SchedulerController.triggerTask);

export default router;
