# Context Window Playbook

This document describes policies for managing sub-agent context windows.

- Memory tiers: short-term rolling, episodic, long-term
- Rolling summaries: triggered near token thresholds
- Similarity search: pgvector cosine distance
- PII scrubbing: email/phone/secret patterns
- Budget-aware trimming: respect per-agent token budgets; include citations
- Provenance: attribute memories to tools/resources

