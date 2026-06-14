import { Router } from 'express';
import { ProposalController } from '../controllers/ProposalController';

const router = Router();

router.post('/', ProposalController.createProposal);
router.post('/:id/respond', ProposalController.respondProposal);
router.get('/:id', ProposalController.getProposal);
router.get('/pending/:playerId', ProposalController.listPendingProposals);
router.get('/history/:playerId', ProposalController.getProposalHistory);

export default router;
