import { BenchmarkResult } from "../benchmarks/scoring.js";
import { JsonReporter } from "./json-reporter.js";
import { HtmlReporter } from "./html-reporter.js";
import { PdfReporter } from "./pdf-reporter.js";
import { mkdir } from "fs/promises";

/**
 * Report format options
 */
export type ReportFormat = "json" | "html" | "pdf" | "all";

/**
 * Report generator configuration
 */
export interface ReportConfig {
  outputDir: string;
  format: ReportFormat;
  timestamp?: boolean;
}

/**
 * Report generator - orchestrates report creation
 */
export class ReportGenerator {
  private jsonReporter: JsonReporter;
  private htmlReporter: HtmlReporter;
  private pdfReporter: PdfReporter;

  constructor() {
    this.jsonReporter = new JsonReporter();
    this.htmlReporter = new HtmlReporter();
    this.pdfReporter = new PdfReporter();
  }

  /**
   * Generate reports in specified formats
   */
  async generate(
    results: BenchmarkResult[],
    config: ReportConfig,
  ): Promise<{ files: string[] }> {
    // Ensure output directory exists
    await this.ensureDirectory(config.outputDir);

    const timestamp = config.timestamp ? `-${Date.now()}` : "";
    const files: string[] = [];

    if (config.format === "json" || config.format === "all") {
      const filePath = `${config.outputDir}/benchmark-report${timestamp}.json`;
      await this.jsonReporter.saveToFile(results, filePath);
      files.push(filePath);
      console.log(`✅ JSON report saved: ${filePath}`);
    }

    if (config.format === "html" || config.format === "all") {
      const filePath = `${config.outputDir}/benchmark-report${timestamp}.html`;
      await this.htmlReporter.saveToFile(results, filePath);
      files.push(filePath);
      console.log(`✅ HTML report saved: ${filePath}`);
    }

    if (config.format === "pdf" || config.format === "all") {
      const filePath = `${config.outputDir}/benchmark-report${timestamp}.pdf`;
      await this.pdfReporter.generate(results, filePath);
      files.push(filePath);
      console.log(`✅ PDF report saved: ${filePath}`);
    }

    return { files };
  }

  /**
   * Generate and display console summary
   */
  displayConsoleSummary(results: BenchmarkResult[]): void {
    console.log("\n" + "=".repeat(80));
    console.log("📊 BENCHMARK SUMMARY");
    console.log("=".repeat(80));

    if (results.length === 0) {
      console.log("\nNo results to display.\n");
      return;
    }

    const sorted = [...results].sort(
      (a, b) => b.overallScore.percentage - a.overallScore.percentage,
    );

    console.log("\n🏆 TOP MODELS:\n");

    sorted.slice(0, 5).forEach((result, index) => {
      const medal =
        index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : "  ";
      console.log(
        `${medal} #${index + 1} ${result.modelName.padEnd(25)} ` +
          `${result.overallScore.percentage.toFixed(1)}% (${result.overallScore.grade})`,
      );
    });

    console.log("\n📈 DIMENSION LEADERS:\n");

    const dimensionNames = [
      "Impact",
      "Feasibility",
      "Quality & Safety",
      "Maintainability",
    ];
    dimensionNames.forEach((dimName) => {
      const best = sorted[0];
      const dimension = best.dimensions.find((d: any) => d.name === dimName);
      if (dimension) {
        const percentage = (
          (dimension.weightedScore / (dimension.maxScore * dimension.weight)) *
          100
        ).toFixed(1);
        console.log(
          `  ${dimName.padEnd(25)} → ${best.modelName} (${percentage}%)`,
        );
      }
    });

    const avgScore =
      sorted.reduce((sum, r) => sum + r.overallScore.percentage, 0) /
      sorted.length;
    console.log(`\n📊 Average Score: ${avgScore.toFixed(1)}%`);
    console.log("=".repeat(80) + "\n");
  }

  /**
   * Ensure directory exists
   */
  private async ensureDirectory(dir: string): Promise<void> {
    try {
      await mkdir(dir, { recursive: true });
    } catch (error) {
      // Directory might already exist
    }
  }
}
