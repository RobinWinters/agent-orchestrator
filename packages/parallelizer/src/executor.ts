import { EventEmitter } from 'events';
import pLimit from 'p-limit';
import pRetry from 'p-retry';
import { evaluate } from './expression-evaluator.js';
import type {
  WorkflowDefinition,
  WorkflowExecution,
  WorkflowContext,
  Step,
  StepExecution,
  WorkflowError,
  RetryPolicy,
} from './types.js';
import { MCPClientPool } from './mcp-client-pool.js';
import { logger } from './logger.js';

export class WorkflowExecutor extends EventEmitter {
  private mcpPool: MCPClientPool;
  private executions: Map<string, WorkflowExecution> = new Map();
  
  constructor(mcpPool: MCPClientPool) {
    super();
    this.mcpPool = mcpPool;
  }

  async execute(
    workflow: WorkflowDefinition,
    inputs: Record<string, any> = {}
  ): Promise<WorkflowExecution> {
    const executionId = this.generateExecutionId();
    const execution: WorkflowExecution = {
      id: executionId,
      workflow_id: workflow.id,
      workflow_version: workflow.version,
      status: 'running',
      inputs,
      started_at: new Date(),
      steps: [],
    };

    this.executions.set(executionId, execution);
    this.emit('workflow:started', execution);

    const context: WorkflowContext = {
      execution_id: executionId,
      workflow,
      inputs,
      steps: new Map(),
      variables: new Map(),
      errors: [],
    };

    try {
      // Validate inputs
      this.validateInputs(workflow, inputs);

      // Execute workflow with timeout
      const timeoutMs = workflow.timeout || 300000; // 5 min default
      const result = await this.executeWithTimeout(
        this.executeSteps(workflow.steps, context, workflow.max_parallel || 10),
        timeoutMs
      );

      // Collect outputs
      if (workflow.outputs) {
        execution.outputs = await this.collectOutputs(workflow, context);
      }

      execution.status = 'completed';
      execution.completed_at = new Date();
      this.emit('workflow:completed', execution);
    } catch (error) {
      execution.status = 'failed';
      execution.completed_at = new Date();
      execution.error = this.wrapError(error);
      this.emit('workflow:failed', execution);
      
      // Handle error according to policy
      if (workflow.error_handling) {
        await this.handleWorkflowError(workflow, context, error);
      }
      
      throw error;
    } finally {
      // Update execution with final step states
      execution.steps = Array.from(context.steps.values());
    }

    return execution;
  }

  private async executeSteps(
    steps: Step[],
    context: WorkflowContext,
    maxParallel: number
  ): Promise<void> {
    // Build dependency graph
    const graph = this.buildDependencyGraph(steps);
    const completed = new Set<string>();
    const running = new Set<string>();
    const limit = pLimit(maxParallel);

    // Execute steps respecting dependencies
    const executeStep = async (step: Step): Promise<void> => {
      // Wait for dependencies
      if (step.depends_on) {
        await Promise.all(
          step.depends_on.map(async (depId) => {
            while (!completed.has(depId)) {
              await new Promise(resolve => setTimeout(resolve, 100));
            }
          })
        );
      }

      // Check if step should be skipped (e.g., condition not met)
      if (step.condition) {
        const shouldRun = await evaluate(step.condition, this.getExpressionContext(context));
        if (!shouldRun) {
          this.recordStepExecution(context, step, 'skipped');
          completed.add(step.id);
          return;
        }
      }

      running.add(step.id);
      const stepExec = this.recordStepExecution(context, step, 'running');

      try {
        await this.executeStep(step, context);
        stepExec.status = 'completed';
        stepExec.completed_at = new Date();
        stepExec.duration_ms = stepExec.completed_at.getTime() - stepExec.started_at!.getTime();
      } catch (error) {
        stepExec.status = 'failed';
        stepExec.error = this.wrapError(error);
        stepExec.completed_at = new Date();
        stepExec.duration_ms = stepExec.completed_at.getTime() - stepExec.started_at!.getTime();
        
        // Handle step error
        if (step.on_error === 'fail') {
          throw error;
        } else if (step.on_error === 'fallback' && step.fallback) {
          await this.executeStep(step.fallback, context);
        }
        // 'continue' - just log and move on
      } finally {
        running.delete(step.id);
        completed.add(step.id);
      }
    };

    // Execute all steps with proper parallelization
    const executions = steps.map(step => limit(() => executeStep(step)));
    await Promise.all(executions);
  }

