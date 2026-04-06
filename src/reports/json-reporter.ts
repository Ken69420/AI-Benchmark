import { BenchmarkResult } from "../benchmarks/scoring.js";

/**
 * JSON reporter - exports results as structured JSON
 */
export class JsonReporter {
  /**
   * Generate JSON report
   */
  generate(results: BenchmarkResult[]): string {
    const report = {
      metadata: {
        generatedAt: new Date().toISOString(),
        totalModels: results.length,
        version: "0.1.0",
      },
      results: results.map((result) => ({
        modelId: result.modelId,
        modelName: result.modelName,
        provider: result.provider,
        overallScore: {
          percentage: result.overallScore.percentage,
          grade: result.overallScore.grade,
          totalScore: result.overallScore.totalScore,
          maxScore: result.overallScore.maxScore,
        },
        dimensions: result.dimensions.map((dim) => ({
          id: dim.id,
          name: dim.name,
          score: dim.score,
          maxScore: dim.maxScore,
          weight: dim.weight,
          weightedScore: dim.weightedScore,
          subCriteria: dim.subCriteria.map((sub: any) => ({
            name: sub.name,
            score: sub.score,
            maxScore: sub.maxScore,
            weight: sub.weight,
            weightedScore: sub.weightedScore,
            notes: sub.notes,
          })),
        })),
        successMetrics: result.successMetrics.map((metric) => ({
          id: metric.id,
          name: metric.name,
          value: metric.value,
          unit: metric.unit,
          baseline: metric.baseline,
          targetValue: metric.targetValue,
          improvement: metric.improvement,
          status: metric.status,
        })),
        executionTimeMs: result.executionTimeMs,
        timestamp: result.timestamp,
      })),
      summary: this.generateSummary(results),
    };

    return JSON.stringify(report, null, 2);
  }

  /**
   * Generate summary statistics
   */
  private generateSummary(results: BenchmarkResult[]) {
    if (results.length === 0) {
      return {
        avgScore: 0,
        topModel: null,
        gradeDistribution: {},
      };
    }

    const avgScore =
      results.reduce((sum, r) => sum + r.overallScore.percentage, 0) /
      results.length;
    const topModel = results.reduce((top, current) =>
      current.overallScore.percentage > top.overallScore.percentage
        ? current
        : top,
    );

    const gradeDistribution: Record<string, number> = {};
    results.forEach((r) => {
      gradeDistribution[r.overallScore.grade] =
        (gradeDistribution[r.overallScore.grade] || 0) + 1;
    });

    return {
      avgScore: Math.round(avgScore * 100) / 100,
      topModel: {
        modelName: topModel.modelName,
        score: topModel.overallScore.percentage,
        grade: topModel.overallScore.grade,
      },
      gradeDistribution,
    };
  }

  /**
   * Save report to file
   */
  async saveToFile(
    results: BenchmarkResult[],
    filePath: string,
  ): Promise<void> {
    const fs = await import("fs/promises");
    const json = this.generate(results);
    await fs.writeFile(filePath, json, "utf-8");
  }
}
