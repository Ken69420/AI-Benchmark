import { generateText } from "ai";
import { openai } from "@ai-sdk/openai";
import { anthropic } from "@ai-sdk/anthropic";
import { google } from "@ai-sdk/google";
import { ModelConfig, ModelProvider } from "../config/models.js";
import { PromptConfig, ProviderResponse, ProviderError } from "./types.js";

/**
 * Provider factory for unified AI model access
 */
export class ProviderFactory {
  private apiKeys: Map<ModelProvider, string>;

  constructor() {
    this.apiKeys = new Map();
    this.loadApiKeys();
  }

  /**
   * Load API keys from environment
   */
  private loadApiKeys(): void {
    const openaiKey = process.env.OPENAI_API_KEY;
    const anthropicKey = process.env.ANTHROPIC_API_KEY;
    const googleKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

    if (openaiKey) this.apiKeys.set(ModelProvider.OPENAI, openaiKey);
    if (anthropicKey) this.apiKeys.set(ModelProvider.ANTHROPIC, anthropicKey);
    if (googleKey) this.apiKeys.set(ModelProvider.GOOGLE, googleKey);
  }

  /**
   * Check if provider is configured
   */
  isProviderConfigured(provider: ModelProvider): boolean {
    return this.apiKeys.has(provider);
  }

  /**
   * Get provider model instance
   */
  private getProviderModel(modelConfig: ModelConfig) {
    switch (modelConfig.provider) {
      case ModelProvider.OPENAI:
        if (!this.apiKeys.has(ModelProvider.OPENAI)) {
          throw new Error("OpenAI API key not configured");
        }
        return openai(modelConfig.modelName);

      case ModelProvider.ANTHROPIC:
        if (!this.apiKeys.has(ModelProvider.ANTHROPIC)) {
          throw new Error("Anthropic API key not configured");
        }
        return anthropic(modelConfig.modelName);

      case ModelProvider.GOOGLE:
        if (!this.apiKeys.has(ModelProvider.GOOGLE)) {
          throw new Error("Google AI API key not configured");
        }
        return google(modelConfig.modelName);

      default:
        throw new Error(`Unsupported provider: ${modelConfig.provider}`);
    }
  }

  /**
   * Execute a prompt with a specific model
   */
  async runPrompt(
    modelConfig: ModelConfig,
    promptConfig: PromptConfig,
  ): Promise<ProviderResponse> {
    const startTime = Date.now();

    try {
      const model = this.getProviderModel(modelConfig);

      const result = await generateText({
        model,
        prompt: promptConfig.userPrompt,
        system: promptConfig.systemPrompt,
        maxRetries: 2,
        temperature: promptConfig.temperature ?? modelConfig.temperature,
        topP: promptConfig.topP,
      });

      const endTime = Date.now();
      const latency = endTime - startTime;

      // Calculate cost (rough estimates per 1K tokens)
      const cost = this.estimateCost(
        modelConfig,
        result.usage.inputTokens || 0,
        result.usage.outputTokens || 0,
      );

      return {
        text: result.text,
        modelId: modelConfig.id,
        provider: modelConfig.provider,
        timestamp: startTime,
        usage: {
          promptTokens: result.usage.inputTokens || 0,
          completionTokens: result.usage.outputTokens || 0,
          totalTokens: result.usage.totalTokens || 0,
        },
        latency,
        cost,
      };
    } catch (error) {
      throw {
        modelId: modelConfig.id,
        provider: modelConfig.provider,
        error: error instanceof Error ? error.message : String(error),
        timestamp: startTime,
      } as ProviderError;
    }
  }

  /**
   * Estimate cost based on token usage
   * Prices are approximate as of 2026
   */
  private estimateCost(
    modelConfig: ModelConfig,
    promptTokens: number,
    completionTokens: number,
  ): number {
    // Prices per 1M tokens (input / output)
    const pricing: Record<string, { input: number; output: number }> = {
      "gpt-4-turbo": { input: 10, output: 30 },
      "gpt-4": { input: 30, output: 60 },
      "gpt-3.5-turbo": { input: 0.5, output: 1.5 },
      "claude-3-opus": { input: 15, output: 75 },
      "claude-3-sonnet": { input: 3, output: 15 },
      "claude-3-haiku": { input: 0.25, output: 1.25 },
      "gemini-pro": { input: 0.35, output: 1.05 },
      "gemini-flash": { input: 0.075, output: 0.3 },
    };

    const modelPricing = pricing[modelConfig.id];
    if (!modelPricing) return 0;

    const inputCost = (promptTokens / 1_000_000) * modelPricing.input;
    const outputCost = (completionTokens / 1_000_000) * modelPricing.output;

    return inputCost + outputCost;
  }

  /**
   * Run the same prompt with multiple models in parallel
   */
  async runPromptAcrossModels(
    modelConfigs: ModelConfig[],
    promptConfig: PromptConfig,
  ): Promise<Array<ProviderResponse | ProviderError>> {
    const promises = modelConfigs.map(async (modelConfig) => {
      try {
        return await this.runPrompt(modelConfig, promptConfig);
      } catch (error) {
        return error as ProviderError;
      }
    });

    return Promise.all(promises);
  }

  /**
   * Batch execute multiple prompts with a single model
   */
  async batchRunPrompts(
    modelConfig: ModelConfig,
    promptConfigs: PromptConfig[],
  ): Promise<Array<ProviderResponse | ProviderError>> {
    const promises = promptConfigs.map(async (promptConfig) => {
      try {
        return await this.runPrompt(modelConfig, promptConfig);
      } catch (error) {
        return error as ProviderError;
      }
    });

    return Promise.all(promises);
  }
}

/**
 * Singleton instance
 */
let providerFactoryInstance: ProviderFactory | null = null;

export function getProviderFactory(): ProviderFactory {
  if (!providerFactoryInstance) {
    providerFactoryInstance = new ProviderFactory();
  }
  return providerFactoryInstance;
}
