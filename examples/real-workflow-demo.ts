#!/usr/bin/env node
/**
 * Real Workflow Demo - Shows what the orchestrator can ACTUALLY do
 * 
 * This demonstrates practical workflows you can build and run:
 * 1. Code Analysis - Analyze this very repository
 * 2. Documentation Generation - Auto-generate docs from code
 * 3. Bug Finding - Search for potential issues in code
 * 4. Refactoring Assistant - Plan and execute code improvements
 */

import { MCPClientPool } from '../packages/parallelizer/src/mcp-client-pool.js';
import { WorkflowExecutor } from '../packages/parallelizer/src/executor.js';
import { WorkflowDefinition } from '../packages/parallelizer/src/types.js';

// Configure MCP servers that are actually running
const mcpPool = new MCPClientPool([
  {
    name: 'serena',
    type: 'sse',
    url: 'http://localhost:9121/sse',
    maxConnections: 5,
  },
  {
    name: 'sequential_thinking',
    type: 'stdio',
    command: 'node',
    args: ['/path/to/sequentialthinking/build/index.js'],
    maxConnections: 2,
  }
]);

// WORKFLOW 1: Analyze the Agent Orchestrator Codebase
const codeAnalysisWorkflow: WorkflowDefinition = {
  id: 'analyze-orchestrator',
  name: 'Analyze Agent Orchestrator Code',
  version: '1.0.0',
  description: 'Analyzes the orchestrator codebase to understand its structure and find improvements',
  
  inputs: {
    project_path: {
      type: 'string',
      default: '/path/to/agent-orchestrator',
      description: 'Path to analyze'
    }
  },
  
  outputs: {
    analysis_report: {
      type: 'object',
      source: 'summarize',
      description: 'Complete analysis report'
    }
  },
  
  steps: [
    {
      id: 'activate_project',
      name: 'Activate Project in Serena',
      type: 'mcp_tool',
      server: 'serena',
      tool: 'activate_project',
      arguments: {
        project: '{{ inputs.project_path }}'
      }
    },
    {
      id: 'plan_analysis',
      name: 'Plan Analysis Strategy',
      type: 'mcp_tool',
      server: 'sequential_thinking',
      tool: 'sequentialthinking',
      arguments: {
        thought: 'I need to analyze the agent-orchestrator codebase. I should: 1) List the directory structure, 2) Find key TypeScript files, 3) Look for patterns and potential issues',
        nextThoughtNeeded: true,
        thoughtNumber: 1,
        totalThoughts: 3
      }
    },
    {
      id: 'analyze_structure',
      name: 'Analyze Project Structure',
      type: 'parallel',
      depends_on: ['activate_project', 'plan_analysis'],
      steps: [
        {
          id: 'list_files',
          name: 'List All Files',
          type: 'mcp_tool',
          server: 'serena',
          tool: 'list_dir',
          arguments: {
            relative_path: '.',
            recursive: true
          }
        },
        {
          id: 'find_typescript',
          name: 'Find TypeScript Files',
          type: 'mcp_tool',
          server: 'serena',
          tool: 'find_file',
          arguments: {
            file_mask: '*.ts',
            relative_path: 'packages'
          }
        },
        {
          id: 'find_configs',
          name: 'Find Config Files',
          type: 'mcp_tool',
          server: 'serena',
          tool: 'find_file',
          arguments: {
            file_mask: '*.json',
            relative_path: '.'
          }
        }
      ]
    },
    {
      id: 'search_patterns',
      name: 'Search for Code Patterns',
      type: 'parallel',
      depends_on: ['analyze_structure'],
      steps: [
        {
          id: 'find_todos',
          name: 'Find TODOs and FIXMEs',
          type: 'mcp_tool',
          server: 'serena',
          tool: 'search_for_pattern',
          arguments: {
            substring_pattern: 'TODO|FIXME|HACK|XXX',
            context_lines_before: 2,
            context_lines_after: 2,
            paths_include_glob: '*.ts',
            restrict_search_to_code_files: true
          }
        },
        {
          id: 'find_errors',
          name: 'Find Error Handling',
          type: 'mcp_tool',
          server: 'serena',
          tool: 'search_for_pattern',
          arguments: {
            substring_pattern: 'throw|catch|error|Error',
            context_lines_before: 1,
            context_lines_after: 1,
            paths_include_glob: '*.ts',
            restrict_search_to_code_files: true
          }
        },
        {
          id: 'find_mcp_usage',
          name: 'Find MCP Integration Points',
          type: 'mcp_tool',
          server: 'serena',
          tool: 'search_for_pattern',
          arguments: {
            substring_pattern: 'MCPClient|callTool|listTools',
            context_lines_before: 2,
            context_lines_after: 2,
            paths_include_glob: '*.ts',
            restrict_search_to_code_files: true
          }
        }
      ]
    },
    {
      id: 'analyze_key_files',
      name: 'Analyze Key Files',
      type: 'parallel',
      depends_on: ['analyze_structure'],
      steps: [
        {
          id: 'read_executor',
          name: 'Read Workflow Executor',
          type: 'mcp_tool',
          server: 'serena',
          tool: 'read_file',
          arguments: {
            relative_path: 'packages/parallelizer/src/executor.ts',
            start_line: 0,
            end_line: 100
          }
        },
        {
          id: 'read_types',
          name: 'Read Type Definitions',
          type: 'mcp_tool',
          server: 'serena',
          tool: 'read_file',
          arguments: {
            relative_path: 'packages/parallelizer/src/types.ts',
            start_line: 0,
            end_line: 50
          }
        }
      ]
    },
    {
      id: 'summarize',
      name: 'Generate Analysis Summary',
      type: 'mcp_tool',
      server: 'sequential_thinking',
      tool: 'sequentialthinking',
      depends_on: ['search_patterns', 'analyze_key_files'],
      arguments: {
        thought: 'Based on the code analysis, I need to summarize: 1) Project structure, 2) Key findings from pattern search, 3) Potential improvements',
        nextThoughtNeeded: false,
        thoughtNumber: 1,
        totalThoughts: 1
      }
    }
  ]
};

