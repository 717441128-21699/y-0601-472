import { Router } from 'express';
import { GuildController } from '../controllers/GuildController';

const router = Router();

router.get('/', GuildController.listGuilds);
router.get('/upgrade-requirements', GuildController.getUpgradeRequirements);
router.post('/', GuildController.createGuild);
router.get('/:id', GuildController.getGuild);
router.get('/name/:name', GuildController.getGuildByName);
router.get('/player/:playerId', GuildController.getPlayerGuild);
router.post('/member/add', GuildController.addMember);
router.post('/member/remove', GuildController.removeMember);
router.post('/member/role', GuildController.setMemberRole);
router.post('/contribute', GuildController.contribute);
router.get('/:id/hall', GuildController.getWeddingHall);
router.get('/:id/bonus', GuildController.getHallBonus);
router.post('/hall/upgrade-request', GuildController.requestHallUpgrade);
router.post('/hall/upgrade-approve', GuildController.approveHallUpgrade);

export default router;
