import { z } from "zod";

/**
 * Sub-criterion schema for dimension evaluation
 */
export const SubCriterionSchema = z.object({
  name: z.string(),
  description: z.string(),
  weight: z.number().min(0).max(1),
  scoreMin: z.number().default(0),
  scoreMax: z.number().default(10),
});

export type SubCriterion = z.infer<typeof SubCriterionSchema>;

/**
 * Dimension schema
 */
export const DimensionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  weight: z.number().min(0).max(1),
  subCriteria: z.array(SubCriterionSchema),
});

export type Dimension = z.infer<typeof DimensionSchema>;

/**
 * Evaluation scorecard dimensions
 */
export const EVALUATION_DIMENSIONS: Dimension[] = [
  {
    id: "impact",
    name: "Impact",
    description:
      "Measures the tangible benefits and value delivered by AI automation",
    weight: 0.35,
    subCriteria: [
      {
        name: "Time Saved / Cycle Time Reduction",
        description:
          "Reduction in time for test generation, bug triage, and code review",
        weight: 0.4,
        scoreMin: 0,
        scoreMax: 10,
      },
      {
        name: "Defects Found Earlier / Escaped Defect Reduction",
        description: "Ability to catch bugs earlier in development cycle",
        weight: 0.35,
        scoreMin: 0,
        scoreMax: 10,
      },
      {
        name: "Coverage or Quality Improvement",
        description: "Improvement in test coverage and overall code quality",
        weight: 0.25,
        scoreMin: 0,
        scoreMax: 10,
      },
    ],
  },
  {
    id: "feasibility",
    name: "Feasibility",
    description:
      "Evaluates practical implementation and operational considerations",
    weight: 0.25,
    subCriteria: [
      {
        name: "Integration Effort",
        description:
          "Ease of integration with CI/CD, repo tooling, and test frameworks",
        weight: 0.35,
        scoreMin: 0,
        scoreMax: 10,
      },
      {
        name: "Data Availability",
        description:
          "Availability and quality of required data (logs, test history, tickets)",
        weight: 0.25,
        scoreMin: 0,
        scoreMax: 10,
      },
      {
        name: "Cost / Latency",
        description:
          "API costs and response time suitability for CI/CD workflows",
        weight: 0.4,
        scoreMin: 0,
        scoreMax: 10,
      },
    ],
  },
  {
    id: "quality-safety",
    name: "Quality & Safety",
    description: "Assesses reliability, compliance, and risk management",
    weight: 0.25,
    subCriteria: [
      {
        name: "Repeatability and Stability",
        description:
          "Consistency of outputs across multiple runs in CI environments",
        weight: 0.4,
        scoreMin: 0,
        scoreMax: 10,
      },
      {
        name: "Auditability and Evidence Linkage",
        description: "Traceability of AI decisions and recommendations",
        weight: 0.3,
        scoreMin: 0,
        scoreMax: 10,
      },
      {
        name: "Privacy/IP Compliance",
        description:
          "Data privacy, security, and intellectual property protection",
        weight: 0.3,
        scoreMin: 0,
        scoreMax: 10,
      },
    ],
  },
  {
    id: "maintainability",
    name: "Maintainability",
    description: "Evaluates long-term sustainability and operational overhead",
    weight: 0.15,
    subCriteria: [
      {
        name: "Ongoing Prompt/Tuning Burden",
        description: "Effort required to maintain and tune prompts over time",
        weight: 0.4,
        scoreMin: 0,
        scoreMax: 10,
      },
      {
        name: "Vendor Lock-in Risk",
        description: "Portability of solution across different AI providers",
        weight: 0.3,
        scoreMin: 0,
        scoreMax: 10,
      },
      {
        name: "Reusability Across Teams/Projects",
        description: "Adaptability to different teams and project contexts",
        weight: 0.3,
        scoreMin: 0,
        scoreMax: 10,
      },
    ],
  },
];

/**
 * Score result schema for a single sub-criterion
 */
export const SubCriterionScoreSchema = z.object({
  name: z.string(),
  score: z.number(),
  maxScore: z.number(),
  weight: z.number(),
  weightedScore: z.number(),
  notes: z.string().optional(),
});

export type SubCriterionScore = z.infer<typeof SubCriterionScoreSchema>;

/**
 * Score result schema for a dimension
 */
export const DimensionScoreSchema = z.object({
  id: z.string(),
  name: z.string(),
  score: z.number(),
  maxScore: z.number(),
  weight: z.number(),
  weightedScore: z.number(),
  subCriteria: z.array(SubCriterionScoreSchema),
});

export type DimensionScore = z.infer<typeof DimensionScoreSchema>;

/**
 * Get dimension by ID
 */
export function getDimensionById(id: string): Dimension | undefined {
  return EVALUATION_DIMENSIONS.find((dim) => dim.id === id);
}

/**
 * Calculate total possible score across all dimensions
 */
export function getTotalPossibleScore(): number {
  return EVALUATION_DIMENSIONS.reduce((total, dim) => {
    const dimMaxScore = dim.subCriteria.reduce(
      (sum, sub) => sum + sub.scoreMax,
      0,
    );
    return total + dimMaxScore * dim.weight;
  }, 0);
}

/**
 * Validate dimension weights sum to 1.0
 */
export function validateDimensionWeights(): boolean {
  const sum = EVALUATION_DIMENSIONS.reduce(
    (total, dim) => total + dim.weight,
    0,
  );
  return Math.abs(sum - 1.0) < 0.001; // Allow for floating point precision
}

/**
 * Validate sub-criteria weights sum to 1.0 for each dimension
 */
export function validateSubCriteriaWeights(): boolean {
  return EVALUATION_DIMENSIONS.every((dim) => {
    const sum = dim.subCriteria.reduce((total, sub) => total + sub.weight, 0);
    return Math.abs(sum - 1.0) < 0.001;
  });
}
