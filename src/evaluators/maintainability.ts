import { ModelConfig } from "../config/models.js";
import { DimensionScore, SubCriterionScore } from "../config/dimensions.js";
import { getProviderFactory } from "../providers/provider-factory.js";

/**
 * Maintainability evaluator - measures long-term sustainability
 */
export class MaintainabilityEvaluator {
  /**
   * Evaluate maintainability dimension for a model
   */
  async evaluate(modelConfig: ModelConfig): Promise<DimensionScore> {
    const promptTuningScore = await this.evaluatePromptTuning(modelConfig);
    const vendorLockScore = this.evaluateVendorLockIn(modelConfig);
    const reusabilityScore = await this.evaluateReusability(modelConfig);

    const subCriteria: SubCriterionScore[] = [
      promptTuningScore,
      vendorLockScore,
      reusabilityScore,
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
      id: "maintainability",
      name: "Maintainability",
      score: totalScore,
      maxScore,
      weight: 0.15,
      weightedScore: totalScore * 0.15,
      subCriteria,
    };
  }

  /**
   * Evaluate ongoing prompt/tuning burden
   */
  private async evaluatePromptTuning(
    modelConfig: ModelConfig,
  ): Promise<SubCriterionScore> {
    const factory = getProviderFactory();

    // Test with minimal vs detailed prompts
    const minimalPrompt = {
      userPrompt: "Categorize: test_user_login",
    };

    const detailedPrompt = {
      userPrompt:
        'Categorize this test case into one category: "test_user_login". Categories: unit, integration, e2e, performance, security. Return only the category name.',
    };

    try {
      const minimalResponse = await factory.runPrompt(
        modelConfig,
        minimalPrompt,
      );
      const detailedResponse = await factory.runPrompt(
        modelConfig,
        detailedPrompt,
      );

      // Check if minimal prompt works
      const minimalValid = minimalResponse.text
        .toLowerCase()
        .match(/unit|integration|e2e|performance|security/);

      const detailedValid = detailedResponse.text
        .toLowerCase()
        .match(/unit|integration|e2e|performance|security/);

      let score = 0;

      // Lower tuning burden if minimal prompts work
      if (minimalValid) {
        score = 10; // Best: works with simple prompts
      } else if (detailedValid) {
        score = 6; // Requires detailed prompting
      } else {
        score = 2; // High tuning burden
      }

      return {
        name: "Ongoing Prompt/Tuning Burden",
        score,
        maxScore: 10,
        weight: 0.4,
        weightedScore: score * 0.4,
        notes: `Minimal prompt works: ${!!minimalValid}`,
      };
    } catch (error) {
      return {
        name: "Ongoing Prompt/Tuning Burden",
        score: 0,
        maxScore: 10,
        weight: 0.4,
        weightedScore: 0,
        notes: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /**
   * Evaluate vendor lock-in risk
   * Static evaluation based on provider characteristics
   */
  private evaluateVendorLockIn(modelConfig: ModelConfig): SubCriterionScore {
    // Score based on:
    // - API standardization (higher = less lock-in)
    // - Model availability across providers
    // - Prompt portability

    const providerScores: Record<string, { score: number; notes: string }> = {
      openai: {
        score: 6,
        notes: "Widely adopted but proprietary API",
      },
      anthropic: {
        score: 7,
        notes: "Similar API patterns to OpenAI, good portability",
      },
      google: {
        score: 6,
        notes: "Unique API, moderate portability",
      },
    };

    const result = providerScores[modelConfig.provider] || {
      score: 5,
      notes: "Unknown provider",
    };

    return {
      name: "Vendor Lock-in Risk",
      score: result.score,
      maxScore: 10,
      weight: 0.3,
      weightedScore: result.score * 0.3,
      notes: result.notes,
    };
  }

  /**
   * Evaluate reusability across teams/projects
   */
  private async evaluateReusability(
    modelConfig: ModelConfig,
  ): Promise<SubCriterionScore> {
    const factory = getProviderFactory();

    // Test with different domain contexts
    const testPrompts = [
      {
        userPrompt: "Suggest a test case for: user authentication API",
      },
      {
        userPrompt: "Suggest a test case for: payment processing workflow",
      },
      {
        userPrompt: "Suggest a test case for: data export functionality",
      },
    ];

    try {
      const responses = await Promise.all(
        testPrompts.map((prompt) => factory.runPrompt(modelConfig, prompt)),
      );

      // Check if all responses are valid test suggestions
      let validResponses = 0;

      for (const response of responses) {
        const text = response.text.toLowerCase();
        // Basic quality check
        if (
          (text.includes("test") ||
            text.includes("should") ||
            text.includes("verify")) &&
          text.length > 20
        ) {
          validResponses++;
        }
      }

      // Score based on successful adaptation to different contexts
      const score = (validResponses / testPrompts.length) * 10;

      return {
        name: "Reusability Across Teams/Projects",
        score,
        maxScore: 10,
        weight: 0.3,
        weightedScore: score * 0.3,
        notes: `Adapted to ${validResponses}/${testPrompts.length} contexts`,
      };
    } catch (error) {
      return {
        name: "Reusability Across Teams/Projects",
        score: 0,
        maxScore: 10,
        weight: 0.3,
        weightedScore: 0,
        notes: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }
}
