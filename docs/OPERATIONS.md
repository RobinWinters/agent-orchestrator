# Operations and Runbooks

Local
- cp .env.example .env and fill values
- pnpm install
- pnpm -w run build
- Start orchestrator: pnpm --filter @agent/mcp-orchestrator run dev

CI/CD
- Lint/typecheck on PRs
- Tests on PRs and main
- Nightly SYSTEM.md update job commits changes automatically

Troubleshooting
- Ensure Neon Postgres URL works and pgvector extension is available
- For Serena: verify Python 3.11 and uv installed
- For Sequential Thinking: build the server to produce dist/index.js

