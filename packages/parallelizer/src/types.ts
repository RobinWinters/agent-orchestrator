/**
 * Workflow definition types for the parallelization engine
 */

export interface WorkflowDefinition {
  id: string;
  name: string;
  version: string;
  description?: string;
  inputs?: Record<string, InputDefinition>;
  outputs?: Record<string, OutputDefinition>;
  steps: Step[];
  error_handling?: ErrorHandling;
  timeout?: number; // milliseconds
  max_parallel?: number;
  retry_policy?: RetryPolicy;
}

export interface InputDefinition {
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  required?: boolean;
  default?: any;
  description?: string;
}

export interface OutputDefinition {
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  source: string; // Step ID or expression
  description?: string;
}

export interface Step {
  id: string;
  name: string;
  type: 'mcp_tool' | 'parallel' | 'sequential' | 'conditional' | 'loop' | 'subworkflow';
  depends_on?: string[]; // Step IDs this step depends on
  server?: string; // MCP server name for mcp_tool steps
  tool?: string; // Tool name for mcp_tool steps
  arguments?: Record<string, any> | string; // Can be static or expression
  condition?: string; // Expression for conditional steps
  steps?: Step[]; // For parallel/sequential/loop containers
  loop_over?: string; // Expression returning array for loop steps
  workflow_id?: string; // For subworkflow steps
  timeout?: number;
  retry?: RetryPolicy;
  on_error?: 'fail' | 'continue' | 'retry' | 'fallback';
  fallback?: Step;
}

export interface RetryPolicy {
  max_attempts: number;
  initial_delay: number; // milliseconds
  max_delay: number;
  multiplier: number;
  jitter?: boolean;
  retry_on?: string[]; // Error types/codes to retry on
}

export interface ErrorHandling {
  on_failure?: 'fail' | 'continue' | 'compensate';
  compensation_steps?: Step[];
  notification?: NotificationConfig;
}

export interface NotificationConfig {
  channels: ('email' | 'slack' | 'webhook')[];
  recipients?: string[];
  webhook_url?: string;
  template?: string;
}

export interface WorkflowExecution {
  id: string;
  workflow_id: string;
  workflow_version: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled' | 'paused';
  inputs: Record<string, any>;
  outputs?: Record<string, any>;
  started_at: Date;
  completed_at?: Date;
  error?: WorkflowError;
  steps: StepExecution[];
  metadata?: Record<string, any>;
}

export interface StepExecution {
  id: string;
  step_id: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  started_at?: Date;
  completed_at?: Date;
  result?: any;
  error?: WorkflowError;
  retry_count?: number;
  duration_ms?: number;
}

export interface WorkflowError {
  code: string;
  message: string;
  details?: any;
  stack?: string;
  step_id?: string;
  timestamp: Date;
}

export interface WorkflowContext {
  execution_id: string;
  workflow: WorkflowDefinition;
  inputs: Record<string, any>;
  steps: Map<string, StepExecution>;
  variables: Map<string, any>;
  errors: WorkflowError[];
}

// Expression evaluation context
export interface ExpressionContext {
  inputs: Record<string, any>;
  steps: Record<string, any>; // Results from completed steps
  env: Record<string, string>;
  utils: Record<string, Function>; // Utility functions available in expressions
}
