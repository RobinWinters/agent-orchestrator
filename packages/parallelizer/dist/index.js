import pino from 'pino';
export function createParallelizer() {
    const logger = pino({ name: '@agent/parallelizer' });
    return {
        async runTask(task, opts) {
            const ac = new AbortController();
            const signal = opts?.signal ?? ac.signal;
            logger.info({ taskId: task.id, provider: task.provider }, 'runTask:start');
            try {
                const timeout = task.timeoutMs ? setTimeout(() => ac.abort(), task.timeoutMs) : undefined;
                const result = await task.run(signal);
                if (timeout)
                    clearTimeout(timeout);
                logger.info({ taskId: task.id }, 'runTask:success');
                return result;
            }
            catch (err) {
                logger.error({ taskId: task.id, err }, 'runTask:error');
                throw err;
            }
        },
    };
}
//# sourceMappingURL=index.js.map