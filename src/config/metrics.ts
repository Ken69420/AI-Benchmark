import { z } from "zod";

/**
 * Success metric definition schema
 */
export const SuccessMetricDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  unit: z.string(),
  targetValue: z.number().optional(),
  targetDirection: z.enum(["lower", "higher"]), // lower is better or higher is better
  baseline: z.number().optional(),
  weight: z.number().min(0).max(1).default(1),
});

export type SuccessMetricDefinition = z.infer<
  typeof SuccessMetricDefinitionSchema
>;

/**
 * Success metric result schema
 */
export const SuccessMetricResultSchema = z.object({
  id: z.string(),
  name: z.string(),
  value: z.number(),
  unit: z.string(),
  targetValue: z.number().optional(),
  baseline: z.number().optional(),
  improvement: z.number().optional(), // percentage improvement over baseline
  status: z.enum(["excellent", "good", "fair", "poor"]),
});

export type SuccessMetricResult = z.infer<typeof SuccessMetricResultSchema>;

/**
 * Success metrics definitions
 */
export const SUCCESS_METRICS: SuccessMetricDefinition[] = [
  {
    id: "flaky-test-rate",
    name: "Flaky Test Rate",
    description:
      "Percentage of tests that produce inconsistent results across runs",
    unit: "%",
    targetValue: 5,
    targetDirection: "lower",
    baseline: 15,
    weight: 1.0,
  },
  {
    id: "triage-time",
    name: "Triage Time per Failure",
    description: "Average time to identify root cause of test failures",
    unit: "minutes",
    targetValue: 5,
    targetDirection: "lower",
    baseline: 30,
    weight: 1.0,
  },
  {
    id: "pr-cycle-time",
    name: "PR Cycle Time / Time-to-Merge",
    description: "Time from PR creation to merge, including review and testing",
    unit: "hours",
    targetValue: 2,
    targetDirection: "lower",
    baseline: 24,
    weight: 1.0,
  },
  {
    id: "escaped-defects",
    name: "Escaped Defects per Release",
    description:
      "Number of bugs found in production that should have been caught earlier",
    unit: "defects",
    targetValue: 0,
    targetDirection: "lower",
    baseline: 5,
    weight: 1.0,
  },
  {
    id: "coverage-uplift",
    name: "Coverage Uplift / Mutation Score Uplift",
    description: "Improvement in code coverage or mutation testing score",
    unit: "%",
    targetValue: 80,
    targetDirection: "higher",
    baseline: 60,
    weight: 1.0,
  },
  {
    id: "ai-acceptance-rate",
    name: "% AI-Generated Suggestions Accepted",
    description: "Percentage of AI suggestions accepted with minimal edits",
    unit: "%",
    targetValue: 70,
    targetDirection: "higher",
    baseline: 40,
    weight: 1.0,
  },
];

/**
 * Get metric definition by ID
 */
export function getMetricById(id: string): SuccessMetricDefinition | undefined {
  return SUCCESS_METRICS.find((metric) => metric.id === id);
}

/**
 * Calculate improvement percentage over baseline
 */
export function calculateImprovement(
  value: number,
  baseline: number,
  direction: "lower" | "higher",
): number {
  if (baseline === 0) return 0;

  const change =
    direction === "lower"
      ? ((baseline - value) / baseline) * 100
      : ((value - baseline) / baseline) * 100;

  return Math.round(change * 100) / 100;
}

/**
 * Determine metric status based on value and target
 */
export function determineMetricStatus(
  value: number,
  targetValue: number | undefined,
  baseline: number | undefined,
  direction: "lower" | "higher",
): "excellent" | "good" | "fair" | "poor" {
  if (!targetValue || !baseline) return "fair";

  // const improvement = calculateImprovement(value, baseline, direction);
  // const targetImprovement = calculateImprovement(targetValue, baseline, direction);

  if (direction === "lower") {
    if (value <= targetValue) return "excellent";
    if (value <= baseline * 0.75) return "good";
    if (value < baseline) return "fair";
    return "poor";
  } else {
    if (value >= targetValue) return "excellent";
    if (value >= baseline * 1.25) return "good";
    if (value > baseline) return "fair";
    return "poor";
  }
}

/**
 * Create metric result from value
 */
export function createMetricResult(
  metricDef: SuccessMetricDefinition,
  value: number,
): SuccessMetricResult {
  const improvement = metricDef.baseline
    ? calculateImprovement(value, metricDef.baseline, metricDef.targetDirection)
    : undefined;

  const status = determineMetricStatus(
    value,
    metricDef.targetValue,
    metricDef.baseline,
    metricDef.targetDirection,
  );

  return {
    id: metricDef.id,
    name: metricDef.name,
    value,
    unit: metricDef.unit,
    targetValue: metricDef.targetValue,
    baseline: metricDef.baseline,
    improvement,
    status,
  };
}
