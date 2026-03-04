import pino from 'pino';
import { z } from 'zod';

export const ContextAttachInput = z.object({
  agentId: z.string(),
  prompt: z.string(),
  budgetTokens: z.number().int().positive().optional(),
});

export type ContextAttachInput = z.infer<typeof ContextAttachInput>;

export interface ContextManager {
  attachContext(input: ContextAttachInput): Promise<{ content: string[] }>;
}

export function createContextManager(): ContextManager {
  const logger = pino({ name: '@agent/context-playbook' });

  return {
    async attachContext(input) {
      const parsed = ContextAttachInput.parse(input);
      logger.info({ agentId: parsed.agentId, budgetTokens: parsed.budgetTokens }, 'attachContext');
      // Placeholder: returns prompt only for now
      return { content: [parsed.prompt] };
    },
  };
}

