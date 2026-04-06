import Handlebars from "handlebars";
import { BenchmarkResult } from "../benchmarks/scoring.js";

/**
 * HTML reporter - generates interactive HTML reports
 */
export class HtmlReporter {
  /**
   * Generate HTML report
   */
  generate(results: BenchmarkResult[]): string {
    const template = this.getTemplate();
    const compiled = Handlebars.compile(template);

    const data = {
      generatedAt: new Date().toISOString(),
      generatedAtFormatted: new Date().toLocaleString(),
      totalModels: results.length,
      results: this.prepareResults(results),
      summary: this.generateSummary(results),
    };

    return compiled(data);
  }

  /**
   * Prepare results for template
   */
  private prepareResults(results: BenchmarkResult[]) {
    return results
      .sort((a, b) => b.overallScore.percentage - a.overallScore.percentage)
      .map((result, index) => ({
        rank: index + 1,
        modelId: result.modelId,
        modelName: result.modelName,
        provider: result.provider,
        score: result.overallScore.percentage.toFixed(1),
        grade: result.overallScore.grade,
        gradeClass: this.getGradeClass(result.overallScore.grade),
        dimensions: result.dimensions.map((dim) => ({
          name: dim.name,
          score: dim.weightedScore.toFixed(2),
          maxScore: (dim.maxScore * dim.weight).toFixed(2),
          percentage: (
            (dim.weightedScore / (dim.maxScore * dim.weight)) *
            100
          ).toFixed(1),
          subCriteria: dim.subCriteria.map((sub: any) => ({
            name: sub.name,
            score: sub.score.toFixed(1),
            maxScore: sub.maxScore,
            notes: sub.notes || "N/A",
          })),
        })),
        successMetrics: result.successMetrics.map((metric) => ({
          name: metric.name,
          value: metric.value.toFixed(2),
          unit: metric.unit,
          status: metric.status,
          statusClass: this.getStatusClass(metric.status),
          improvement: metric.improvement
            ? `${metric.improvement > 0 ? "+" : ""}${metric.improvement.toFixed(1)}%`
            : "N/A",
        })),
        executionTime: (result.executionTimeMs / 1000).toFixed(1),
      }));
  }

  /**
   * Generate summary
   */
  private generateSummary(results: BenchmarkResult[]) {
    if (results.length === 0) return null;

    const avgScore =
      results.reduce((sum, r) => sum + r.overallScore.percentage, 0) /
      results.length;
    const topModel = results.reduce((top, current) =>
      current.overallScore.percentage > top.overallScore.percentage
        ? current
        : top,
    );

    return {
      avgScore: avgScore.toFixed(1),
      topModelName: topModel.modelName,
      topModelScore: topModel.overallScore.percentage.toFixed(1),
      topModelGrade: topModel.overallScore.grade,
    };
  }

  /**
   * Get CSS class for grade
   */
  private getGradeClass(grade: string): string {
    if (grade.startsWith("A")) return "grade-a";
    if (grade.startsWith("B")) return "grade-b";
    if (grade.startsWith("C")) return "grade-c";
    if (grade === "D") return "grade-d";
    return "grade-f";
  }

  /**
   * Get CSS class for status
   */
  private getStatusClass(status: string): string {
    switch (status) {
      case "excellent":
        return "status-excellent";
      case "good":
        return "status-good";
      case "fair":
        return "status-fair";
      case "poor":
        return "status-poor";
      default:
        return "";
    }
  }

