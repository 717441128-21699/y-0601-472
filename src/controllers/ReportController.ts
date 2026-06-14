import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { reportService } from '../services/ReportService';
import * as path from 'path';
import * as fs from 'fs';

export const ReportController = {
  generateWeeklyReport: asyncHandler(async (req: Request, res: Response) => {
    const date = req.body.date ? new Date(req.body.date) : undefined;
    const report = await reportService.generateWeeklyReport(date);
    res.status(201).json({
      success: true,
      data: report
    });
  }),

  getWeeklyReport: asyncHandler(async (req: Request, res: Response) => {
    const date = req.query.date ? new Date(req.query.date as string) : undefined;
    const report = await reportService.getWeeklyReport(date);
    res.json({
      success: true,
      data: report
    });
  }),

  getReportById: asyncHandler(async (req: Request, res: Response) => {
    const report = await reportService.getWeeklyReport();
    const reports = await reportService.listReports(1, 100);
    const target = reports.reports.find((r: any) => r._id.toString() === req.params.id);
    if (!target) {
      return res.status(404).json({ success: false, error: '报告不存在' });
    }
    res.json({
      success: true,
      data: target
    });
  }),

  listReports: asyncHandler(async (req: Request, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const result = await reportService.listReports(page, limit);
    res.json({
      success: true,
      data: result
    });
  }),

  downloadReportPdf: asyncHandler(async (req: Request, res: Response) => {
    const pdfBuffer = await reportService.generateReportPdf(req.params.id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="weekly_report_${req.params.id}.pdf"`
    );
    res.send(pdfBuffer);
  }),

  generateAndSavePdf: asyncHandler(async (req: Request, res: Response) => {
    const filePath = await reportService.saveReportPdf(req.params.id);
    res.json({
      success: true,
      message: 'PDF已生成并保存',
      filePath,
      downloadUrl: `/api/reports/${req.params.id}/pdf`
    });
  }),

  viewReportPdf: asyncHandler(async (req: Request, res: Response) => {
    const reportsDir = path.join(process.cwd(), 'reports');
    const filePath = path.join(reportsDir, `report_${req.params.id}.pdf`);

    if (!fs.existsSync(filePath)) {
      await reportService.saveReportPdf(req.params.id);
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.sendFile(filePath);
  })
};