  private async executeStep(step: Step, context: WorkflowContext): Promise<any> {
    this.emit('step:started', { execution_id: context.execution_id, step });

    try {
      switch (step.type) {
        case 'mcp_tool':
          return await this.executeMCPTool(step, context);
        
        case 'parallel':
          if (!step.steps) throw new Error(`Parallel step ${step.id} has no steps`);
          return await this.executeSteps(step.steps, context, 100); // High parallelism
        
        case 'sequential':
          if (!step.steps) throw new Error(`Sequential step ${step.id} has no steps`);
          return await this.executeSteps(step.steps, context, 1); // No parallelism
        
        case 'loop':
          return await this.executeLoop(step, context);
        
        case 'conditional':
          return await this.executeConditional(step, context);
        
        case 'subworkflow':
          return await this.executeSubworkflow(step, context);
        
        default:
          throw new Error(`Unknown step type: ${step.type}`);
      }
    } finally {
      this.emit('step:completed', { execution_id: context.execution_id, step });
    }
  }

  private async executeMCPTool(step: Step, context: WorkflowContext): Promise<any> {
    if (!step.server || !step.tool) {
      throw new Error(`MCP tool step ${step.id} missing server or tool`);
    }

    const client = await this.mcpPool.getClient(step.server);
    
    // Resolve arguments (may contain expressions)
    const args = typeof step.arguments === 'string'
      ? await evaluate(step.arguments, this.getExpressionContext(context))
      : step.arguments;

    // Execute with retry if configured
    const execute = async () => {
      const result = await client.callTool({
        name: step.tool!,
        arguments: args || {},
      });
      
      // Store result for other steps to reference
      context.variables.set(step.id, result);
      return result;
    };

    if (step.retry) {
      return await this.executeWithRetry(execute, step.retry);
    } else {
      return await execute();
    }
  }

  private async executeLoop(step: Step, context: WorkflowContext): Promise<any> {
    if (!step.loop_over || !step.steps) {
      throw new Error(`Loop step ${step.id} missing loop_over or steps`);
    }

    const items = await evaluate(step.loop_over, this.getExpressionContext(context));
    if (!Array.isArray(items)) {
      throw new Error(`Loop expression did not return an array`);
    }

    const results = [];
    for (let i = 0; i < items.length; i++) {
      // Add loop variables to context
      context.variables.set('_loop_index', i);
      context.variables.set('_loop_item', items[i]);
      
      await this.executeSteps(step.steps, context, 1); // Sequential by default
      results.push(context.variables.get('_loop_item'));
    }

    // Clean up loop variables
    context.variables.delete('_loop_index');
    context.variables.delete('_loop_item');
    
    return results;
  }

  private async executeConditional(step: Step, context: WorkflowContext): Promise<any> {
    if (!step.condition || !step.steps) {
      throw new Error(`Conditional step ${step.id} missing condition or steps`);
    }

    const shouldExecute = await evaluate(step.condition, this.getExpressionContext(context));
    
    if (shouldExecute) {
      return await this.executeSteps(step.steps, context, 10);
    }
    
    return null;
  }

  private async executeSubworkflow(step: Step, context: WorkflowContext): Promise<any> {
    if (!step.workflow_id) {
      throw new Error(`Subworkflow step ${step.id} missing workflow_id`);
    }

    // This would load the workflow definition from storage
    // For now, we'll throw an error
    throw new Error('Subworkflow execution not yet implemented');
  }

