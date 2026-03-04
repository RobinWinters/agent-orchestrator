# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

Agent Orchestrator is a pnpm monorepo that orchestrates multiple MCP servers (Serena, Playwright MCP, Neon MCP, Sequential Thinking) with a custom parallelization library, context-window management via Neon Postgres (pgvector), HTTP API + CLI orchestrator with auth, background workers (BullMQ), and self-updating documentation.

## Essential Commands

### Initial Setup
```bash
# Prerequisites: Node 22.x, pnpm, Redis, Postgres with pgvector
corepack enable
pnpm install
cp .env.example .env  # Configure with your environment values
```

### Core Development Commands
```bash
# Build all workspaces
pnpm -w run build

# Run all tests
pnpm -w run test

# Lint and typecheck
pnpm -w run lint
pnpm -w run typecheck

# Full CI check (lint + typecheck + test)
pnpm run ci

# Development mode (all workspaces in parallel)
pnpm -w run dev
```

### Package-Specific Commands

#### MCP Orchestrator (HTTP API + CLI)
```bash
pnpm --filter @agent/mcp-orchestrator run dev      # Watch mode
pnpm --filter @agent/mcp-orchestrator run build    # Build
pnpm --filter @agent/mcp-orchestrator run start    # Production start

# MCP server management
pnpm --filter @agent/mcp-orchestrator run mcp:start             # Spawn MCP servers
pnpm --filter @agent/mcp-orchestrator run mcp:connect           # Connect default
pnpm --filter @agent/mcp-orchestrator run mcp:connect:stdio     # Connect via stdio
pnpm --filter @agent/mcp-orchestrator run mcp:connect:sdk       # Connect via SDK
```

#### Parallelizer (Scheduling Library)
```bash
pnpm --filter @agent/parallelizer run dev
pnpm --filter @agent/parallelizer run test    # Includes coverage report
```

#### Context Playbook (Memory Management)
```bash
pnpm --filter @agent/context-playbook run dev
pnpm --filter @agent/context-playbook run test
```

#### Worker (Background Jobs)
```bash
pnpm --filter @agent/worker run dev
pnpm --filter @agent/worker run start    # Requires REDIS_URL
```

#### Self-Updater (System Documentation)
```bash
pnpm --filter @agent/self-updater run dev
pnpm --filter @agent/self-updater run update    # Updates docs/SYSTEM.md
```

### Debugging Commands
```bash
# Pretty-print Pino logs
pnpm --filter @agent/mcp-orchestrator run dev | pnpm pino-pretty -t

# Run single test file
pnpm --filter @agent/parallelizer exec vitest run test/basic.test.ts

# Test with E2E configuration (if available)
pnpm run test:e2e
```

## Architecture Overview

### Workspace Structure
- **packages/mcp-orchestrator**: Fastify HTTP API + CLI, MCP server process supervisor, auth (Basic/Bearer)
- **packages/parallelizer**: LLM/MCP task scheduling with budget constraints, OpenTelemetry support
- **packages/context-playbook**: Context-window policies, memory tiers, pgvector similarity search, PII scrubbing
- **packages/worker**: BullMQ background job processing for orchestration and maintenance
- **packages/self-updater**: Metrics collector that auto-updates docs/SYSTEM.md

### Data Flow
1. Orchestrator spawns and manages MCP servers (Serena, Playwright MCP, Neon MCP, Sequential Thinking)
2. Parallelizer schedules concurrent tool/LLM calls within token budgets
3. Context Playbook manages memory across tiers using Redis cache and Postgres pgvector
4. Worker processes async orchestration tasks via BullMQ queues
5. Self-updater periodically collects metrics and updates system documentation

### Storage
- **Neon Postgres** (or local Postgres): Memories, embeddings, job results (requires pgvector extension)
- **Redis**: Hot cache layer and BullMQ job queues

## Environment Configuration

