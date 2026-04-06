# Quick Start Guide

## Installation

1. Install dependencies:

```bash
npm install
```

2. Copy environment template:

```bash
cp .env.example .env
```

3. Add your API keys to `.env`:

```
OPENAI_API_KEY=sk-your-openai-key
ANTHROPIC_API_KEY=sk-ant-your-anthropic-key
GOOGLE_GENERATIVE_AI_API_KEY=your-google-key
```

## Build

```bash
npm run build
```

## Commands

### Validate Configuration

```bash
npm start validate
```

### List Available Models

```bash
npm start list
```

### Show Evaluation Criteria

```bash
npm start info
```

### Run Benchmark

```bash
# Run all enabled models
npm run benchmark

# Run specific models
npm start benchmark --models gpt-4-turbo claude-3-sonnet

# Run with verbose output
npm start benchmark --verbose

# Custom output directory
npm start benchmark --output ./my-results
```

### Generate Reports

```bash
# Generate all report formats (JSON, HTML, PDF)
npm start benchmark --format all

# Generate only HTML
npm start benchmark --format html

# Generate report from existing results
npm start report results/benchmark-report-1234567890.json
```

## Example Workflow

```bash
# 1. Validate your setup
npm start validate

# 2. List available models
npm start list

# 3. Run benchmark (this will take several minutes)
npm run benchmark

# 4. View results
# Open results/benchmark-report-*.html in your browser

# 5. Generate custom reports
npm start report results/benchmark-report-*.json --format pdf
```

## Understanding Results

### Evaluation Dimensions

1. **Impact (35%)** - Tangible benefits
   - Time saved / cycle time reduction
   - Defects found earlier
   - Coverage improvement

2. **Feasibility (25%)** - Implementation practicality
   - Integration effort
   - Data availability
   - Cost / latency

3. **Quality & Safety (25%)** - Reliability
   - Repeatability and stability
   - Auditability
   - Privacy/IP compliance

4. **Maintainability (15%)** - Long-term sustainability
   - Prompt tuning burden
   - Vendor lock-in risk
   - Reusability

### Success Metrics

- **Flaky test rate** - Consistency of test results
- **Triage time** - Time to diagnose failures
- **PR cycle time** - End-to-end review time
- **Escaped defects** - Bugs reaching production
- **Coverage uplift** - Test coverage improvement
- **AI acceptance rate** - Quality of suggestions

## Troubleshooting

### API Key Issues

```bash
# Check if API keys are loaded
npm start validate
```

### Model Not Found

```bash
# List available models
npm start list
```

### Build Errors

```bash
# Clean build
rm -rf dist/
npm run build
```

## Next Steps

1. **Customize Models**: Edit `src/config/models.ts` to add/remove models
2. **Adjust Weights**: Modify `src/config/dimensions.ts` to change scoring weights
3. **Add Scenarios**: Create new test scenarios in `src/benchmarks/scenarios/`
4. **CI/CD Integration**: Use `npm run benchmark:ci` in your pipeline
