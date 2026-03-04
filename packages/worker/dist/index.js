import pino from 'pino';
const logger = pino({ name: '@agent/worker' });
async function main() {
    logger.info('Worker started (placeholder).');
}
main().catch((err) => {
    logger.error({ err }, 'Worker fatal error');
    process.exit(1);
});
//# sourceMappingURL=index.js.map