  private async executeWithRetry(
    fn: () => Promise<any>,
    policy: RetryPolicy
  ): Promise<any> {
    return pRetry(fn, {
      retries: policy.max_attempts - 1,
      minTimeout: policy.initial_delay,
      maxTimeout: policy.max_delay,
      factor: policy.multiplier,
      randomize: policy.jitter || false,
      onFailedAttempt: (error) => {
        logger.warn({ error, attempt: error.attemptNumber }, 'Retry attempt failed');
      },
    });
  }

  private async executeWithTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number
  ): Promise<T> {
    const timeout = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Workflow execution timeout')), timeoutMs);
    });
    
    return Promise.race([promise, timeout]);
  }

  private buildDependencyGraph(steps: Step[]): Map<string, Set<string>> {
    const graph = new Map<string, Set<string>>();
    
    for (const step of steps) {
      if (!graph.has(step.id)) {
        graph.set(step.id, new Set());
      }
      
      if (step.depends_on) {
        for (const dep of step.depends_on) {
          if (!graph.has(dep)) {
            graph.set(dep, new Set());
          }
          graph.get(dep)!.add(step.id);
        }
      }
    }
    
    return graph;
  }

  private recordStepExecution(
    context: WorkflowContext,
    step: Step,
    status: StepExecution['status']
  ): StepExecution {
    const execution: StepExecution = {
      id: this.generateExecutionId(),
      step_id: step.id,
      status,
      started_at: status === 'running' ? new Date() : undefined,
    };
    
    context.steps.set(step.id, execution);
    return execution;
  }

  private getExpressionContext(context: WorkflowContext) {
    const stepResults: Record<string, any> = {};
    for (const [stepId, stepExec] of context.steps) {
      if (stepExec.result !== undefined) {
        stepResults[stepId] = stepExec.result;
      }
    }

    return {
      inputs: context.inputs,
      steps: stepResults,
      env: process.env as Record<string, string>,
      utils: {
        // Add utility functions available in expressions
        json_parse: JSON.parse,
        json_stringify: JSON.stringify,
        date_now: Date.now,
        math_random: Math.random,
      },
    };
  }

  private validateInputs(workflow: WorkflowDefinition, inputs: Record<string, any>): void {
    if (!workflow.inputs) return;

    for (const [key, def] of Object.entries(workflow.inputs)) {
      if (def.required && !(key in inputs)) {
        throw new Error(`Required input '${key}' not provided`);
      }
      
      // Add type validation here if needed
    }
  }

  private async collectOutputs(
    workflow: WorkflowDefinition,
    context: WorkflowContext
  ): Promise<Record<string, any>> {
    const outputs: Record<string, any> = {};
    
    if (!workflow.outputs) return outputs;

    for (const [key, def] of Object.entries(workflow.outputs)) {
      outputs[key] = await evaluate(def.source, this.getExpressionContext(context));
    }
    
    return outputs;
  }

  private async handleWorkflowError(
    workflow: WorkflowDefinition,
    context: WorkflowContext,
    error: any
  ): Promise<void> {
    const errorHandling = workflow.error_handling;
    if (!errorHandling) return;

    // Execute compensation steps if configured
    if (errorHandling.on_failure === 'compensate' && errorHandling.compensation_steps) {
      try {
        await this.executeSteps(errorHandling.compensation_steps, context, 10);
      } catch (compError) {
        logger.error({ error: compError }, 'Compensation steps failed');
      }
    }

    // Send notifications if configured
    if (errorHandling.notification) {
      // Implementation would send actual notifications
      logger.info({ notification: errorHandling.notification }, 'Would send error notification');
    }
  }

  private wrapError(error: any): WorkflowError {
    return {
      code: error.code || 'UNKNOWN_ERROR',
      message: error.message || String(error),
      details: error.details,
      stack: error.stack,
      timestamp: new Date(),
    };
  }

  private generateExecutionId(): string {
    return `exec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