  /**
   * Get HTML template
   */
  private getTemplate(): string {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AI Benchmark Report</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; background: #f5f5f5; padding: 20px; }
    .container { max-width: 1400px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    h1 { color: #2563eb; margin-bottom: 10px; font-size: 2.5em; }
    h2 { color: #1e40af; margin: 30px 0 15px; font-size: 1.8em; border-bottom: 2px solid #dbeafe; padding-bottom: 10px; }
    h3 { color: #1e3a8a; margin: 20px 0 10px; font-size: 1.3em; }
    .header { text-align: center; margin-bottom: 40px; }
    .meta { color: #666; font-size: 0.9em; }
    .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; margin: 30px 0; }
    .summary-card { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px; }
    .summary-card h3 { color: white; margin: 0; font-size: 1em; opacity: 0.9; }
    .summary-card .value { font-size: 2.5em; font-weight: bold; margin: 10px 0; }
    .model-card { border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin: 20px 0; background: #fafafa; }
    .model-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
    .model-name { font-size: 1.5em; font-weight: bold; color: #1e40af; }
    .model-score { font-size: 2em; font-weight: bold; }
    .grade { display: inline-block; padding: 8px 16px; border-radius: 4px; font-weight: bold; margin-left: 10px; }
    .grade-a { background: #10b981; color: white; }
    .grade-b { background: #3b82f6; color: white; }
    .grade-c { background: #f59e0b; color: white; }
    .grade-d { background: #ef4444; color: white; }
    .grade-f { background: #991b1b; color: white; }
    .dimensions { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 15px; margin: 20px 0; }
    .dimension { background: white; border: 1px solid #e5e7eb; border-radius: 6px; padding: 15px; }
    .dimension-name { font-weight: bold; color: #1e40af; margin-bottom: 10px; }
    .dimension-score { font-size: 1.5em; color: #059669; }
    .sub-criteria { margin-top: 10px; font-size: 0.9em; }
    .sub-criterion { padding: 5px 0; border-bottom: 1px solid #f3f4f6; }
    .sub-criterion:last-child { border-bottom: none; }
    .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px; margin: 20px 0; }
    .metric { background: white; border: 1px solid #e5e7eb; border-radius: 6px; padding: 15px; }
    .metric-name { font-weight: bold; color: #1e40af; font-size: 0.9em; margin-bottom: 5px; }
    .metric-value { font-size: 1.8em; font-weight: bold; color: #059669; }
    .metric-improvement { font-size: 0.9em; color: #666; margin-top: 5px; }
    .status-excellent { color: #10b981; }
    .status-good { color: #3b82f6; }
    .status-fair { color: #f59e0b; }
    .status-poor { color: #ef4444; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #e5e7eb; }
    th { background: #f9fafb; font-weight: 600; color: #374151; }
    tr:hover { background: #f9fafb; }
    .rank { font-weight: bold; color: #6366f1; font-size: 1.2em; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎯 AI Benchmark Report</h1>
      <p class="meta">Generated at {{generatedAtFormatted}}</p>
      <p class="meta">Evaluated {{totalModels}} models</p>
    </div>

    {{#if summary}}
    <div class="summary">
      <div class="summary-card">
        <h3>Top Model</h3>
        <div class="value">{{summary.topModelName}}</div>
        <p>Score: {{summary.topModelScore}}% ({{summary.topModelGrade}})</p>
      </div>
      <div class="summary-card">
        <h3>Average Score</h3>
        <div class="value">{{summary.avgScore}}%</div>
        <p>Across all models</p>
      </div>
      <div class="summary-card">
        <h3>Models Evaluated</h3>
        <div class="value">{{totalModels}}</div>
        <p>QA/Testing benchmarks</p>
      </div>
    </div>
    {{/if}}

    <h2>📊 Model Rankings</h2>
    {{#each results}}
    <div class="model-card">
      <div class="model-header">
        <div>
          <span class="rank">#{{rank}}</span>
          <span class="model-name">{{modelName}}</span>
          <span class="meta">({{provider}})</span>
        </div>
        <div>
          <span class="model-score">{{score}}%</span>
          <span class="grade {{gradeClass}}">{{grade}}</span>
        </div>
      </div>

      <h3>Dimensions</h3>
      <div class="dimensions">
        {{#each dimensions}}
        <div class="dimension">
          <div class="dimension-name">{{name}}</div>
          <div class="dimension-score">{{score}} / {{maxScore}} ({{percentage}}%)</div>
          <div class="sub-criteria">
            {{#each subCriteria}}
            <div class="sub-criterion">
              <strong>{{name}}:</strong> {{score}}/{{maxScore}}
              {{#if notes}}<br><small>{{notes}}</small>{{/if}}
            </div>
            {{/each}}
          </div>
        </div>
        {{/each}}
      </div>

      <h3>Success Metrics</h3>
      <div class="metrics">
        {{#each successMetrics}}
        <div class="metric">
          <div class="metric-name">{{name}}</div>
          <div class="metric-value {{statusClass}}">{{value}} {{unit}}</div>
          <div class="metric-improvement">Improvement: {{improvement}}</div>
        </div>
        {{/each}}
      </div>

      <p class="meta">Execution time: {{executionTime}}s</p>
    </div>
    {{/each}}
  </div>
</body>
</html>
    `;
  }

  /**
   * Save report to file
   */
  async saveToFile(
    results: BenchmarkResult[],
    filePath: string,
  ): Promise<void> {
    const fs = await import("fs/promises");
    const html = this.generate(results);
    await fs.writeFile(filePath, html, "utf-8");
  }
}
