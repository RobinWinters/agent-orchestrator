import pino from 'pino';
import { readFile, writeFile } from 'fs/promises';
import { existsSync } from 'fs';
import { resolve } from 'path';
const logger = pino({ name: '@agent/self-updater' });
async function updateSystemDoc() {
    const root = resolve(__dirname, '../../..');
    const systemPath = resolve(root, 'docs', 'SYSTEM.md');
    if (!existsSync(systemPath)) {
        logger.warn({ systemPath }, 'SYSTEM.md not found');
        return;
    }
    const now = new Date().toISOString();
    let content = await readFile(systemPath, 'utf8');
    content = content.replace(/- Last update: .*/i, `- Last update: ${now}`);
    await writeFile(systemPath, content, 'utf8');
    logger.info({ systemPath }, 'SYSTEM.md updated (last update timestamp)');
}
updateSystemDoc().catch((err) => {
    logger.error({ err }, 'Self-updater failed');
    process.exit(1);
});
//# sourceMappingURL=index.js.map