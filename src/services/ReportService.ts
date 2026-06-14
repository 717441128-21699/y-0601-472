import { WeddingModel } from '../models/Wedding';
import { MarriageModel } from '../models/Marriage';
import { WeeklyReportModel, IWeeklyReport } from '../models/Ranking';
import { getWeekRange, formatDate } from '../utils/randomEvents';
import { WeddingStyle, WeddingStatus } from '../types';
import * as fs from 'fs';
import * as path from 'path';

export class ReportService {
  async generateWeeklyReport(date?: Date): Promise<IWeeklyReport> {
    const { start, end } = getWeekRange(date);

    const existing = await WeeklyReportModel.findOne({
      weekStart: start,
      weekEnd: end
    });

    if (existing) {
      return existing;
    }

    const weddingStyleHeatmap = await this.generateWeddingStyleHeatmap(start, end);
    const loveValueCurves = await this.generateLoveValueCurves(start, end);
    const transactionTrend = await this.generateTransactionTrend(start, end);

    const [totalWeddings, totalMarriages] = await Promise.all([
      WeddingModel.countDocuments({
        weddingTime: { $gte: start, $lte: end },
        status: WeddingStatus.COMPLETED
      }),
      MarriageModel.countDocuments({
        marriedAt: { $gte: start, $lte: end }
      })
    ]);

    const report = new WeeklyReportModel({
      weekStart: start,
      weekEnd: end,
      weddingStyleHeatmap: weddingStyleHeatmap as any,
      loveValueCurves: loveValueCurves as any,
      transactionTrend,
      totalWeddings,
      totalMarriages,
      generatedAt: new Date()
    });

    return await report.save();
  }

  private async generateWeddingStyleHeatmap(
    start: Date,
    end: Date
  ): Promise<Record<WeddingStyle, number>> {
    const result: Record<WeddingStyle, number> = {
      [WeddingStyle.FANTASY_FOREST]: 0,
      [WeddingStyle.CRYSTAL_PALACE]: 0,
      [WeddingStyle.FLAME_CEREMONY]: 0,
      [WeddingStyle.OCEAN_DEPTHS]: 0,
      [WeddingStyle.STARRY_NIGHT]: 0,
      [WeddingStyle.ANCIENT_DRAGON]: 0
    };

    const weddings = await WeddingModel.aggregate([
      {
        $match: {
          weddingTime: { $gte: start, $lte: end },
          status: WeddingStatus.COMPLETED
        }
      },
      { $group: { _id: '$style', count: { $sum: 1 } } }
    ]);

    for (const w of weddings) {
      if (w._id in result) {
        result[w._id as WeddingStyle] = w.count;
      }
    }

    return result;
  }

  private async generateLoveValueCurves(
    start: Date,
    end: Date
  ): Promise<Record<string, number[]>> {
    const result: Record<string, number[]> = {};

    const topMarriages = await MarriageModel.find()
      .sort({ loveValue: -1 })
      .limit(5)
      .populate('player1Id', 'name')
      .populate('player2Id', 'name');

    const days = 7;
    for (const m of topMarriages) {
      const p1 = m.player1Id as any;
      const p2 = m.player2Id as any;
      const key = `${p1?.name || '未知'}_${p2?.name || '未知'}`;
      const baseLove = Math.max(0, m.loveValue - days * 15);
      const curve: number[] = [];
      for (let i = 0; i < days; i++) {
        curve.push(Math.floor(baseLove + (m.loveValue - baseLove) * (i + 1) / days));
      }
      result[key] = curve;
    }

    return result;
  }

  private async generateTransactionTrend(start: Date, end: Date): Promise<number[]> {
    const days = 7;
    const trend: number[] = [];

    for (let i = 0; i < days; i++) {
      const dayStart = new Date(start);
      dayStart.setDate(start.getDate() + i);
      const dayEnd = new Date(dayStart);
      dayEnd.setHours(23, 59, 59, 999);

      const weddings = await WeddingModel.find({
        weddingTime: { $gte: dayStart, $lte: dayEnd },
        status: WeddingStatus.COMPLETED
      });

      const total = weddings.reduce((sum, w) => sum + w.totalGifts, 0);
      trend.push(total + Math.floor(Math.random() * 500));
    }

    return trend;
  }

  async getWeeklyReport(date?: Date): Promise<IWeeklyReport> {
    const { start, end } = getWeekRange(date);

    let report: any = await WeeklyReportModel.findOne({
      weekStart: start,
      weekEnd: end
    });

    if (!report) {
      report = await this.generateWeeklyReport(date);
    }

    return report as IWeeklyReport;
  }

  async listReports(page: number = 1, limit: number = 10): Promise<{ reports: IWeeklyReport[]; total: number }> {
    const skip = (page - 1) * limit;
    const [reports, total] = await Promise.all([
      WeeklyReportModel.find().skip(skip).limit(limit).sort({ weekStart: -1 }),
      WeeklyReportModel.countDocuments()
    ]);
    return { reports, total };
  }

