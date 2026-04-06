import { z } from "zod";

/**
 * Model provider types
 */
export enum ModelProvider {
  OPENAI = "openai",
  ANTHROPIC = "anthropic",
  GOOGLE = "google",
}

/**
 * Model configuration schema
 */
export const ModelConfigSchema = z.object({
  id: z.string(),
  provider: z.nativeEnum(ModelProvider),
  modelName: z.string(),
  displayName: z.string(),
  description: z.string().optional(),
  maxTokens: z.number().default(4096),
  temperature: z.number().min(0).max(2).default(0.7),
  enabled: z.boolean().default(true),
});

export type ModelConfig = z.infer<typeof ModelConfigSchema>;

/**
 * Model registry - all models available for benchmarking
 */
export const MODEL_REGISTRY: ModelConfig[] = [
  // OpenAI Models
  {
    id: "gpt-4-turbo",
    provider: ModelProvider.OPENAI,
    modelName: "gpt-4-turbo-preview",
    displayName: "GPT-4 Turbo",
    description: "Most capable OpenAI model with 128K context",
    maxTokens: 4096,
    temperature: 0.7,
    enabled: true,
  },
  {
    id: "gpt-4",
    provider: ModelProvider.OPENAI,
    modelName: "gpt-4",
    displayName: "GPT-4",
    description: "Standard GPT-4 model",
    maxTokens: 4096,
    temperature: 0.7,
    enabled: true,
  },
  {
    id: "gpt-3.5-turbo",
    provider: ModelProvider.OPENAI,
    modelName: "gpt-3.5-turbo",
    displayName: "GPT-3.5 Turbo",
    description: "Fast and cost-effective OpenAI model",
    maxTokens: 4096,
    temperature: 0.7,
    enabled: true,
  },

  // Anthropic Models
  {
    id: "claude-3-opus",
    provider: ModelProvider.ANTHROPIC,
    modelName: "claude-3-opus-20240229",
    displayName: "Claude 3 Opus",
    description: "Most capable Claude model",
    maxTokens: 4096,
    temperature: 0.7,
    enabled: true,
  },
  {
    id: "claude-3-sonnet",
    provider: ModelProvider.ANTHROPIC,
    modelName: "claude-3-sonnet-20240229",
    displayName: "Claude 3 Sonnet",
    description: "Balanced Claude model",
    maxTokens: 4096,
    temperature: 0.7,
    enabled: true,
  },
  {
    id: "claude-3-haiku",
    provider: ModelProvider.ANTHROPIC,
    modelName: "claude-3-haiku-20240307",
    displayName: "Claude 3 Haiku",
    description: "Fast and cost-effective Claude model",
    maxTokens: 4096,
    temperature: 0.7,
    enabled: true,
  },

  // Google Models
  {
    id: "gemini-pro",
    provider: ModelProvider.GOOGLE,
    modelName: "gemini-1.5-pro",
    displayName: "Gemini 1.5 Pro",
    description: "Google's most capable model",
    maxTokens: 4096,
    temperature: 0.7,
    enabled: true,
  },
  {
    id: "gemini-flash",
    provider: ModelProvider.GOOGLE,
    modelName: "gemini-1.5-flash",
    displayName: "Gemini 1.5 Flash",
    description: "Fast and efficient Google model",
    maxTokens: 4096,
    temperature: 0.7,
    enabled: true,
  },
];

/**
 * Get enabled models for benchmarking
 */
export function getEnabledModels(): ModelConfig[] {
  return MODEL_REGISTRY.filter((model) => model.enabled);
}

/**
 * Get model by ID
 */
export function getModelById(id: string): ModelConfig | undefined {
  return MODEL_REGISTRY.find((model) => model.id === id);
}

/**
 * Get models by provider
 */
export function getModelsByProvider(provider: ModelProvider): ModelConfig[] {
  return MODEL_REGISTRY.filter((model) => model.provider === provider);
}