### Required Environment Variables
```bash
# LLM APIs
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
OPENROUTER_API_KEY=

# Data Stores
DATABASE_URL=postgres://user:pass@host:5432/db
REDIS_URL=redis://localhost:6379

# Orchestrator Auth (set at least one)
ORCH_HTTP_BASIC_USER=
ORCH_HTTP_BASIC_PASS=
ORCH_HTTP_BEARER_TOKEN=

# MCP Server Paths
SERENA_PATH=/path/to/serena
PLAYWRIGHT_MCP_PATH=/path/to/playwright-mcp
NEON_MCP_PATH=/path/to/mcp-server-neon
SEQTHINKING_PATH=/path/to/sequentialthinking

# Neon API (if using Neon cloud)
NEON_API_KEY=
```

### Service Setup

#### Redis (via Docker)
```bash
docker run --name redis -p 6379:6379 -d redis:7-alpine
```

#### Postgres with pgvector (via Docker)
```bash
docker run --name pgvector \
  -e POSTGRES_PASSWORD=postgres \
  -p 5432:5432 \
  -d ankane/pgvector:latest

# Enable pgvector extension
psql "$DATABASE_URL" -c "CREATE EXTENSION IF NOT EXISTS vector;"
```

### MCP Server Requirements
- **Serena**: Python 3.11 + uv package manager
- **Sequential Thinking**: Must be built (`npm ci && npm run build` in its repo to generate dist/index.js)
- **Playwright MCP, Neon MCP**: Ensure repos exist at configured paths

## Development Workflow

### Typical Development Loop
```bash
# Terminal 1: Start all dev watchers
pnpm -w run dev

# Terminal 2: Start MCP servers
pnpm --filter @agent/mcp-orchestrator run mcp:start

# Terminal 3: Start worker (if needed)
pnpm --filter @agent/worker run start

# Test API with auth
curl -H "Authorization: Bearer $ORCH_HTTP_BEARER_TOKEN" http://localhost:PORT/health
```

### Testing Strategy
- Unit tests: `pnpm -w run test`
- E2E tests: `pnpm run test:e2e` (when configured)
- Coverage: `pnpm --filter @agent/parallelizer run test` (generates coverage report)
- Single test: `pnpm --filter [package] exec vitest run [test-file]`

## Troubleshooting

### Common Issues

**Postgres/pgvector errors**
```bash
# Verify pgvector extension
psql "$DATABASE_URL" -c "SELECT * FROM pg_extension WHERE extname = 'vector';"
# If missing, create it
psql "$DATABASE_URL" -c "CREATE EXTENSION IF NOT EXISTS vector;"
```

**Redis connection failures**
```bash
# Test Redis connection
redis-cli -u "$REDIS_URL" ping
# Should return "PONG"
```

**MCP server issues**
- Sequential Thinking not found: Build it first (`npm ci && npm run build` in SEQTHINKING_PATH)
- Serena errors: Verify Python 3.11 and uv (`python3.11 --version && uv --version`)

**Auth failures (401/403)**
- Verify ORCH_HTTP_BASIC_USER/PASS or ORCH_HTTP_BEARER_TOKEN are set
- Check request headers match expected auth method

**Build/TypeScript errors**
```bash
# Clean and rebuild
rm -rf packages/*/dist
pnpm -w run build

# Check TypeScript config
pnpm -w run typecheck
```

## Key Project Patterns

### Monorepo Management
- Use `pnpm -w` for workspace-wide commands
- Use `pnpm --filter @agent/[package]` for package-specific commands
- All packages use TypeScript with ES2022 target and NodeNext modules
- Shared base TypeScript config in tsconfig.base.json

### Logging and Observability
- Structured logging via Pino (use `pino-pretty` for development)
- OpenTelemetry traces/metrics planned for parallelizer and orchestrator

### Testing Approach
- Vitest for all testing (unit and E2E)
- Tests located alongside source or in test/ directories
- Coverage reports generated for parallelizer package

### Process Management
- Orchestrator manages MCP server lifecycles
- Worker handles async jobs via BullMQ
- Self-updater runs periodic maintenance tasks

## References
- **README.md**: Quick start guide and MCP server paths
- **docs/ARCHITECTURE.md**: Component details and data flows
- **docs/OPERATIONS.md**: Deployment runbooks and CI/CD
- **docs/CONTEXT_PLAYBOOK.md**: Memory management policies
- **docs/SYSTEM.md**: Auto-generated system metrics and status