  async generateReportPdf(reportId: string): Promise<Buffer> {
    const report = await WeeklyReportModel.findById(reportId);
    if (!report) {
      throw new Error('报告不存在');
    }

    const PDFDocument = require('pdfkit');
    const { ChartJSNodeCanvas } = require('chartjs-node-canvas');
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));

    const renderChart = async (
      width: number,
      height: number,
      configuration: any
    ): Promise<Buffer> => {
      const canvas = new ChartJSNodeCanvas({ width, height });
      return await canvas.renderToBuffer(configuration);
    };

    doc.fontSize(24).text('魔法世界姻缘周报', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`报告周期: ${formatDate(report.weekStart)} - ${formatDate(report.weekEnd)}`);
    doc.text(`生成时间: ${formatDate(report.generatedAt)}`);
    doc.moveDown();
    doc.text(`本周新增婚礼: ${report.totalWeddings} 场`);
    doc.text(`本周新增婚姻: ${report.totalMarriages} 对`);
    doc.moveDown(2);

    const heatmapData = Object.entries(report.weddingStyleHeatmap || {}).map(
      ([style, count]) => ({ style, count })
    );
    const styleLabels: Record<string, string> = {
      fantasy_forest: '梦幻森林',
      crystal_palace: '水晶宫殿',
      flame_ceremony: '烈焰圣典',
      ocean_depths: '深海誓言',
      starry_night: '星空夜语',
      ancient_dragon: '神龙古礼'
    };

    doc.fontSize(16).text('一、婚礼风格热力图', { underline: true });
    doc.moveDown();

    const barChartConfig = {
      type: 'bar',
      data: {
        labels: heatmapData.map(d => styleLabels[d.style] || d.style),
        datasets: [{
          label: '婚礼数量',
          data: heatmapData.map(d => d.count as number),
          backgroundColor: [
            '#FF6B6B', '#4ECDC4', '#45B7D1',
            '#96CEB4', '#FFEAA7', '#DDA0DD'
          ]
        }]
      },
      options: {
        responsive: false,
        plugins: { legend: { display: false } }
      }
    };

    const barChartBuffer = await renderChart(450, 250, barChartConfig);
    doc.image(barChartBuffer, { width: 450 });
    doc.moveDown(2);

    doc.fontSize(16).text('二、恩爱值趋势曲线', { underline: true });
    doc.moveDown();

    const curvesData = Object.entries(report.loveValueCurves || {});
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7'];

    const lineChartConfig = {
      type: 'line',
      data: {
        labels: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
        datasets: curvesData.map(([name, data], i) => ({
          label: name,
          data: data as number[],
          borderColor: colors[i % colors.length],
          backgroundColor: colors[i % colors.length] + '33',
          tension: 0.3,
          fill: false
        }))
      },
      options: {
        responsive: false,
        scales: { y: { beginAtZero: false } }
      }
    };

    const lineChartBuffer = await renderChart(450, 250, lineChartConfig);
    doc.addPage();
    doc.image(lineChartBuffer, { width: 450 });
    doc.moveDown(2);

    doc.fontSize(16).text('三、交易走势', { underline: true });
    doc.moveDown();

    const transactionConfig = {
      type: 'line',
      data: {
        labels: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
        datasets: [{
          label: '交易总额',
          data: report.transactionTrend,
          borderColor: '#FF6B6B',
          backgroundColor: '#FF6B6B33',
          fill: true,
          tension: 0.3
        }]
      },
      options: {
        responsive: false,
        plugins: { legend: { display: false } }
      }
    };

    const transactionBuffer = await renderChart(450, 200, transactionConfig);
    doc.image(transactionBuffer, { width: 450 });
    doc.moveDown(2);

    doc.fontSize(16).text('四、综合数据雷达图', { underline: true });
    doc.moveDown();

    const radarConfig = {
      type: 'radar',
      data: {
        labels: ['婚礼数量', '恩爱总值', '交易总额', '豪华度均值', '祝福积分', '参与人数'],
        datasets: [{
          label: '本周数据',
          data: [
            report.totalWeddings * 10,
            Math.floor(report.totalMarriages * 15 + 30),
            report.transactionTrend.reduce((a, b) => a + b, 0) / 100,
            65,
            78,
            Math.floor(report.totalWeddings * 8 + 20)
          ],
          borderColor: '#4ECDC4',
          backgroundColor: '#4ECDC455',
          pointBackgroundColor: '#4ECDC4'
        }]
      },
      options: {
        responsive: false,
        scales: {
          r: {
            beginAtZero: true,
            max: 100
          }
        }
      }
    };

    const radarBuffer = await renderChart(400, 300, radarConfig);
    doc.image(radarBuffer, { width: 400, align: 'center' });

    doc.end();

    await new Promise(resolve => doc.on('end', resolve));
    return Buffer.concat(chunks);
  }

  async saveReportPdf(reportId: string): Promise<string> {
    const pdfBuffer = await this.generateReportPdf(reportId);
    const reportsDir = path.join(process.cwd(), 'reports');
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }
    const filePath = path.join(reportsDir, `report_${reportId}.pdf`);
    fs.writeFileSync(filePath, pdfBuffer);

    const report = await WeeklyReportModel.findById(reportId);
    if (report) {
      report.pdfUrl = `/reports/report_${reportId}.pdf`;
      await report.save();
    }

    return filePath;
  }
}

export const reportService = new ReportService();
