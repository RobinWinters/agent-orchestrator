import EventSource from 'eventsource';
import { spawn } from 'node:child_process';
function makeId() {
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
/**
 * Minimal SSE-based MCP client.
 * Tries to follow the convention used by servers that emit an `endpoint` SSE with a messages path.
 * If no endpoint arrives quickly, falls back to posting to the base URL directly (Playwright MCP).
 */
export class SSEMCPClient {
    opts;
    es;
    messagesUrl;
    connected = false;
    constructor(opts) {
        this.opts = opts;
    }
    async connect(timeoutMs = 5000) {
        const { baseUrl, headers } = this.opts;
        const url = new URL(baseUrl);
        // If the base URL is /mcp (Playwright convention), the default POST endpoint is /mcp/messages
        const defaultMessagesUrl = url.pathname.endsWith('/mcp')
            ? new URL(url.pathname.replace(/\/?$/, '/') + 'messages', url)
            : undefined;
        await new Promise((resolve) => {
            const es = new EventSource(url.toString(), { headers });
            this.es = es;
            let settled = false;
            const fallbackTimer = setTimeout(() => {
                if (settled)
                    return;
                // Fallback: prefer /messages for /mcp servers; otherwise base URL
                this.messagesUrl = defaultMessagesUrl ?? url;
                this.connected = true;
                settled = true;
                resolve();
            }, timeoutMs);
            es.addEventListener('open', () => {
                // Wait for endpoint or fallback after timeout
            });
            es.addEventListener('endpoint', (ev) => {
                try {
                    if (settled)
                        return;
                    const data = ev.data;
                    if (data) {
                        const endpointUrl = new URL(data, url.origin);
                        this.messagesUrl = endpointUrl;
                        this.connected = true;
                        settled = true;
                        clearTimeout(fallbackTimer);
                        resolve();
                    }
                }
                catch (_e) {
                    // ignore, will fallback
                }
            });
            es.addEventListener('error', () => {
                // keep alive; if completely broken, fallback resolves connection to allow retries by caller
            });
        });
        // Attempt MCP initialize handshake
        try {
            await this.request('initialize', {
                protocolVersion: '2024-11-05',
                capabilities: { tools: {} },
                clientInfo: { name: 'agent-orchestrator', version: '0.1.0' },
            });
        }
        catch {
            // Some servers may not require or may auto-initialize
        }
    }
    async request(method, params) {
        if (!this.connected || !this.messagesUrl) {
            throw new Error('SSEMCPClient not connected');
        }
        const req = { jsonrpc: '2.0', id: makeId(), method, params };
        const res = await fetch(this.messagesUrl, {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                accept: 'application/json, text/event-stream',
                ...(this.opts.headers ?? {}),
            },
            body: JSON.stringify(req),
        });
        if (!res.ok) {
            const text = await res.text().catch(() => '');
            throw new Error(`HTTP ${res.status} ${res.statusText}: ${text}`);
        }
        const json = (await res.json());
        if (json.error) {
            throw new Error(`${json.error.code}: ${json.error.message}`);
        }
        return json.result;
    }
    async listTools() {
        // MCP: tools/list
        return this.request('tools/list', {});
    }
    async callTool(name, args) {
        // MCP: tools/call
        return this.request('tools/call', { name, arguments: args ?? {} });
    }
    close() {
        this.es?.close();
        this.connected = false;
    }
}
/**
 * Minimal stdio-based MCP client using LSP-style Content-Length framing.
 * This client spawns the server process and communicates via its stdio.
 */
