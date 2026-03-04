export type Transport = 'sse' | 'stdio';
export interface MCPClientOptions {
    baseUrl: string;
    headers?: Record<string, string>;
}
export interface JsonRpcRequest<P = any> {
    jsonrpc: '2.0';
    id: string | number;
    method: string;
    params?: P;
}
export interface JsonRpcResponse<R = any> {
    jsonrpc: '2.0';
    id: string | number;
    result?: R;
    error?: {
        code: number;
        message: string;
        data?: any;
    };
}
/**
 * Minimal SSE-based MCP client.
 * Tries to follow the convention used by servers that emit an `endpoint` SSE with a messages path.
 * If no endpoint arrives quickly, falls back to posting to the base URL directly (Playwright MCP).
 */
export declare class SSEMCPClient {
    private opts;
    private es?;
    private messagesUrl?;
    private connected;
    constructor(opts: MCPClientOptions);
    connect(timeoutMs?: number): Promise<void>;
    request<T = any>(method: string, params?: any): Promise<T>;
    listTools(): Promise<any>;
    callTool(name: string, args?: Record<string, any>): Promise<any>;
    close(): void;
}
/**
 * Minimal stdio-based MCP client using LSP-style Content-Length framing.
 * This client spawns the server process and communicates via its stdio.
 */
export declare class StdioMCPClient {
    private spawnOptions;
    private child?;
    private readBuffer;
    private pending;
    constructor(spawnOptions: {
        command: string;
        args?: string[];
        cwd?: string;
        env?: NodeJS.ProcessEnv;
    });
    connect(): Promise<void>;
    private onData;
    private writeMessage;
    request<T = any>(method: string, params?: any): Promise<T>;
    listTools(): Promise<any>;
    callTool(name: string, args?: Record<string, any>): Promise<any>;
    close(): void;
}
export interface MCPConnections {
    serena?: SSEMCPClient;
    playwright?: SSEMCPClient;
}
export declare function connectDefaultMCP(): Promise<MCPConnections>;
export declare function connectSequentialThinkingStdio(): Promise<StdioMCPClient>;
