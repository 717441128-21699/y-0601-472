import { Router } from 'express';
import { PlayerController } from '../controllers/PlayerController';

const router = Router();

router.post('/', PlayerController.createPlayer);
router.get('/', PlayerController.listPlayers);
router.get('/:id', PlayerController.getPlayer);
router.get('/name/:name', PlayerController.getPlayerByName);
router.put('/:id/level', PlayerController.updateLevel);
router.post('/intimacy', PlayerController.addIntimacy);
router.get('/:player1Id/intimacy/:player2Id', PlayerController.getIntimacy);
router.post('/:id/inventory', PlayerController.addItem);
router.get('/:id/inventory', PlayerController.getInventory);

export default router;
