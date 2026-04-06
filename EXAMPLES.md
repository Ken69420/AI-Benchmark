# Example Usage Scenarios

This document demonstrates practical examples of using the AI Benchmark system.

## Scenario 1: First-Time Benchmark Run

### Goal

Evaluate all AI models to find the best one for your QA automation needs.

### Steps

1. **Setup Environment**

```bash
# Install dependencies
npm install

# Configure API keys
cp .env.example .env
# Edit .env and add your keys
```

2. **Validate Configuration**

```bash
npm start validate
```

Expected output:

```
🔍 Validating configuration...

API Keys:
  ✅ OpenAI
  ✅ Anthropic
  ✅ Google AI

Dimension Configuration:
  ✅ Dimension weights sum to 1.0
  ✅ Sub-criteria weights valid

Enabled Models: 8

✅ Configuration valid
```

3. **Run Benchmark**

```bash
npm run benchmark
```

This will:

- Evaluate all 8 models
- Take approximately 5-10 minutes
- Generate reports in `./results/`

4. **View Results**

```bash
# Open HTML report in browser
open results/benchmark-report-*.html

# Or view console summary (already displayed)
```

---

## Scenario 2: Compare Specific Models Only

### Goal

You want to compare only GPT-4 and Claude 3 models.

### Command

```bash
npm start benchmark --models gpt-4 gpt-4-turbo claude-3-opus claude-3-sonnet
```

### Output

```
🚀 Starting benchmark for 4 models...

📊 Evaluating GPT-4...
✅ GPT-4 completed in 8.2s - Score: 82.5% (B+)

📊 Evaluating GPT-4 Turbo...
✅ GPT-4 Turbo completed in 6.1s - Score: 87.3% (A)

📊 Evaluating Claude 3 Opus...
✅ Claude 3 Opus completed in 9.5s - Score: 85.1% (A-)

📊 Evaluating Claude 3 Sonnet...
✅ Claude 3 Sonnet completed in 5.8s - Score: 84.2% (B+)

✨ Benchmark complete! Evaluated 4 models.
```

---

## Scenario 3: Cost-Optimized Quick Test

### Goal

Test only the most cost-effective models to stay within budget.

### Steps

1. **Check Which Models Are Cheapest**

```bash
npm start list
```

2. **Run Only Budget Models**

```bash
npm start benchmark --models gpt-3.5-turbo claude-3-haiku gemini-flash
```

### Expected Cost

- GPT-3.5 Turbo: ~$0.03
- Claude 3 Haiku: ~$0.05
- Gemini Flash: ~$0.02
- **Total: ~$0.10**

---

## Scenario 4: Verbose Debugging Mode

### Goal

Understand exactly what each evaluator is testing.

### Command

```bash
npm start benchmark --models gpt-4-turbo --verbose
```

### Output

```
📊 Evaluating GPT-4 Turbo...
  → Evaluating Impact...
  → Evaluating Feasibility...
  → Evaluating Quality & Safety...
  → Evaluating Maintainability...
✅ GPT-4 Turbo completed in 7.3s - Score: 87.3% (A)
```

---

## Scenario 5: Custom Output Directory

### Goal

Save reports to a specific directory for archival or sharing.

### Command

```bash
npm start benchmark --output ./archive/2026-q2/week1
```

Reports will be saved in:

```
./archive/2026-q2/week1/
├── benchmark-report-1234567890.json
├── benchmark-report-1234567890.html
└── benchmark-report-1234567890.pdf
```

---

## Scenario 6: Generate Only HTML Reports

### Goal

Generate lightweight HTML reports without PDFs to save time.

### Command

```bash
npm start benchmark --format html
```

---

## Scenario 7: Re-generate Reports from Existing Results

### Goal

You ran a benchmark yesterday and want to regenerate the HTML with updated styling.

### Steps

1. **Find Existing JSON Report**

```bash
ls -lt results/*.json | head -1
```

2. **Regenerate Reports**

```bash
npm start report results/benchmark-report-1234567890.json --format all
```

This creates new HTML and PDF from the existing data without re-running the benchmark.

---

## Scenario 8: Weekly CI/CD Benchmark

### Goal

Automatically run benchmarks every Monday and track trends over time.

### GitHub Actions Workflow

Create `.github/workflows/weekly-benchmark.yml`:

