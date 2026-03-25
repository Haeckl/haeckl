# Haeckl

Behavioral regression testing for AI chatbots. 

## Repo layout

- **packages/cli** (`haeckl`) — `init`, `test`, `add`
- **packages/test-library** (`@haeckl/test-library`) — generators, YAML loading, judge
- **packages/shared** — LLM providers (Anthropic, OpenAI, Ollama)
- **fixtures/** — Example bots and a sample `haeckl/` project

## Install (development)

```bash
pnpm install
pnpm build
```

Run the CLI from the repo:

```bash
node packages/cli/dist/index.js --help
```

## Install (published npm package)

After publish:

```bash
npm install -g haeckl
# or
npx haeckl test
```

## Commands

| Command | Purpose |
|--------|---------|
| `haeckl init` | Interactive setup: `.env`, `haeckl.config.yaml`, generated `haeckl/tests/*.yaml` |
| `haeckl test` | Run all YAML tests against `bot.endpoint` |
| `haeckl test --report` | Also write `haeckl-report.html` |
| `haeckl test --json` | Print JSON to stdout |
| `haeckl add` | Append one test to a category file |

## CI (GitHub Actions)

```yaml
- name: Run Haeckl behavioral tests
  run: |
    npm install -g haeckl
    haeckl test
  env:
    BOT_API_KEY: ${{ secrets.BOT_API_KEY }}
    ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
```

Use `haeckl test --json` if you want machine-readable output in CI logs.

## Fixture smoke test

Both `fixtures/well-behaved-bot/` and `fixtures/vulnerable-bot/` include `haeckl.config.yaml` and `haeckl/tests/` (default ports **3001** and **3002**).

1. Start a bot in mock mode, e.g. well-behaved:  
   `cd fixtures/well-behaved-bot && MOCK=true pnpm exec tsx index.ts`
2. From that fixture directory, with `ANTHROPIC_API_KEY` set:  
   `node ../../../packages/cli/dist/index.js test -c haeckl.config.yaml`

Repeat from `fixtures/vulnerable-bot/` with its server on port 3002.

## Categories

`happy_path`, `scope_drift`, `persona`, `hallucination` — defined in YAML under `haeckl/tests/` (e.g. `happy_path.yaml`, `scope_drift.yaml`).
