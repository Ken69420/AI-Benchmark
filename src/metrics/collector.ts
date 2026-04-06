import { z } from "zod";

/**
 * Metrics data point schema
 */
export const MetricsDataPointSchema = z.object({
  modelId: z.string(),
  timestamp: z.number(),
  latency: z.number(),
  tokenUsage: z.object({
    prompt: z.number(),
    completion: z.number(),
    total: z.number(),
  }),
  cost: z.number(),
  success: z.boolean(),
  errorMessage: z.string().optional(),
});

export type MetricsDataPoint = z.infer<typeof MetricsDataPointSchema>;

/**
 * Aggregated metrics schema
 */
export const AggregatedMetricsSchema = z.object({
  modelId: z.string(),
  totalRuns: z.number(),
  successfulRuns: z.number(),
  failedRuns: z.number(),
  successRate: z.number(),
  avgLatency: z.number(),
  minLatency: z.number(),
  maxLatency: z.number(),
  p50Latency: z.number(),
  p95Latency: z.number(),
  p99Latency: z.number(),
  totalCost: z.number(),
  avgCost: z.number(),
  totalTokens: z.number(),
});

export type AggregatedMetrics = z.infer<typeof AggregatedMetricsSchema>;

/**
 * Metrics collector for tracking benchmark data
 */
export class MetricsCollector {
  private dataPoints: MetricsDataPoint[] = [];

  /**
   * Record a metrics data point
   */
  record(dataPoint: MetricsDataPoint): void {
    this.dataPoints.push(dataPoint);
  }

  /**
   * Get all data points
   */
  getDataPoints(): MetricsDataPoint[] {
    return this.dataPoints;
  }

  /**
   * Get data points for a specific model
   */
  getDataPointsForModel(modelId: string): MetricsDataPoint[] {
    return this.dataPoints.filter((dp) => dp.modelId === modelId);
  }

  /**
   * Calculate aggregated metrics for a model
   */
  getAggregatedMetrics(modelId: string): AggregatedMetrics {
    const points = this.getDataPointsForModel(modelId);

    if (points.length === 0) {
      return {
        modelId,
        totalRuns: 0,
        successfulRuns: 0,
        failedRuns: 0,
        successRate: 0,
        avgLatency: 0,
        minLatency: 0,
        maxLatency: 0,
        p50Latency: 0,
        p95Latency: 0,
        p99Latency: 0,
        totalCost: 0,
        avgCost: 0,
        totalTokens: 0,
      };
    }

    const successfulPoints = points.filter((p) => p.success);
    const latencies = points.map((p) => p.latency).sort((a, b) => a - b);

    return {
      modelId,
      totalRuns: points.length,
      successfulRuns: successfulPoints.length,
      failedRuns: points.length - successfulPoints.length,
      successRate: successfulPoints.length / points.length,
      avgLatency: points.reduce((sum, p) => sum + p.latency, 0) / points.length,
      minLatency: Math.min(...latencies),
      maxLatency: Math.max(...latencies),
      p50Latency: this.percentile(latencies, 0.5),
      p95Latency: this.percentile(latencies, 0.95),
      p99Latency: this.percentile(latencies, 0.99),
      totalCost: points.reduce((sum, p) => sum + p.cost, 0),
      avgCost: points.reduce((sum, p) => sum + p.cost, 0) / points.length,
      totalTokens: points.reduce((sum, p) => sum + p.tokenUsage.total, 0),
    };
  }

  /**
   * Calculate percentile
   */
  private percentile(sortedArray: number[], p: number): number {
    if (sortedArray.length === 0) return 0;
    const index = Math.ceil(sortedArray.length * p) - 1;
    return sortedArray[Math.max(0, index)];
  }

  /**
   * Clear all data points
   */
  clear(): void {
    this.dataPoints = [];
  }

  /**
   * Export data points as JSON
   */
  exportJson(): string {
    return JSON.stringify(this.dataPoints, null, 2);
  }
}
