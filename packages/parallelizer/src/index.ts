import pino from 'pino';

export type Provider = 'openai' | 'anthropic' | 'mcp' | 'custom';

export interface Task<T = unknown> {
  id: string;
  provider: Provider;
  run: (signal: AbortSignal) => Promise<T>;
  priority?: number;
  timeoutMs?: number;
  retries?: number;
}

export interface Parallelizer {
  runTask: <T>(task: Task<T>, opts?: { signal?: AbortSignal }) => Promise<T>;
}

export function createParallelizer(): Parallelizer {
  const logger = pino({ name: '@agent/parallelizer' });

  return {
    async runTask<T>(task: Task<T>, opts?: { signal?: AbortSignal }): Promise<T> {
      const ac = new AbortController();
      const signal = opts?.signal ?? ac.signal;
      logger.info({ taskId: task.id, provider: task.provider }, 'runTask:start');
      try {
        const timeout = task.timeoutMs ? setTimeout(() => ac.abort(), task.timeoutMs) : undefined;
        const result = await task.run(signal);
        if (timeout) clearTimeout(timeout);
        logger.info({ taskId: task.id }, 'runTask:success');
        return result;
      } catch (err) {
        logger.error({ taskId: task.id, err }, 'runTask:error');
        throw err;
      }
    },
  };
}

