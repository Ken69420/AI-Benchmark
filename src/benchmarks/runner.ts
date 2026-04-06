import { ModelConfig, getEnabledModels } from "../config/models.js";
import { EVALUATION_DIMENSIONS } from "../config/dimensions.js";
import { ImpactEvaluator } from "../evaluators/impact.js";
import { FeasibilityEvaluator } from "../evaluators/feasibility.js";
import { QualitySafetyEvaluator } from "../evaluators/quality-safety.js";
import { MaintainabilityEvaluator } from "../evaluators/maintainability.js";
import { MetricsCollector } from "../metrics/collector.js";
import { MetricsCalculator } from "../metrics/calculator.js";
import { ScoringEngine, BenchmarkResult } from "./scoring.js";
import { DimensionScore } from "../config/dimensions.js";

/**
 * Benchmark runner configuration
 */
export interface BenchmarkConfig {
  models?: ModelConfig[];
  outputDir?: string;
  verbose?: boolean;
}

/**
 * Benchmark runner - orchestrates the full evaluation
 */
export class BenchmarkRunner {
  private metricsCollector: MetricsCollector;
  private metricsCalculator: MetricsCalculator;
  private scoringEngine: ScoringEngine;

  private impactEvaluator: ImpactEvaluator;
  private feasibilityEvaluator: FeasibilityEvaluator;
  private qualitySafetyEvaluator: QualitySafetyEvaluator;
  private maintainabilityEvaluator: MaintainabilityEvaluator;

  constructor() {
    this.metricsCollector = new MetricsCollector();
    this.metricsCalculator = new MetricsCalculator();
    this.scoringEngine = new ScoringEngine();

    this.impactEvaluator = new ImpactEvaluator();
    this.feasibilityEvaluator = new FeasibilityEvaluator();
    this.qualitySafetyEvaluator = new QualitySafetyEvaluator();
    this.maintainabilityEvaluator = new MaintainabilityEvaluator();
  }

  /**
   * Run benchmark for all enabled models
   */
  async run(config: BenchmarkConfig = {}): Promise<BenchmarkResult[]> {
    const models = config.models || getEnabledModels();

    if (models.length === 0) {
      throw new Error("No models enabled for benchmarking");
    }

    console.log(`\n🚀 Starting benchmark for ${models.length} models...\n`);

    const results: BenchmarkResult[] = [];

    for (const model of models) {
      console.log(`📊 Evaluating ${model.displayName}...`);
      const startTime = Date.now();

      try {
        const result = await this.runSingleModel(model, config.verbose);
        results.push(result);

        const duration = ((Date.now() - startTime) / 1000).toFixed(1);
        console.log(
          `✅ ${model.displayName} completed in ${duration}s - Score: ${result.overallScore.percentage.toFixed(1)}% (${result.overallScore.grade})\n`,
        );
      } catch (error) {
        console.error(`❌ ${model.displayName} failed:`, error);
        console.log("");
      }
    }

    console.log(
      `\n✨ Benchmark complete! Evaluated ${results.length} models.\n`,
    );

    return results;
  }

  /**
   * Run benchmark for a single model
   */
  private async runSingleModel(
    model: ModelConfig,
    verbose?: boolean,
  ): Promise<BenchmarkResult> {
    const startTime = Date.now();

    // Run all dimension evaluators
    const dimensions: DimensionScore[] = [];

    if (verbose) console.log("  → Evaluating Impact...");
    const impactScore = await this.impactEvaluator.evaluate(model);
    dimensions.push(impactScore);

    if (verbose) console.log("  → Evaluating Feasibility...");
    const feasibilityScore = await this.feasibilityEvaluator.evaluate(model);
    dimensions.push(feasibilityScore);

    if (verbose) console.log("  → Evaluating Quality & Safety...");
    const qualitySafetyScore =
      await this.qualitySafetyEvaluator.evaluate(model);
    dimensions.push(qualitySafetyScore);

    if (verbose) console.log("  → Evaluating Maintainability...");
    const maintainabilityScore =
      await this.maintainabilityEvaluator.evaluate(model);
    dimensions.push(maintainabilityScore);

    // Calculate overall score
    const overallScore = this.scoringEngine.calculateOverallScore(dimensions);

    // Calculate success metrics
    const aggregatedMetrics = this.metricsCollector.getAggregatedMetrics(
      model.id,
    );
    const successMetrics =
      this.metricsCalculator.calculateSuccessMetrics(aggregatedMetrics);

    const executionTimeMs = Date.now() - startTime;

    return {
      modelId: model.id,
      modelName: model.displayName,
      provider: model.provider,
      timestamp: Date.now(),
      dimensions,
      overallScore,
      successMetrics,
      executionTimeMs,
    };
  }

  /**
   * Get ranked results
   */
  getRankedResults(results: BenchmarkResult[]): BenchmarkResult[] {
    return this.scoringEngine.rankModels(results);
  }

  /**
   * Get summary statistics
   */
  getSummary(results: BenchmarkResult[]): {
    totalModels: number;
    avgScore: number;
    topModel: BenchmarkResult | null;
    dimensionBest: Record<string, { model: string; score: number }>;
  } {
    if (results.length === 0) {
      return {
        totalModels: 0,
        avgScore: 0,
        topModel: null,
        dimensionBest: {},
      };
    }

    const avgScore =
      results.reduce((sum, r) => sum + r.overallScore.percentage, 0) /
      results.length;
    const topModel = this.scoringEngine.getTopModels(results, 1)[0] || null;

    const dimensionBest: Record<string, { model: string; score: number }> = {};

    for (const dimension of EVALUATION_DIMENSIONS) {
      const best = this.scoringEngine.getBestModelForDimension(
        results,
        dimension.id,
      );
      if (best) {
        dimensionBest[dimension.id] = {
          model: best.model.modelName,
          score: best.score.weightedScore,
        };
      }
    }

    return {
      totalModels: results.length,
      avgScore: Math.round(avgScore * 100) / 100,
      topModel,
      dimensionBest,
    };
  }
}
