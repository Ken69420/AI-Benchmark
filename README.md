# AI Benchmark for QA/Testing Automation

A comprehensive Node.js/TypeScript tool for evaluating AI models across multiple dimensions relevant to automated testing and QA use cases.

## Features

- **Multi-model support**: OpenAI, Anthropic, Google AI, and more via Vercel AI SDK
- **Comprehensive evaluation**: Impact, Feasibility, Quality & Safety, Maintainability
- **Benchmark scenarios**: Test generation, bug triage, flaky test detection, code review
- **Success metrics**: Flaky test rate, triage time, PR cycle time, escaped defects, coverage uplift
- **Rich reporting**: JSON, HTML, and PDF outputs
- **CI/CD ready**: GitHub Actions integration support

## Quick Start

### Prerequisites

- Node.js >= 18.0.0
- API keys for AI providers you want to test

### Installation

```bash
npm install
```

### Configuration

1. Copy `.env.example` to `.env`:

   ```bash
   cp .env.example .env
   ```

2. Add your API keys to `.env`:
   ```
   OPENAI_API_KEY=sk-...
   ANTHROPIC_API_KEY=sk-ant-...
   GOOGLE_GENERATIVE_AI_API_KEY=...
   ```

### Build

```bash
npm run build
```

### Run Benchmarks

```bash
# Run all benchmarks
npm run benchmark

# Run benchmarks and generate reports
npm run benchmark && npm run report

# For CI/CD
npm run benchmark:ci
```

## Architecture

```
src/
├── config/          # Model registry, dimensions, metrics definitions
├── providers/       # Multi-model abstraction layer
├── evaluators/      # Dimension-specific evaluation logic
├── benchmarks/      # Scenario definitions and runner
├── metrics/         # Data collection and calculation
├── reports/         # Report generation (JSON, HTML, PDF)
└── utils/           # Shared utilities
```

## Evaluation Dimensions

### Impact

- Time saved / cycle time reduction
- Defects found earlier / escaped defect reduction
- Coverage or quality improvement

### Feasibility

- Integration effort (CI/CD, repo tooling, test frameworks)
- Data availability (logs, test history, ticket data)
- Cost / latency

### Quality & Safety

- Repeatability and stability in CI
- Auditability and evidence linkage
- Privacy/IP compliance

### Maintainability

- Ongoing prompt/tuning burden
- Vendor lock-in risk
- Reusability across teams/projects

## Success Metrics

1. Flaky test rate (%)
2. Triage time per failure (minutes)
3. PR cycle time / time-to-merge
4. Escaped defects per release
5. Coverage uplift / mutation score uplift
6. % AI-generated suggestions accepted with minimal edits

## License

MIT