// WORKFLOW 2: Generate Documentation
const docGenerationWorkflow: WorkflowDefinition = {
  id: 'generate-docs',
  name: 'Auto-Generate Documentation',
  version: '1.0.0',
  description: 'Automatically generates documentation from code',
  
  steps: [
    {
      id: 'find_undocumented',
      name: 'Find Undocumented Functions',
      type: 'mcp_tool',
      server: 'serena',
      tool: 'search_for_pattern',
      arguments: {
        substring_pattern: '^export (async )?function|^export const.*=.*=>',
        context_lines_before: 5,
        context_lines_after: 2,
        paths_include_glob: '*.ts',
        restrict_search_to_code_files: true
      }
    },
    {
      id: 'generate_docs',
      name: 'Generate Documentation',
      type: 'mcp_tool',
      server: 'sequential_thinking',
      tool: 'sequentialthinking',
      depends_on: ['find_undocumented'],
      arguments: {
        thought: 'I need to generate JSDoc comments for the functions found. Each should have a description, parameters, and return type',
        nextThoughtNeeded: true,
        thoughtNumber: 1,
        totalThoughts: 2
      }
    }
  ]
};

// WORKFLOW 3: Find and Fix Issues
const bugFinderWorkflow: WorkflowDefinition = {
  id: 'bug-finder',
  name: 'Find Potential Bugs',
  version: '1.0.0',
  description: 'Searches for potential bugs and issues in the code',
  
  steps: [
    {
      id: 'find_issues',
      name: 'Search for Common Issues',
      type: 'parallel',
      steps: [
        {
          id: 'find_any_types',
          name: 'Find Unsafe Any Types',
          type: 'mcp_tool',
          server: 'serena',
          tool: 'search_for_pattern',
          arguments: {
            substring_pattern: ': any|as any',
            context_lines_before: 2,
            context_lines_after: 2,
            paths_include_glob: '*.ts'
          }
        },
        {
          id: 'find_console_logs',
          name: 'Find Debug Console Logs',
          type: 'mcp_tool',
          server: 'serena',
          tool: 'search_for_pattern',
          arguments: {
            substring_pattern: 'console\\.log|console\\.error',
            context_lines_before: 1,
            context_lines_after: 1,
            paths_include_glob: '*.ts'
          }
        },
        {
          id: 'find_missing_awaits',
          name: 'Find Potential Missing Awaits',
          type: 'mcp_tool',
          server: 'serena',
          tool: 'search_for_pattern',
          arguments: {
            substring_pattern: '\\.then\\(|\\.catch\\(',
            context_lines_before: 2,
            context_lines_after: 2,
            paths_include_glob: '*.ts'
          }
        }
      ]
    }
  ]
};

