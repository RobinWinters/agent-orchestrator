#!/usr/bin/env node
import Fastify from 'fastify';
import cors from '@fastify/cors';
import basicAuth from '@fastify/basic-auth';
import bearerAuth from '@fastify/bearer-auth';
import pino from 'pino';
import { execa } from 'execa';
const logger = pino({ name: '@agent/mcp-orchestrator' });
function env(name, defaultValue) {
    return process.env[name] ?? defaultValue;
}
const DEFAULTS = {
    SERENA_PATH: '/path/to/serena',
    PLAYWRIGHT_MCP_PATH: '/path/to/playwright-mcp',
    NEON_MCP_PATH: '/path/to/mcp-server-neon',
    SEQTHINKING_PATH: '/path/to/sequentialthinking',
};
async function spawnSerena() {
    const SERENA_PATH = env('SERENA_PATH', DEFAULTS.SERENA_PATH);
    // Prefer uv run; fallback to serena if uv missing
    try {
        const child = execa('uv', ['run', '--directory', SERENA_PATH, 'serena', 'start-mcp-server', '--transport', 'sse', '--port', '9121'], {
            stdio: 'inherit',
        });
        logger.info({ SERENA_PATH }, 'Serena (uv) starting');
        return child;
    }
    catch {
        const child = execa('serena', ['start-mcp-server', '--transport', 'sse', '--port', '9121'], { stdio: 'inherit', cwd: SERENA_PATH });
        logger.info({ SERENA_PATH }, 'Serena (direct) starting');
        return child;
    }
}
async function spawnPlaywright() {
    const PLAYWRIGHT_MCP_PATH = env('PLAYWRIGHT_MCP_PATH', DEFAULTS.PLAYWRIGHT_MCP_PATH);
    const child = execa('node', ['cli.js', '--headless', '--browser', 'chromium'], {
        stdio: 'inherit',
        cwd: PLAYWRIGHT_MCP_PATH,
    });
    logger.info({ PLAYWRIGHT_MCP_PATH }, 'Playwright MCP starting');
    return child;
}
async function spawnNeon() {
    const NEON_MCP_PATH = env('NEON_MCP_PATH', DEFAULTS.NEON_MCP_PATH);
    const NEON_API_KEY = env('NEON_API_KEY');
    if (!NEON_API_KEY) {
        logger.warn('NEON_API_KEY not set; Neon MCP will not start.');
        return null;
    }
    const child = execa('node', ['dist/index.js', 'start', NEON_API_KEY], {
        stdio: 'inherit',
        cwd: NEON_MCP_PATH,
    });
    logger.info({ NEON_MCP_PATH }, 'Neon MCP starting');
    return child;
}
async function spawnSequentialThinking() {
    const SEQTHINKING_PATH = env('SEQTHINKING_PATH', DEFAULTS.SEQTHINKING_PATH);
    // Needs build to produce dist/index.js
    const child = execa('node', ['dist/index.js'], {
        stdio: 'inherit',
        cwd: SEQTHINKING_PATH,
    });
    logger.info({ SEQTHINKING_PATH }, 'Sequential Thinking MCP starting');
    return child;
}
async function startHttp() {
    const app = Fastify({ logger: true });
    await app.register(cors, { origin: [/^http:\/\/localhost:\d+$/] });
    const basicUser = env('ORCH_HTTP_BASIC_USER');
    const basicPass = env('ORCH_HTTP_BASIC_PASS');
    if (basicUser && basicPass) {
        await app.register(basicAuth, { validate: (u, p, _req, _rep, done) => {
                if (u === basicUser && p === basicPass)
                    done();
                else
                    done(new Error('Unauthorized'));
            }, authenticate: true });
    }
    const bearer = env('ORCH_HTTP_BEARER_TOKEN');
    if (bearer) {
        await app.register(bearerAuth, { keys: new Set([bearer]) });
    }
    app.get('/health', async () => ({ status: 'ok' }));
    const port = Number(env('PORT', '8080'));
    await app.listen({ port, host: '127.0.0.1' });
    logger.info({ port }, 'HTTP server listening');
}
async function run() {
    const cmd = process.argv[2] ?? 'help';
    if (cmd === 'start') {
        await startHttp();
        return;
    }
    if (cmd === 'mcp:start') {
        // Best-effort spawn; missing envs will be warned.
        await Promise.allSettled([
            spawnSerena(),
            spawnPlaywright(),
            spawnNeon(),
            spawnSequentialThinking(),
        ]);
        return;
    }
    if (cmd === 'mcp:connect') {
        // Connect to Serena first; then try Playwright, but do not fail overall on Playwright errors.
        const { SSEMCPClient } = await import('./mcp.js');
        const results = {};
        // Serena
        try {
            const serena = new SSEMCPClient({ baseUrl: process.env.SERENA_SSE_URL ?? 'http://127.0.0.1:9121/sse' });
            await serena.connect();
            const toolsSerena = await serena.listTools();
            results.serena = toolsSerena;
            serena.close();
        }
        catch (e) {
            logger.warn({ err: e }, 'Serena connect/listTools failed');
        }
        // Playwright
        try {
            const playwright = new SSEMCPClient({ baseUrl: process.env.PLAYWRIGHT_SSE_URL ?? 'http://127.0.0.1:8931/mcp' });
            await playwright.connect();
            const toolsPw = await playwright.listTools();
            results.playwright = toolsPw;
            playwright.close();
        }
        catch (e) {
            logger.warn({ err: e }, 'Playwright connect/listTools failed');
        }
        logger.info({ results }, 'MCP tool lists (partial if errors above)');
        return;
    }
    if (cmd === 'mcp:connect:stdio') {
        const { connectSequentialThinkingStdio } = await import('./mcp.js');
        try {
            const client = await connectSequentialThinkingStdio();
            const tools = await client.listTools();
            logger.info({ tools }, 'Sequential Thinking (stdio) tools');
            client.close();
        }
        catch (e) {
            logger.error({ err: e }, 'Sequential Thinking stdio connect/listTools failed');
            process.exitCode = 1;
        }
        return;
    }
    if (cmd === 'mcp:connect:sdk') {
        try {
            const { connectSerenaSSEAndListTools, connectPlaywrightSSEAndListTools } = await import('./mcp-sdk.js');
            const serenaUrl = process.env.SERENA_SSE_URL ?? 'http://127.0.0.1:9121/sse';
            const playwrightUrl = process.env.PLAYWRIGHT_SSE_URL ?? 'http://127.0.0.1:8931/mcp';
            const out = {};
            try {
                const { client, tools } = await connectSerenaSSEAndListTools(serenaUrl);
                out.serena = tools;
                await client.close();
            }
            catch (e) {
                logger.warn({ err: e }, 'SDK Serena listTools failed');
            }
            try {
                const { client, tools } = await connectPlaywrightSSEAndListTools(playwrightUrl);
                out.playwright = tools;
                await client.close();
            }
            catch (e) {
                logger.warn({ err: e }, 'SDK Playwright listTools failed');
            }
            logger.info({ out }, 'SDK MCP tool lists (partial if errors)');
        }
        catch (e) {
            logger.error({ err: e }, 'mcp:connect:sdk failed');
            process.exitCode = 1;
        }
        return;
    }
    if (cmd === 'mcp:connect:stdio:sdk') {
        try {
            const { connectSequentialThinkingStdioAndListTools, connectPlaywrightStdioAndListTools } = await import('./mcp-sdk.js');
            const seqPath = process.env.SEQTHINKING_PATH ?? '/path/to/sequentialthinking';
            const pwPath = process.env.PLAYWRIGHT_PATH ?? '/path/to/playwright-mcp';
            logger.info('Testing stdio connections...');
            // Test Sequential Thinking
            const { client: seqClient, tools: seqTools } = await connectSequentialThinkingStdioAndListTools(seqPath);
            logger.info({ tools: seqTools }, 'SDK Sequential Thinking tools');
            await seqClient.close();
            // Test Playwright
            const { client: pwClient, tools: pwTools } = await connectPlaywrightStdioAndListTools(pwPath);
            logger.info({ tools: pwTools }, 'SDK Playwright tools');
            await pwClient.close();
        }
        catch (e) {
            logger.error({ err: e }, 'SDK stdio connections failed');
            process.exitCode = 1;
        }
        return;
    }
    if (cmd === 'workflow:demo') {
        logger.info('Starting workflow demonstration across MCP servers...');
        try {
            const { connectSerenaSSEAndListTools, connectSequentialThinkingStdioAndListTools } = await import('./mcp-sdk.js');
            // Connect to available MCP servers
            const serenaUrl = process.env.SERENA_SSE_URL ?? 'http://127.0.0.1:9121/sse';
            const seqPath = process.env.SEQTHINKING_PATH ?? '/path/to/sequentialthinking';
            logger.info('Connecting to MCP servers...');
            const { client: serenaClient, tools: serenaTools } = await connectSerenaSSEAndListTools(serenaUrl);
            const { client: seqClient, tools: seqTools } = await connectSequentialThinkingStdioAndListTools(seqPath);
            logger.info({
                serena: serenaTools.tools.length,
                sequential: seqTools.tools.length
            }, 'Connected to MCP servers');
            // Example workflow: Use sequential thinking to plan, then use Serena to analyze code
            logger.info('Running example workflow: Planning a code refactoring task...');
            // Step 1: Use Sequential Thinking to plan an approach
            const seqTool = seqTools.tools.find(t => t.name === 'sequentialthinking');
            if (seqTool) {
                logger.info('Step 1: Planning with Sequential Thinking...');
                const planResult = await seqClient.callTool({
                    name: 'sequentialthinking',
                    arguments: {
                        thought: 'I need to understand how to orchestrate multiple MCP servers for a code analysis task. First, I should identify what each server can do.',
                        nextThoughtNeeded: true,
                        thoughtNumber: 1,
                        totalThoughts: 3
                    }
                });
                logger.info({ step1: planResult.content }, 'Planning initiated');
                // Continue the thinking process
                const plan2 = await seqClient.callTool({
                    name: 'sequentialthinking',
                    arguments: {
                        thought: 'Serena can analyze code structure and search for symbols. Sequential Thinking helps with planning. I can combine them to first plan the analysis approach, then execute it with Serena.',
                        nextThoughtNeeded: true,
                        thoughtNumber: 2,
                        totalThoughts: 3
                    }
                });
                logger.info({ step2: plan2.content }, 'Planning continued');
                const plan3 = await seqClient.callTool({
                    name: 'sequentialthinking',
                    arguments: {
                        thought: 'My workflow will be: 1) Use Sequential Thinking to break down the problem, 2) Use Serena to explore the codebase structure, 3) Use Serena to find specific symbols or patterns based on the plan.',
                        nextThoughtNeeded: false,
                        thoughtNumber: 3,
                        totalThoughts: 3
                    }
                });
                logger.info({ step3: plan3.content }, 'Planning completed');
            }
            // Step 2: First activate the project in Serena
            const activateTool = serenaTools.tools.find(t => t.name === 'activate_project');
            if (activateTool) {
                logger.info('Activating agent-orchestrator project in Serena...');
                try {
                    await serenaClient.callTool({
                        name: 'activate_project',
                        arguments: {
                            project: '/path/to/agent-orchestrator'
                        }
                    });
                    logger.info('Project activated');
                }
                catch (e) {
                    logger.warn({ err: e }, 'Failed to activate project');
                }
            }
            // Step 3: Use Serena to list files in the orchestrator
            const listTool = serenaTools.tools.find(t => t.name === 'list_dir');
            if (listTool) {
                logger.info('Step 3: Analyzing code structure with Serena...');
                try {
                    const listResult = await serenaClient.callTool({
                        name: 'list_dir',
                        arguments: {
                            relative_path: '.',
                            recursive: false
                        }
                    });
                    // Type-safe access to content
                    const content = listResult.content;
                    if (content && Array.isArray(content) && content[0]?.text) {
                        try {
                            const parsed = JSON.parse(content[0].text);
                            logger.info({ directories: parsed.directories?.length, files: parsed.files?.length }, 'Project structure analyzed');
                        }
                        catch (parseErr) {
                            // If JSON parsing fails, just log the raw content
                            logger.info({ rawContent: content[0].text }, 'List result (raw)');
                        }
                    }
                }
                catch (e) {
                    logger.warn({ err: e }, 'Failed to list directory');
                }
            }
            // Step 4: Use Serena to search for specific patterns
            const searchTool = serenaTools.tools.find(t => t.name === 'search_for_pattern');
            if (searchTool) {
                logger.info('Step 4: Searching for MCP-related code patterns...');
                try {
                    const searchResult = await serenaClient.callTool({
                        name: 'search_for_pattern',
                        arguments: {
                            substring_pattern: 'MCP|mcp',
                            context_lines_before: 1,
                            context_lines_after: 1,
                            paths_include_glob: '*.ts',
                            restrict_search_to_code_files: true
                        }
                    });
                    // Type-safe access to content
                    const content = searchResult.content;
                    if (content && Array.isArray(content) && content[0]?.text) {
                        try {
                            const matches = JSON.parse(content[0].text);
                            const fileCount = Object.keys(matches).length;
                            logger.info({ filesWithMatches: fileCount }, 'Pattern search completed');
                        }
                        catch (parseErr) {
                            logger.info({ rawContent: content[0].text }, 'Search result (raw)');
                        }
                    }
                }
                catch (e) {
                    logger.warn({ err: e }, 'Failed to search patterns');
                }
            }
            logger.info('Workflow demonstration complete! Successfully orchestrated Sequential Thinking and Serena.');
            // Clean up
            await serenaClient.close();
            await seqClient.close();
        }
        catch (e) {
            logger.error({ err: e }, 'Workflow demonstration failed');
            process.exitCode = 1;
        }
        return;
    }
    // Help
    console.log(`Usage:
  orchestrator start        # start HTTP API (auth via env)
  orchestrator mcp:start    # start local MCP servers (Serena, Playwright, Neon, SequentialThinking)
`);
}
run().catch((err) => {
    logger.error({ err }, 'Fatal error');
    process.exit(1);
});
//# sourceMappingURL=index.js.map