export class StdioMCPClient {
    spawnOptions;
    child;
    readBuffer = Buffer.alloc(0);
    pending = new Map();
    constructor(spawnOptions) {
        this.spawnOptions = spawnOptions;
    }
    async connect() {
        const { command, args = [], cwd, env } = this.spawnOptions;
        this.child = spawn(command, args, { cwd, env, stdio: ['pipe', 'pipe', 'pipe'] });
        this.child.on('error', (e) => {
            // Reject all pending
            for (const [, p] of this.pending)
                p.reject(e);
            this.pending.clear();
        });
        this.child.stderr.on('data', (_d) => {
            // could log if needed
        });
        this.child.stdout.on('data', (chunk) => this.onData(chunk));
        // Give the server a brief moment to start, then initialize
        await new Promise((r) => setTimeout(r, 100));
        try {
            await this.request('initialize', {
                protocolVersion: '2024-11-05',
                capabilities: { tools: {} },
                clientInfo: { name: 'agent-orchestrator', version: '0.1.0' },
            });
        }
        catch {
            // ignore if server doesn't require
        }
    }
    onData(chunk) {
        this.readBuffer = Buffer.concat([this.readBuffer, chunk]);
        while (true) {
            const sep = this.readBuffer.indexOf('\r\n\r\n');
            if (sep === -1)
                break;
            const header = this.readBuffer.slice(0, sep).toString('utf8');
            const match = /content-length:\s*(\d+)/i.exec(header);
            if (!match) {
                // Drop invalid header
                this.readBuffer = this.readBuffer.slice(sep + 4);
                continue;
            }
            const length = parseInt(match[1], 10);
            const total = sep + 4 + length;
            if (this.readBuffer.length < total)
                break;
            const body = this.readBuffer.slice(sep + 4, total).toString('utf8');
            this.readBuffer = this.readBuffer.slice(total);
            try {
                const msg = JSON.parse(body);
                if (msg.id != null) {
                    const pending = this.pending.get(msg.id);
                    if (pending) {
                        this.pending.delete(msg.id);
                        if (msg.error)
                            pending.reject(new Error(`${msg.error.code}: ${msg.error.message}`));
                        else
                            pending.resolve(msg.result);
                    }
                }
            }
            catch {
                // ignore parse errors
            }
        }
    }
    writeMessage(obj) {
        const payload = Buffer.from(JSON.stringify(obj), 'utf8');
        const header = Buffer.from(`Content-Length: ${payload.length}\r\nContent-Type: application/json\r\n\r\n`, 'utf8');
        this.child.stdin.write(header);
        this.child.stdin.write(payload);
    }
    async request(method, params) {
        const id = makeId();
        const req = { jsonrpc: '2.0', id, method, params };
        const p = new Promise((resolve, reject) => {
            this.pending.set(id, { resolve, reject });
        });
        this.writeMessage(req);
        // Add a timeout to avoid lockups
        const timeoutMs = 8000;
        return Promise.race([
            p,
            new Promise((_, reject) => setTimeout(() => reject(new Error(`stdio request timeout for ${method}`)), timeoutMs)),
        ]);
    }
    async listTools() {
        return this.request('tools/list', {});
    }
    async callTool(name, args) {
        return this.request('tools/call', { name, arguments: args ?? {} });
    }
    close() {
        try {
            this.child?.kill();
        }
        catch { }
    }
}
export async function connectDefaultMCP() {
    const serenaUrl = process.env.SERENA_SSE_URL ?? 'http://127.0.0.1:9121/sse';
    const playwrightUrl = process.env.PLAYWRIGHT_SSE_URL ?? 'http://127.0.0.1:8931/mcp';
    const serena = new SSEMCPClient({ baseUrl: serenaUrl });
    await serena.connect();
    const playwright = new SSEMCPClient({ baseUrl: playwrightUrl });
    await playwright.connect();
    return { serena, playwright };
}
export async function connectSequentialThinkingStdio() {
    const seqPath = process.env.SEQTHINKING_PATH ?? '/path/to/sequentialthinking';
    const client = new StdioMCPClient({ command: 'node', args: ['dist/index.js'], cwd: seqPath });
    await client.connect();
    return client;
}
//# sourceMappingURL=mcp.js.map