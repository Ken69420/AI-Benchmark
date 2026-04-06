import PDFDocument from "pdfkit";
import { BenchmarkResult } from "../benchmarks/scoring.js";
import { createWriteStream } from "fs";

/**
 * PDF reporter - generates PDF reports
 */
export class PdfReporter {
  /**
   * Generate PDF report and save to file
   */
  async generate(results: BenchmarkResult[], filePath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50, size: "A4" });
      const stream = createWriteStream(filePath);

      stream.on("finish", resolve);
      stream.on("error", reject);

      doc.pipe(stream);

      // Title page
      doc
        .fontSize(28)
        .font("Helvetica-Bold")
        .text("AI Benchmark Report", { align: "center" });

      doc
        .moveDown()
        .fontSize(12)
        .font("Helvetica")
        .text(`Generated: ${new Date().toLocaleString()}`, { align: "center" })
        .text(`Models Evaluated: ${results.length}`, { align: "center" });

      doc.moveDown(2);

      // Summary
      if (results.length > 0) {
        const avgScore =
          results.reduce((sum, r) => sum + r.overallScore.percentage, 0) /
          results.length;
        const topModel = results.reduce((top, current) =>
          current.overallScore.percentage > top.overallScore.percentage
            ? current
            : top,
        );

        doc
          .fontSize(16)
          .font("Helvetica-Bold")
          .text("Summary", { underline: true });

        doc.moveDown(0.5);

        doc
          .fontSize(12)
          .font("Helvetica")
          .text(`Top Model: ${topModel.modelName}`)
          .text(
            `Top Score: ${topModel.overallScore.percentage.toFixed(1)}% (${topModel.overallScore.grade})`,
          )
          .text(`Average Score: ${avgScore.toFixed(1)}%`);

        doc.moveDown();
      }

      // Rankings
      doc.addPage();
      doc
        .fontSize(18)
        .font("Helvetica-Bold")
        .text("Model Rankings", { underline: true });

      doc.moveDown();

      const sortedResults = [...results].sort(
        (a, b) => b.overallScore.percentage - a.overallScore.percentage,
      );

      sortedResults.forEach((result, index) => {
        if (index > 0 && index % 2 === 0) {
          doc.addPage();
        }

        doc
          .fontSize(14)
          .font("Helvetica-Bold")
          .text(`#${index + 1} ${result.modelName}`, { continued: true })
          .font("Helvetica")
          .text(` (${result.provider})`);

        doc
          .fontSize(12)
          .text(
            `Score: ${result.overallScore.percentage.toFixed(1)}% - Grade: ${result.overallScore.grade}`,
          );

        doc.moveDown(0.5);

        // Dimensions
        doc.fontSize(11).font("Helvetica-Bold").text("Dimensions:");
        result.dimensions.forEach((dim: any) => {
          const percentage = (
            (dim.weightedScore / (dim.maxScore * dim.weight)) *
            100
          ).toFixed(1);
          doc
            .fontSize(10)
            .font("Helvetica")
            .text(
              `  • ${dim.name}: ${dim.weightedScore.toFixed(2)}/${(dim.maxScore * dim.weight).toFixed(2)} (${percentage}%)`,
            );
        });

        doc.moveDown(0.5);

        // Top 3 success metrics
        doc.fontSize(11).font("Helvetica-Bold").text("Key Metrics:");
        result.successMetrics.slice(0, 3).forEach((metric: any) => {
          doc
            .fontSize(10)
            .font("Helvetica")
            .text(
              `  • ${metric.name}: ${metric.value.toFixed(2)} ${metric.unit} (${metric.status})`,
            );
        });

        doc.moveDown();
      });

      // Detailed breakdown
      doc.addPage();
      doc
        .fontSize(18)
        .font("Helvetica-Bold")
        .text("Detailed Breakdown", { underline: true });

      doc.moveDown();

      sortedResults.forEach((result, index) => {
        if (index > 0) {
          doc.addPage();
        }

        doc.fontSize(16).font("Helvetica-Bold").text(result.modelName);

        doc.moveDown(0.5);

        result.dimensions.forEach((dim: any) => {
          doc.fontSize(13).font("Helvetica-Bold").text(dim.name);

          dim.subCriteria.forEach((sub: any) => {
            doc
              .fontSize(10)
              .font("Helvetica")
              .text(`  ${sub.name}: ${sub.score.toFixed(1)}/${sub.maxScore}`)
              .fontSize(9)
              .fillColor("#666666")
              .text(`    ${sub.notes || "N/A"}`);
            doc.fillColor("#000000");
          });

          doc.moveDown(0.3);
        });
      });

      doc.end();
    });
  }
}
