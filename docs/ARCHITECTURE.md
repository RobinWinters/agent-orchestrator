# Architecture

- packages/parallelizer: scheduling and adapters for LLM/MCP with budgets + OTel
- packages/context-playbook: Neon Postgres (pgvector) + Redis cache + policies
- packages/mcp-orchestrator: HTTP API + CLI + process supervisor for MCP servers
- packages/worker: BullMQ queues for orchestration and maintenance
- packages/self-updater: metrics collector that updates docs/SYSTEM.md

Data stores
- Neon Postgres: memories, embeddings, job results
- Redis: hot cache and BullMQ

Observability
- OpenTelemetry traces/metrics, Pino structured logging

