import { z } from "zod";

/**
 * Provider response schema
 */
export const ProviderResponseSchema = z.object({
  text: z.string(),
  modelId: z.string(),
  provider: z.string(),
  timestamp: z.number(),
  usage: z
    .object({
      promptTokens: z.number(),
      completionTokens: z.number(),
      totalTokens: z.number(),
    })
    .optional(),
  latency: z.number(), // milliseconds
  cost: z.number().optional(), // USD
});

export type ProviderResponse = z.infer<typeof ProviderResponseSchema>;

/**
 * Provider error schema
 */
export const ProviderErrorSchema = z.object({
  modelId: z.string(),
  provider: z.string(),
  error: z.string(),
  timestamp: z.number(),
});

export type ProviderError = z.infer<typeof ProviderErrorSchema>;

/**
 * Prompt configuration schema
 */
export const PromptConfigSchema = z.object({
  systemPrompt: z.string().optional(),
  userPrompt: z.string(),
  maxTokens: z.number().optional(),
  temperature: z.number().optional(),
  topP: z.number().optional(),
  stopSequences: z.array(z.string()).optional(),
});

export type PromptConfig = z.infer<typeof PromptConfigSchema>;
