# Agent Orchestrator Monorepo

This monorepo orchestrates multiple MCP servers (Serena, Playwright MCP, Neon MCP, and Sequential Thinking) and provides:
- A custom parallelization library
- A context-window playbook with Neon Postgres (pgvector)
- An HTTP API + CLI orchestrator with auth
- Background workers (BullMQ)
- A self-updating docs/SYSTEM.md job
- CI with lint/typecheck/tests and nightly SYSTEM.md updates

Quick start
- Requirements: Node 22, pnpm, Redis, Postgres (with pgvector), optional Python 3.11 + uv for Serena.
- Set env vars in .env (see .env.example).
- Install deps: corepack enable && pnpm install
- Build: pnpm -w run build
- Test: pnpm -w run test
- Dev (orchestrator): pnpm --filter @agent/mcp-orchestrator run dev

Local MCP paths
- Default local paths are read from env:
  - SERENA_PATH=/path/to/serena
  - PLAYWRIGHT_MCP_PATH=/path/to/playwright-mcp
  - NEON_MCP_PATH=/path/to/mcp-server-neon
  - SEQTHINKING_PATH=/path/to/sequentialthinking

Note: Sequential Thinking server requires a build (npm ci && npm run build) to produce dist/index.js.

