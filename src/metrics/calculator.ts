import {
  SUCCESS_METRICS,
  createMetricResult,
  SuccessMetricResult,
} from "../config/metrics.js";
import { AggregatedMetrics } from "./collector.js";

/**
 * Calculator for success metrics based on aggregated data
 */
export class MetricsCalculator {
  /**
   * Calculate all success metrics for a model
   */
  calculateSuccessMetrics(
    aggregatedMetrics: AggregatedMetrics,
    benchmarkData?: any,
  ): SuccessMetricResult[] {
    return SUCCESS_METRICS.map((metricDef) => {
      let value = 0;

      switch (metricDef.id) {
        case "flaky-test-rate":
          value = this.calculateFlakyTestRate(aggregatedMetrics);
          break;
        case "triage-time":
          value = this.calculateTriageTime(aggregatedMetrics);
          break;
        case "pr-cycle-time":
          value = this.calculatePRCycleTime(aggregatedMetrics);
          break;
        case "escaped-defects":
          value = this.calculateEscapedDefects(benchmarkData);
          break;
        case "coverage-uplift":
          value = this.calculateCoverageUplift(benchmarkData);
          break;
        case "ai-acceptance-rate":
          value = this.calculateAcceptanceRate(aggregatedMetrics);
          break;
        default:
          value = 0;
      }

      return createMetricResult(metricDef, value);
    });
  }

  /**
   * Calculate flaky test rate
   * Based on consistency of model outputs
   */
  private calculateFlakyTestRate(metrics: AggregatedMetrics): number {
    // Lower success rate indicates more variability (flakiness)
    const flakyRate = (1 - metrics.successRate) * 100;
    return Math.round(flakyRate * 100) / 100;
  }

  /**
   * Calculate triage time per failure
   * Based on average response latency
   */
  private calculateTriageTime(metrics: AggregatedMetrics): number {
    // Convert milliseconds to minutes
    const minutes = metrics.avgLatency / 1000 / 60;
    return Math.round(minutes * 100) / 100;
  }

  /**
   * Calculate PR cycle time
   * Estimated based on latency for code review tasks
   */
  private calculatePRCycleTime(metrics: AggregatedMetrics): number {
    // Assume 3 review cycles, convert to hours
    const hours = (metrics.avgLatency * 3) / 1000 / 60 / 60;
    return Math.round(hours * 100) / 100;
  }

  /**
   * Calculate escaped defects
   * Mock calculation - in real scenario, would compare against known bugs
   */
  private calculateEscapedDefects(_benchmarkData?: any): number {
    // For demonstration: assume 20% reduction from baseline
    const baseline = 5;
    const improvement = 0.2;
    return Math.max(0, baseline * (1 - improvement));
  }

  /**
   * Calculate coverage uplift
   * Mock calculation - in real scenario, would measure actual coverage
   */
  private calculateCoverageUplift(_benchmarkData?: any): number {
    // For demonstration: assume 15% uplift from baseline
    const baseline = 60;
    const uplift = 15;
    return baseline + uplift;
  }

  /**
   * Calculate AI acceptance rate
   * Based on success rate as proxy for quality
   */
  private calculateAcceptanceRate(metrics: AggregatedMetrics): number {
    // Success rate as percentage
    return Math.round(metrics.successRate * 100 * 100) / 100;
  }

  /**
   * Compare metrics across models
   */
  compareModels(
    metricsA: AggregatedMetrics,
    metricsB: AggregatedMetrics,
  ): {
    latencyDiff: number;
    costDiff: number;
    successRateDiff: number;
    winner: "A" | "B" | "tie";
  } {
    const latencyDiff = metricsB.avgLatency - metricsA.avgLatency;
    const costDiff = metricsB.avgCost - metricsA.avgCost;
    const successRateDiff = metricsA.successRate - metricsB.successRate;

    // Simple scoring: lower latency + cost + higher success = better
    const scoreA =
      -metricsA.avgLatency / 1000 -
      metricsA.avgCost * 1000 +
      metricsA.successRate * 100;
    const scoreB =
      -metricsB.avgLatency / 1000 -
      metricsB.avgCost * 1000 +
      metricsB.successRate * 100;

    let winner: "A" | "B" | "tie" = "tie";
    if (scoreA > scoreB + 1) winner = "A";
    else if (scoreB > scoreA + 1) winner = "B";

    return {
      latencyDiff,
      costDiff,
      successRateDiff,
      winner,
    };
  }
}
