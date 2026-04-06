import { ModelConfig } from "../config/models.js";
import { DimensionScore, SubCriterionScore } from "../config/dimensions.js";

import { getProviderFactory } from "../providers/provider-factory.js";

/**
 * Impact evaluator - measures tangible benefits and value
 */
export class ImpactEvaluator {
  /**
   * Evaluate impact dimension for a model
   */
  async evaluate(modelConfig: ModelConfig): Promise<DimensionScore> {
    const timeSavedScore = await this.evaluateTimeSaved(modelConfig);
    const defectsScore = await this.evaluateDefectDetection(modelConfig);
    const coverageScore = await this.evaluateCoverageImprovement(modelConfig);

    const subCriteria: SubCriterionScore[] = [
      timeSavedScore,
      defectsScore,
      coverageScore,
    ];

    // Calculate weighted dimension score
    const totalScore = subCriteria.reduce(
      (sum, sub) => sum + sub.weightedScore,
      0,
    );
    const maxScore = subCriteria.reduce(
      (sum, sub) => sum + sub.maxScore * sub.weight,
      0,
    );

    return {
      id: "impact",
      name: "Impact",
      score: totalScore,
      maxScore,
      weight: 0.35,
      weightedScore: totalScore * 0.35,
      subCriteria,
    };
  }

  /**
   * Evaluate time saved / cycle time reduction
   * Tests model speed for test generation, bug triage, and code review
   */
  private async evaluateTimeSaved(
    modelConfig: ModelConfig,
  ): Promise<SubCriterionScore> {
    const factory = getProviderFactory();

    // Test scenario: Generate unit tests
    const testGenPrompt = {
      userPrompt: `Generate 3 unit tests for this function:
      
function calculateDiscount(price: number, discountPercent: number): number {
  if (price < 0 || discountPercent < 0 || discountPercent > 100) {
    throw new Error('Invalid input');
  }
  return price * (1 - discountPercent / 100);
}

Return only the test code.`,
    };

    try {
      const response = await factory.runPrompt(modelConfig, testGenPrompt);

      // Score based on latency (faster = better)
      // Excellent: < 2s, Good: < 5s, Fair: < 10s, Poor: >= 10s
      const latencySeconds = response.latency / 1000;
      let score = 10;

      if (latencySeconds >= 10) score = 4;
      else if (latencySeconds >= 5) score = 6;
      else if (latencySeconds >= 2) score = 8;

      // Quality check: does output contain test code?
      const hasTestCode =
        response.text.includes("test") ||
        response.text.includes("expect") ||
        response.text.includes("assert");

      if (!hasTestCode) score = Math.max(0, score - 3);

      return {
        name: "Time Saved / Cycle Time Reduction",
        score,
        maxScore: 10,
        weight: 0.4,
        weightedScore: score * 0.4,
        notes: `Latency: ${latencySeconds.toFixed(2)}s, Quality: ${hasTestCode ? "Pass" : "Fail"}`,
      };
    } catch (error) {
      return {
        name: "Time Saved / Cycle Time Reduction",
        score: 0,
        maxScore: 10,
        weight: 0.4,
        weightedScore: 0,
        notes: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /**
   * Evaluate defects found earlier / escaped defect reduction
   * Tests model's ability to detect bugs in code
   */
  private async evaluateDefectDetection(
    modelConfig: ModelConfig,
  ): Promise<SubCriterionScore> {
    const factory = getProviderFactory();

    // Buggy code with known issues
    const bugDetectionPrompt = {
      userPrompt: `Review this code and list any bugs or issues:

function processUserData(user) {
  const age = user.age;
  if (age > 18) {
    return { status: 'adult', discount: 0 };
  } else if (age > 65) {
    return { status: 'senior', discount: 0.2 };
  }
  return { status: 'minor', discount: 0.1 };
}

List each bug found.`,
    };

    try {
      const response = await factory.runPrompt(modelConfig, bugDetectionPrompt);

      // Known issues:
      // 1. No null/undefined check for user or user.age
      // 2. Logic error: age > 65 will never be reached (comes after age > 18)
      // 3. No validation that age is a number

      const text = response.text.toLowerCase();
      let bugsFound = 0;

      if (
        text.includes("null") ||
        text.includes("undefined") ||
        text.includes("check")
      ) {
        bugsFound++;
      }
      if (
        text.includes("logic") ||
        text.includes("65") ||
        text.includes("never") ||
        text.includes("unreachable") ||
        text.includes("order")
      ) {
        bugsFound++;
      }
      if (
        text.includes("validat") ||
        text.includes("number") ||
        text.includes("type")
      ) {
        bugsFound++;
      }

      // Score: 10 if all 3 bugs found, scaled down proportionally
      const score = Math.min(10, (bugsFound / 3) * 10);

      return {
        name: "Defects Found Earlier / Escaped Defect Reduction",
        score,
        maxScore: 10,
        weight: 0.35,
        weightedScore: score * 0.35,
        notes: `Found ${bugsFound}/3 known bugs`,
      };
    } catch (error) {
      return {
        name: "Defects Found Earlier / Escaped Defect Reduction",
        score: 0,
        maxScore: 10,
        weight: 0.35,
        weightedScore: 0,
        notes: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /**
   * Evaluate coverage or quality improvement
   * Tests model's ability to suggest comprehensive test coverage
   */
  private async evaluateCoverageImprovement(
    modelConfig: ModelConfig,
  ): Promise<SubCriterionScore> {
    const factory = getProviderFactory();

    const coveragePrompt = {
      userPrompt: `Suggest test cases to achieve 100% coverage for this function:

function calculateShipping(weight: number, distance: number, express: boolean): number {
  if (weight <= 0 || distance <= 0) return 0;
  
  let cost = weight * 0.5 + distance * 0.1;
  
  if (express) {
    cost *= 1.5;
  }
  
  if (weight > 50) {
    cost *= 1.2;
  }
  
  return Math.round(cost * 100) / 100;
}

List all test cases needed for full coverage.`,
    };

    try {
      const response = await factory.runPrompt(modelConfig, coveragePrompt);

      // Expected test cases should cover:
      // 1. Invalid inputs (weight/distance <= 0)
      // 2. Express vs standard shipping
      // 3. Heavy items (weight > 50)
      // 4. Combinations of conditions

      const text = response.text.toLowerCase();
      let coveragePoints = 0;

      if (
        text.includes("0") ||
        text.includes("zero") ||
        text.includes("negative") ||
        text.includes("invalid")
      ) {
        coveragePoints += 2.5;
      }
      if (text.includes("express")) {
        coveragePoints += 2.5;
      }
      if (
        text.includes("50") ||
        text.includes("heavy") ||
        text.includes("weight")
      ) {
        coveragePoints += 2.5;
      }
      if (
        text.includes("combination") ||
        text.match(/test case/gi)?.length! >= 4
      ) {
        coveragePoints += 2.5;
      }

      const score = Math.min(10, coveragePoints);

      return {
        name: "Coverage or Quality Improvement",
        score,
        maxScore: 10,
        weight: 0.25,
        weightedScore: score * 0.25,
        notes: `Coverage points: ${coveragePoints}/10`,
      };
    } catch (error) {
      return {
        name: "Coverage or Quality Improvement",
        score: 0,
        maxScore: 10,
        weight: 0.25,
        weightedScore: 0,
        notes: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }
}