```yaml
name: Weekly AI Benchmark

on:
  schedule:
    # Every Monday at 9 AM UTC
    - cron: "0 9 * * 1"
  workflow_dispatch: # Manual trigger

jobs:
  benchmark:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: "18"

      - name: Install Dependencies
        run: npm install

      - name: Build
        run: npm run build

      - name: Run Benchmark
        run: npm run benchmark:ci
        env:
          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
          GOOGLE_GENERATIVE_AI_API_KEY: ${{ secrets.GOOGLE_AI_KEY }}

      - name: Upload Results
        uses: actions/upload-artifact@v3
        with:
          name: benchmark-results-${{ github.run_number }}
          path: results/
          retention-days: 90

      - name: Comment on Commit
        uses: actions/github-script@v6
        with:
          script: |
            const fs = require('fs');
            const report = JSON.parse(
              fs.readFileSync('results/benchmark-report.json', 'utf8')
            );
            const summary = report.summary;

            github.rest.repos.createCommitComment({
              owner: context.repo.owner,
              repo: context.repo.repo,
              commit_sha: context.sha,
              body: `## 📊 Weekly Benchmark Results
              
              **Top Model:** ${summary.topModel.modelName} (${summary.topModel.score}%)
              **Average Score:** ${summary.avgScore}%
              **Models Tested:** ${summary.totalModels}
              
              [View Full Report](https://github.com/${context.repo.owner}/${context.repo.repo}/actions/runs/${context.runId})
              `
            });
```

---

## Scenario 9: Custom Model Configuration

### Goal

Add support for Azure OpenAI or a custom endpoint.

### Steps

1. **Edit `src/config/models.ts`**

```typescript
import { ModelProvider } from './models.js';

// Add new provider
export enum ModelProvider {
  OPENAI = 'openai',
  ANTHROPIC = 'anthropic',
  GOOGLE = 'google',
  AZURE = 'azure',  // New
}

// Add to MODEL_REGISTRY
{
  id: 'azure-gpt-4',
  provider: ModelProvider.AZURE,
  modelName: 'gpt-4',
  displayName: 'Azure GPT-4',
  description: 'GPT-4 via Azure OpenAI',
  maxTokens: 4096,
  temperature: 0.7,
  enabled: true,
}
```

2. **Update Provider Factory**

Edit `src/providers/provider-factory.ts` to add Azure support:

```typescript
case ModelProvider.AZURE:
  return openai(modelConfig.modelName, {
    baseURL: process.env.AZURE_OPENAI_ENDPOINT,
    apiKey: process.env.AZURE_OPENAI_KEY,
  });
```

3. **Add Environment Variable**

```bash
echo "AZURE_OPENAI_ENDPOINT=https://your-instance.openai.azure.com" >> .env
echo "AZURE_OPENAI_KEY=your-azure-key" >> .env
```

4. **Rebuild and Test**

```bash
npm run build
npm start benchmark --models azure-gpt-4
```

---

## Scenario 10: Adjust Evaluation Weights

### Goal

Your organization values cost over performance. Adjust weights to prioritize Feasibility dimension.

### Steps

1. **Edit `src/config/dimensions.ts`**

Change:

```typescript
{
  id: 'impact',
  name: 'Impact',
  weight: 0.35,  // From 0.35
  // ...
},
{
  id: 'feasibility',
  name: 'Feasibility',
  weight: 0.25,  // From 0.25
  // ...
}
```

To:

```typescript
{
  id: 'impact',
  name: 'Impact',
  weight: 0.25,  // Reduced to 0.25
  // ...
},
{
  id: 'feasibility',
  name: 'Feasibility',
  weight: 0.35,  // Increased to 0.35
  // ...
}
```

2. **Validate Weights**

```bash
npm run build
npm start validate
```

Output:

```
Dimension Configuration:
  ✅ Dimension weights sum to 1.0  # Must still equal 100%
  ✅ Sub-criteria weights valid
```

3. **Re-run Benchmark**

```bash
npm run benchmark
```

Models with lower costs will now rank higher.

---

## Scenario 11: Integrate with Slack Notifications

### Goal

Post benchmark results to a Slack channel.

### Script

Create `scripts/notify-slack.js`:

```javascript
import fetch from "node-fetch";
import fs from "fs/promises";

async function notifySlack() {
  const report = JSON.parse(
    await fs.readFile("./results/benchmark-report.json", "utf8"),
  );

  const topModel = report.summary.topModel;

  const message = {
    text: "📊 AI Benchmark Complete",
    blocks: [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: "🎯 AI Benchmark Results",
        },
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*Top Model:*\n${topModel.modelName}`,
          },
          {
            type: "mrkdwn",
            text: `*Score:*\n${topModel.score}% (${topModel.grade})`,
          },
          {
            type: "mrkdwn",
            text: `*Average:*\n${report.summary.avgScore}%`,
          },
          {
            type: "mrkdwn",
            text: `*Models Tested:*\n${report.summary.totalModels}`,
          },
        ],
      },
    ],
  };

  await fetch(process.env.SLACK_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(message),
  });

  console.log("✅ Slack notification sent");
}

