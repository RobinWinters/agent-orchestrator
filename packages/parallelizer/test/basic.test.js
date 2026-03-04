import { describe, it, expect } from 'vitest';
import { createParallelizer } from '../src/index';
describe('parallelizer', () => {
    it('runs a simple task', async () => {
        const p = createParallelizer();
        const out = await p.runTask({ id: 't1', provider: 'custom', run: async () => 42 });
        expect(out).toBe(42);
    });
});
//# sourceMappingURL=basic.test.js.map