// Execute a workflow
async function runWorkflow(workflow: WorkflowDefinition) {
  console.log(`\n🚀 Executing Workflow: ${workflow.name}\n`);
  console.log(`📝 ${workflow.description}\n`);
  
  const executor = new WorkflowExecutor(mcpPool);
  
  // Listen to events for real-time feedback
  executor.on('workflow:started', (execution) => {
    console.log('▶️  Workflow started:', execution.id);
  });
  
  executor.on('step:started', ({ step }) => {
    console.log(`  ⚙️  Running: ${step.name}`);
  });
  
  executor.on('step:completed', ({ step }) => {
    console.log(`  ✅ Completed: ${step.name}`);
  });
  
  executor.on('workflow:completed', (execution) => {
    console.log('\n✨ Workflow completed successfully!');
    console.log('📊 Results:', JSON.stringify(execution.outputs, null, 2));
  });
  
  executor.on('workflow:failed', (execution) => {
    console.error('\n❌ Workflow failed:', execution.error);
  });
  
  try {
    const result = await executor.execute(workflow, {
      project_path: '/path/to/agent-orchestrator'
    });
    
    return result;
  } catch (error) {
    console.error('Error executing workflow:', error);
  }
}

// Main function to demonstrate capabilities
async function main() {
  console.log('=' .repeat(80));
  console.log('🎯 AGENT ORCHESTRATOR - REAL CAPABILITIES DEMO');
  console.log('=' .repeat(80));
  console.log('\nThis demonstrates what you can ACTUALLY DO with the orchestrator:\n');
  
  console.log('📋 Available Workflows:');
  console.log('1. Code Analysis - Analyze this repository\'s structure and patterns');
  console.log('2. Documentation Generation - Auto-generate docs from code');
  console.log('3. Bug Finder - Search for potential issues and code smells');
  console.log('4. Custom Workflow - Build your own in the GUI!\n');
  
  // Get user choice
  const args = process.argv.slice(2);
  const choice = args[0] || '1';
  
  switch(choice) {
    case '1':
      await runWorkflow(codeAnalysisWorkflow);
      break;
    case '2':
      await runWorkflow(docGenerationWorkflow);
      break;
    case '3':
      await runWorkflow(bugFinderWorkflow);
      break;
    default:
      console.log('Please specify 1, 2, or 3');
  }
  
  // Show what else is possible
  console.log('\n' + '=' .repeat(80));
  console.log('🚀 OTHER THINGS YOU CAN DO:');
  console.log('=' .repeat(80));
  console.log(`
With the MCP servers and orchestrator, you can:

1. 📁 FILE OPERATIONS
   - List and navigate any directory
   - Read files with line-specific ranges
   - Create and modify files
   - Search across entire codebases

2. 🔍 CODE ANALYSIS
   - Find symbols (functions, classes, variables)
   - Trace references and dependencies
   - Search for patterns and anti-patterns
   - Analyze code structure and complexity

3. 🤖 AI-POWERED PLANNING
   - Break down complex problems into steps
   - Generate implementation strategies
   - Review and improve existing code
   - Create test cases and documentation

4. 🔄 WORKFLOW AUTOMATION
   - Chain multiple operations together
   - Run tasks in parallel for speed
   - Add conditions and loops
   - Handle errors gracefully

5. 🌐 WHEN PLAYWRIGHT IS RUNNING:
   - Automate web browsers
   - Scrape websites for data
   - Test web applications
   - Take screenshots and videos

6. 🗄️ WHEN NEON IS CONFIGURED:
   - Query PostgreSQL databases
   - Run migrations
   - Analyze database schemas
   - Generate SQL from natural language

PRACTICAL EXAMPLES:
- 🐛 Automated bug detection and fixing
- 📚 Documentation generation from code
- 🔄 Code refactoring assistance
- 🧪 Test case generation
- 📊 Codebase metrics and reporting
- 🔍 Security vulnerability scanning
- 📦 Dependency analysis
- 🎨 Code style enforcement
`);
  
  await mcpPool.closeAll();
}

// Run if executed directly
if (require.main === module) {
  main().catch(console.error);
}

export { codeAnalysisWorkflow, docGenerationWorkflow, bugFinderWorkflow };
