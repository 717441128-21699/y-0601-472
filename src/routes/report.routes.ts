import { Router } from 'express';
import { ReportController } from '../controllers/ReportController';

const router = Router();

router.get('/', ReportController.listReports);
router.get('/current', ReportController.getWeeklyReport);
router.post('/generate', ReportController.generateWeeklyReport);
router.get('/:id', ReportController.getReportById);
router.get('/:id/pdf', ReportController.viewReportPdf);
router.get('/:id/download', ReportController.downloadReportPdf);
router.post('/:id/generate-pdf', ReportController.generateAndSavePdf);

export default router;
