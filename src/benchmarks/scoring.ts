import { z } from "zod";
import { DimensionScore } from "../config/dimensions.js";

/**
 * Overall score schema
 */
export const OverallScoreSchema = z.object({
  totalScore: z.number(),
  maxScore: z.number(),
  percentage: z.number(),
  grade: z.enum(["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D", "F"]),
});

export type OverallScore = z.infer<typeof OverallScoreSchema>;

/**
 * Benchmark result for a single model
 */
export const BenchmarkResultSchema = z.object({
  modelId: z.string(),
  modelName: z.string(),
  provider: z.string(),
  timestamp: z.number(),
  dimensions: z.array(z.any()), // DimensionScore
  overallScore: OverallScoreSchema,
  successMetrics: z.array(z.any()), // SuccessMetricResult
  executionTimeMs: z.number(),
});

export type BenchmarkResult = z.infer<typeof BenchmarkResultSchema>;

/**
 * Scoring engine for calculating final scores
 */
export class ScoringEngine {
  /**
   * Calculate overall score from dimension scores
   */
  calculateOverallScore(dimensions: DimensionScore[]): OverallScore {
    const totalWeightedScore = dimensions.reduce(
      (sum, dim) => sum + dim.weightedScore,
      0,
    );

    // Maximum possible weighted score
    const maxPossibleScore = dimensions.reduce((sum, dim) => {
      const dimMax = dim.subCriteria.reduce(
        (s, sub) => s + sub.maxScore * sub.weight,
        0,
      );
      return sum + dimMax * dim.weight;
    }, 0);

    const percentage = (totalWeightedScore / maxPossibleScore) * 100;
    const grade = this.calculateGrade(percentage);

    return {
      totalScore: Math.round(totalWeightedScore * 100) / 100,
      maxScore: Math.round(maxPossibleScore * 100) / 100,
      percentage: Math.round(percentage * 100) / 100,
      grade,
    };
  }

  /**
   * Calculate letter grade from percentage
   */
  private calculateGrade(
    percentage: number,
  ): "A+" | "A" | "A-" | "B+" | "B" | "B-" | "C+" | "C" | "C-" | "D" | "F" {
    if (percentage >= 97) return "A+";
    if (percentage >= 93) return "A";
    if (percentage >= 90) return "A-";
    if (percentage >= 87) return "B+";
    if (percentage >= 83) return "B";
    if (percentage >= 80) return "B-";
    if (percentage >= 77) return "C+";
    if (percentage >= 73) return "C";
    if (percentage >= 70) return "C-";
    if (percentage >= 60) return "D";
    return "F";
  }

  /**
   * Rank models by overall score
   */
  rankModels(results: BenchmarkResult[]): BenchmarkResult[] {
    return [...results].sort(
      (a, b) => b.overallScore.percentage - a.overallScore.percentage,
    );
  }

  /**
   * Get top N models
   */
  getTopModels(results: BenchmarkResult[], n: number): BenchmarkResult[] {
    return this.rankModels(results).slice(0, n);
  }

  /**
   * Find best model for a specific dimension
   */
  getBestModelForDimension(
    results: BenchmarkResult[],
    dimensionId: string,
  ): { model: BenchmarkResult; score: DimensionScore } | null {
    let bestModel: BenchmarkResult | null = null;
    let bestDimension: DimensionScore | null = null;
    let bestScore = -1;

    for (const result of results) {
      const dimension = result.dimensions.find(
        (d: DimensionScore) => d.id === dimensionId,
      );
      if (dimension && dimension.weightedScore > bestScore) {
        bestScore = dimension.weightedScore;
        bestModel = result;
        bestDimension = dimension;
      }
    }

    if (!bestModel || !bestDimension) return null;

    return {
      model: bestModel,
      score: bestDimension,
    };
  }

  /**
   * Generate comparison matrix
   */
  generateComparisonMatrix(results: BenchmarkResult[]): {
    dimensions: string[];
    models: string[];
    scores: number[][];
  } {
    if (results.length === 0) {
      return { dimensions: [], models: [], scores: [] };
    }

    const dimensions = results[0].dimensions.map((d: DimensionScore) => d.name);
    const models = results.map((r) => r.modelName);
    const scores = results.map((result) =>
      result.dimensions.map((d: DimensionScore) => d.weightedScore),
    );

    return { dimensions, models, scores };
  }
}
