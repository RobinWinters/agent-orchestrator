import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
export async function connectSerenaSSEAndListTools(baseUrl = 'http://127.0.0.1:9121/sse') {
    const client = new Client({ name: 'agent-orchestrator', version: '0.1.0' }, { capabilities: { tools: {} } });
    const transport = new SSEClientTransport(new URL(baseUrl));
    await client.connect(transport);
    const tools = await client.listTools();
    return { client, tools };
}
export async function connectPlaywrightSSEAndListTools(baseUrl = 'http://127.0.0.1:8931/mcp') {
    const client = new Client({ name: 'agent-orchestrator', version: '0.1.0' }, { capabilities: { tools: {} } });
    const transport = new SSEClientTransport(new URL(baseUrl));
    await client.connect(transport);
    const tools = await client.listTools();
    return { client, tools };
}
export async function connectSequentialThinkingStdioAndListTools(seqPath = '/path/to/sequentialthinking') {
    const client = new Client({ name: 'agent-orchestrator', version: '0.1.0' }, { capabilities: { tools: {} } });
    const transport = new StdioClientTransport({ command: 'node', args: ['dist/index.js'], cwd: seqPath });
    await client.connect(transport);
    const tools = await client.listTools();
    return { client, tools };
}
export async function connectPlaywrightStdioAndListTools(pwPath = '/path/to/playwright-mcp') {
    const client = new Client({ name: 'agent-orchestrator', version: '0.1.0' }, { capabilities: { tools: {} } });
    const transport = new StdioClientTransport({ command: 'node', args: ['index.js'], cwd: pwPath });
    await client.connect(transport);
    const tools = await client.listTools();
    return { client, tools };
}
//# sourceMappingURL=mcp-sdk.js.map