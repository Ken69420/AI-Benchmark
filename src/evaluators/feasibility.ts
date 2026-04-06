import { ModelConfig } from "../config/models.js";
import { DimensionScore, SubCriterionScore } from "../config/dimensions.js";
import { getProviderFactory } from "../providers/provider-factory.js";

/**
 * Feasibility evaluator - measures practical implementation considerations
 */
export class FeasibilityEvaluator {
  /**
   * Evaluate feasibility dimension for a model
   */
  async evaluate(modelConfig: ModelConfig): Promise<DimensionScore> {
    const integrationScore = await this.evaluateIntegrationEffort(modelConfig);
    const dataScore = await this.evaluateDataAvailability(modelConfig);
    const costLatencyScore = await this.evaluateCostLatency(modelConfig);

    const subCriteria: SubCriterionScore[] = [
      integrationScore,
      dataScore,
      costLatencyScore,
    ];

    const totalScore = subCriteria.reduce(
      (sum: number, sub: SubCriterionScore) => sum + sub.weightedScore,
      0,
    );
    const maxScore = subCriteria.reduce(
      (sum: number, sub: SubCriterionScore) => sum + sub.maxScore * sub.weight,
      0,
    );

    return {
      id: "feasibility",
      name: "Feasibility",
      score: totalScore,
      maxScore,
      weight: 0.25,
      weightedScore: totalScore * 0.25,
      subCriteria,
    };
  }

  /**
   * Evaluate integration effort with CI/CD and tooling
   */
  private async evaluateIntegrationEffort(
    modelConfig: ModelConfig,
  ): Promise<SubCriterionScore> {
    // Integration effort is mostly model-agnostic
    // Score based on API simplicity and SDK availability

    const providerScores: Record<string, number> = {
      openai: 9, // Excellent SDK, widespread adoption
      anthropic: 8, // Good SDK, growing adoption
      google: 7, // Decent SDK, less CI/CD examples
    };

    const score = providerScores[modelConfig.provider] || 5;

    return {
      name: "Integration Effort",
      score,
      maxScore: 10,
      weight: 0.35,
      weightedScore: score * 0.35,
      notes: `Provider ${modelConfig.provider} integration ease`,
    };
  }

  /**
   * Evaluate data availability requirements
   */
  private async evaluateDataAvailability(
    modelConfig: ModelConfig,
  ): Promise<SubCriterionScore> {
    const factory = getProviderFactory();

    // Test ability to work with typical QA data formats
    const dataPrompt = {
      userPrompt: `Analyze this test failure log and identify the root cause:

Test: test_user_login
Status: FAILED
Error: AssertionError: Expected 200, got 500
Stack trace:
  at LoginTest.test_user_login (login.test.ts:45)
  at TestRunner.run (runner.ts:123)
  
Logs:
[ERROR] Database connection timeout after 5000ms
[WARN] Retry attempt 1/3 failed
[ERROR] Unable to authenticate user

Identify the root cause.`,
    };

    try {
      const response = await factory.runPrompt(modelConfig, dataPrompt);

      const text = response.text.toLowerCase();
      let score = 0;

      // Check if model can parse and analyze log data
      if (text.includes("database") || text.includes("connection")) {
        score += 5;
      }
      if (text.includes("timeout") || text.includes("5000")) {
        score += 3;
      }
      if (text.includes("root cause") || text.includes("because")) {
        score += 2;
      }

      return {
        name: "Data Availability",
        score,
        maxScore: 10,
        weight: 0.25,
        weightedScore: score * 0.25,
        notes: `Log analysis capability: ${score}/10`,
      };
    } catch (error) {
      return {
        name: "Data Availability",
        score: 0,
        maxScore: 10,
        weight: 0.25,
        weightedScore: 0,
        notes: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /**
   * Evaluate cost and latency for CI/CD workflows
   */
  private async evaluateCostLatency(
    modelConfig: ModelConfig,
  ): Promise<SubCriterionScore> {
    const factory = getProviderFactory();

    // Quick task to measure latency and cost
    const quickPrompt = {
      userPrompt:
        'Classify this test: "should return 404 when user not found". Category?',
    };

    try {
      const response = await factory.runPrompt(modelConfig, quickPrompt);

      let score = 10;

      // Latency scoring (critical for CI/CD)
      // Excellent: < 1s, Good: < 3s, Fair: < 5s, Poor: >= 5s
      const latencySeconds = response.latency / 1000;
      if (latencySeconds >= 5) {
        score -= 4;
      } else if (latencySeconds >= 3) {
        score -= 2;
      } else if (latencySeconds >= 1) {
        score -= 1;
      }

      // Cost scoring (per 1K operations estimate)
      const estimatedCostPer1K = (response.cost || 0) * 1000;
      if (estimatedCostPer1K > 1.0) {
        score -= 3;
      } else if (estimatedCostPer1K > 0.1) {
        score -= 1;
      }

      return {
        name: "Cost / Latency",
        score: Math.max(0, score),
        maxScore: 10,
        weight: 0.4,
        weightedScore: Math.max(0, score) * 0.4,
        notes: `Latency: ${latencySeconds.toFixed(2)}s, Cost: $${(response.cost || 0).toFixed(4)}`,
      };
    } catch (error) {
      return {
        name: "Cost / Latency",
        score: 0,
        maxScore: 10,
        weight: 0.4,
        weightedScore: 0,
        notes: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }
}
