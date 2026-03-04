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
    runTask: <T>(task: Task<T>, opts?: {
        signal?: AbortSignal;
    }) => Promise<T>;
}
export declare function createParallelizer(): Parallelizer;