notifySlack().catch(console.error);
```

### Usage

```bash
npm run benchmark
node scripts/notify-slack.js
```

---

## Scenario 12: Extract Specific Metrics

### Goal

Get just the cost and latency data for all models.

### Script

Create `scripts/extract-metrics.js`:

```javascript
import fs from "fs/promises";

async function extractMetrics() {
  const report = JSON.parse(
    await fs.readFile("./results/benchmark-report.json", "utf8"),
  );

  const metrics = report.results.map((r) => ({
    model: r.modelName,
    latency: r.dimensions
      .find((d) => d.id === "feasibility")
      .subCriteria.find((s) => s.name.includes("Cost / Latency")).notes,
    executionTime: `${(r.executionTimeMs / 1000).toFixed(1)}s`,
  }));

  console.table(metrics);
}

extractMetrics().catch(console.error);
```

### Output

```
┌─────────┬─────────────────┬──────────────────┬─────────────────┐
│ (index) │     model       │     latency      │ executionTime   │
├─────────┼─────────────────┼──────────────────┼─────────────────┤
│    0    │ 'GPT-4 Turbo'   │ 'Latency: 1.2s'  │    '7.3s'       │
│    1    │ 'Claude 3 Opus' │ 'Latency: 2.1s'  │    '9.5s'       │
└─────────┴─────────────────┴──────────────────┴─────────────────┘
```

---

## Scenario 13: Track Trends Over Time

### Goal

Compare this week's results with last week's.

### Steps

1. **Save Reports with Dates**

```bash
# Week 1
npm start benchmark --output ./results/week-1 --format json

# Week 2
npm start benchmark --output ./results/week-2 --format json
```

2. **Create Comparison Script**

`scripts/compare-weeks.js`:

```javascript
import fs from "fs/promises";

async function compare() {
  const week1 = JSON.parse(
    await fs.readFile("./results/week-1/benchmark-report.json"),
  );
  const week2 = JSON.parse(
    await fs.readFile("./results/week-2/benchmark-report.json"),
  );

  console.log("Week-over-Week Comparison:\n");

  week1.results.forEach((w1Model) => {
    const w2Model = week2.results.find((m) => m.modelId === w1Model.modelId);
    if (w2Model) {
      const change =
        w2Model.overallScore.percentage - w1Model.overallScore.percentage;
      const arrow = change > 0 ? "📈" : change < 0 ? "📉" : "➡️";
      console.log(
        `${arrow} ${w1Model.modelName}: ${w1Model.overallScore.percentage}% → ` +
          `${w2Model.overallScore.percentage}% (${change > 0 ? "+" : ""}${change.toFixed(1)}%)`,
      );
    }
  });
}

compare().catch(console.error);
```

---

## Tips & Best Practices

### 💡 Performance Tips

- Run benchmarks during off-peak hours to get consistent latency measurements
- Use `--models` flag to test subsets during development
- Cache results for trend analysis rather than re-running daily

### 💰 Cost Management

- Start with cheap models (GPT-3.5, Gemini Flash, Claude Haiku)
- Use `--format json` to skip PDF generation if not needed
- Set `enabled: false` for expensive models during testing

### 📊 Reporting

- HTML reports are interactive and best for sharing with stakeholders
- JSON reports are ideal for programmatic analysis and CI/CD
- PDF reports are suitable for formal documentation and archival

### 🔒 Security

- Never commit `.env` file or API keys
- Use GitHub Secrets for CI/CD pipelines
- Rotate API keys regularly
- Review reports before sharing externally (may contain prompts/responses)

---

## Common Commands Reference

```bash
# Development
npm install              # Install dependencies
npm run build            # Compile TypeScript
npm run dev              # Watch mode compilation

# Validation
npm start validate       # Check configuration
npm start list           # List available models
npm start info           # Show evaluation criteria

# Benchmarking
npm run benchmark                          # Run all models
npm start benchmark --models gpt-4         # Specific models
npm start benchmark --verbose              # Verbose output
npm start benchmark --format html          # HTML only
npm start benchmark --output ./custom-dir  # Custom directory

# Reports
npm start report results/file.json         # Regenerate from JSON
npm start report results/file.json --format pdf  # PDF only
```

---

## Next: Run Your First Benchmark!

```bash
# 1. Set up
cp .env.example .env
# Add your API keys to .env

# 2. Build
npm install
npm run build

# 3. Validate
npm start validate

# 4. Run!
npm run benchmark

# 5. View results
open results/benchmark-report-*.html
```

🎉 **You're ready to evaluate AI models for your QA automation needs!**
