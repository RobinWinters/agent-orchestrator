import { z } from 'zod';
export declare const ContextAttachInput: z.ZodObject<{
    agentId: z.ZodString;
    prompt: z.ZodString;
    budgetTokens: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    agentId: string;
    prompt: string;
    budgetTokens?: number | undefined;
}, {
    agentId: string;
    prompt: string;
    budgetTokens?: number | undefined;
}>;
export type ContextAttachInput = z.infer<typeof ContextAttachInput>;
export interface ContextManager {
    attachContext(input: ContextAttachInput): Promise<{
        content: string[];
    }>;
}
export declare function createContextManager(): ContextManager;
