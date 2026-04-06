#!/usr/bin/env node

import { Command } from "commander";
import { config } from "dotenv";
import { BenchmarkRunner } from "./benchmarks/runner.js";
import { ReportGenerator, ReportFormat } from "./reports/generator.js";
import { getEnabledModels, getModelById } from "./config/models.js";
import { existsSync } from "fs";
import { readFile } from "fs/promises";

// Load environment variables
config();

const program = new Command();

program
  .name("ai-benchmark")
  .description("AI model evaluation benchmark for QA/testing automation")
  .version("0.1.0");

/**
 * Benchmark command - run evaluations
 */
program
  .command("benchmark")
  .description("Run benchmark evaluation for AI models")
  .option("-m, --models <models...>", "Specific model IDs to benchmark")
  .option("-o, --output <dir>", "Output directory for results", "./results")
  .option(
    "-f, --format <format>",
    "Report format (json, html, pdf, all)",
    "all",
  )
  .option("-v, --verbose", "Verbose output")
  .option("--no-report", "Skip report generation")
  .action(async (options) => {
    try {
      console.log("🚀 AI Benchmark Starting...\n");

      // Validate models
      let modelsToRun = getEnabledModels();

      if (options.models && options.models.length > 0) {
        const selectedModels = options.models
          .map((id: string) => getModelById(id))
          .filter((m: any) => m !== undefined);

        if (selectedModels.length === 0) {
          console.error("❌ No valid models specified. Available models:");
          getEnabledModels().forEach((m) => console.log(`  - ${m.id}`));
          process.exit(1);
        }

        modelsToRun = selectedModels;
      }

      // Run benchmark
      const runner = new BenchmarkRunner();
      const results = await runner.run({
        models: modelsToRun,
        outputDir: options.output,
        verbose: options.verbose,
      });

      // Generate reports
      if (options.report !== false) {
        console.log("\n📄 Generating reports...\n");
        const reportGenerator = new ReportGenerator();

        await reportGenerator.generate(results, {
          outputDir: options.output,
          format: options.format as ReportFormat,
          timestamp: true,
        });

        reportGenerator.displayConsoleSummary(results);
      } else {
        console.log("\n✅ Benchmark complete!");
      }
    } catch (error) {
      console.error("❌ Benchmark failed:", error);
      process.exit(1);
    }
  });

/**
 * Report command - generate reports from existing results
 */
program
  .command("report")
  .description("Generate reports from existing benchmark results")
  .argument("<file>", "Path to benchmark results JSON file")
  .option("-o, --output <dir>", "Output directory for reports", "./results")
  .option(
    "-f, --format <format>",
    "Report format (json, html, pdf, all)",
    "all",
  )
  .action(async (file, options) => {
    try {
      if (!existsSync(file)) {
        console.error(`❌ File not found: ${file}`);
        process.exit(1);
      }

      console.log(`📂 Loading results from ${file}...\n`);
      const content = await readFile(file, "utf-8");
      const data = JSON.parse(content);

      const results = data.results || data;

      const reportGenerator = new ReportGenerator();
      await reportGenerator.generate(results, {
        outputDir: options.output,
        format: options.format as ReportFormat,
        timestamp: false,
      });

      reportGenerator.displayConsoleSummary(results);
    } catch (error) {
      console.error("❌ Report generation failed:", error);
      process.exit(1);
    }
  });

/**
 * List command - show available models
 */
program
  .command("list")
  .description("List available AI models")
  .option("-a, --all", "Show all models including disabled")
  .action(async (options) => {
    const models = options.all
      ? (await import("./config/models.js")).MODEL_REGISTRY
      : getEnabledModels();

    console.log("\n📋 Available Models:\n");

    const byProvider = models.reduce((acc: any, model: any) => {
      if (!acc[model.provider]) acc[model.provider] = [];
      acc[model.provider].push(model);
      return acc;
    }, {});

    Object.entries(byProvider).forEach(
      ([provider, providerModels]: [string, any]) => {
        console.log(`\n${provider.toUpperCase()}:`);
        providerModels.forEach((model: any) => {
          const status = model.enabled ? "✅" : "❌";
          console.log(
            `  ${status} ${model.id.padEnd(20)} - ${model.displayName}`,
          );
        });
      },
    );

    console.log("");
  });

/**
 * Info command - show evaluation criteria
 */
program
  .command("info")
  .description("Show evaluation dimensions and metrics")
  .action(async () => {
    const { EVALUATION_DIMENSIONS } = await import("./config/dimensions.js");
    const { SUCCESS_METRICS } = await import("./config/metrics.js");

    console.log("\n📊 Evaluation Dimensions:\n");

    EVALUATION_DIMENSIONS.forEach((dim: any) => {
      console.log(`${dim.name} (Weight: ${(dim.weight * 100).toFixed(0)}%)`);
      console.log(`  ${dim.description}`);
      dim.subCriteria.forEach((sub: any) => {
        console.log(`  • ${sub.name} (${(sub.weight * 100).toFixed(0)}%)`);
      });
      console.log("");
    });

    console.log("🎯 Success Metrics:\n");

    SUCCESS_METRICS.forEach((metric: any) => {
      console.log(`${metric.name}`);
      console.log(`  ${metric.description}`);
      console.log(
        `  Target: ${metric.targetValue} ${metric.unit} (${metric.targetDirection})`,
      );
      console.log("");
    });
  });

/**
 * Validate command - check configuration
 */
program
  .command("validate")
  .description("Validate configuration and API keys")
  .action(async () => {
    console.log("\n🔍 Validating configuration...\n");

    // Check API keys
    const apiKeys = {
      OpenAI: process.env.OPENAI_API_KEY,
      Anthropic: process.env.ANTHROPIC_API_KEY,
      "Google AI": process.env.GOOGLE_GENERATIVE_AI_API_KEY,
    };

    console.log("API Keys:");
    Object.entries(apiKeys).forEach(([name, key]) => {
      const status = key ? "✅" : "❌";
      console.log(`  ${status} ${name}`);
    });

    // Check dimension weights
    const { validateDimensionWeights, validateSubCriteriaWeights } =
      await import("./config/dimensions.js");

    console.log("\nDimension Configuration:");
    const dimWeightsValid = validateDimensionWeights();
    const subWeightsValid = validateSubCriteriaWeights();

    console.log(
      `  ${dimWeightsValid ? "✅" : "❌"} Dimension weights sum to 1.0`,
    );
    console.log(
      `  ${subWeightsValid ? "✅" : "❌"} Sub-criteria weights valid`,
    );

    // Count enabled models
    const enabledCount = getEnabledModels().length;
    console.log(`\nEnabled Models: ${enabledCount}`);

    if (enabledCount === 0) {
      console.log("  ⚠️  No models enabled. Check your configuration.");
    }

    const allValid =
      Object.values(apiKeys).some((k) => k) &&
      dimWeightsValid &&
      subWeightsValid &&
      enabledCount > 0;

    console.log(
      `\n${allValid ? "✅" : "❌"} Configuration ${allValid ? "valid" : "invalid"}\n`,
    );

    if (!allValid) {
      process.exit(1);
    }
  });

// Parse arguments
program.parse();
