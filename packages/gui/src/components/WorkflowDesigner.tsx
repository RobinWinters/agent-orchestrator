import React, { useState, useCallback, useRef, useMemo } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Controls,
  Background,
  BackgroundVariant,
  MiniMap,
  ReactFlowProvider,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  MarkerType,
  Panel,
  NodeTypes,
  EdgeTypes,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Sidebar } from './Sidebar';
import { CustomNode } from './nodes/CustomNode';
import { CustomEdge } from './edges/CustomEdge';
import { NodeConfigPanel } from './NodeConfigPanel';
import { WorkflowToolbar } from './WorkflowToolbar';
import { ExecutionOverlay } from './ExecutionOverlay';
import { toast } from 'sonner';

const nodeTypes: NodeTypes = {
  mcpTool: CustomNode,
  parallel: CustomNode,
  sequential: CustomNode,
  conditional: CustomNode,
  loop: CustomNode,
  start: CustomNode,
  end: CustomNode,
};

const edgeTypes: EdgeTypes = {
  custom: CustomEdge,
};

const initialNodes: Node[] = [
  {
    id: 'start',
    type: 'start',
    position: { x: 250, y: 50 },
    data: { 
      label: 'Start',
      icon: '🚀',
      description: 'Workflow entry point',
      status: 'idle'
    },
  },
  {
    id: 'end',
    type: 'end',
    position: { x: 250, y: 500 },
    data: { 
      label: 'End',
      icon: '🎯',
      description: 'Workflow completion',
      status: 'idle'
    },
  },
];

interface WorkflowDesignerProps {
  onSave?: (workflow: any) => void;
  onExecute?: (workflow: any) => void;
  initialWorkflow?: any;
}

export const WorkflowDesigner: React.FC<WorkflowDesignerProps> = ({
  onSave,
  onExecute,
  initialWorkflow,
}) => {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState(initialWorkflow?.nodes || initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialWorkflow?.edges || []);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionStatus, setExecutionStatus] = useState<Record<string, any>>({});
  const [showLibrary, setShowLibrary] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  // Handle node selection
  const onNodeClick = useCallback((event: React.MouseEvent, node: Node) => {
    setSelectedNode(node);
  }, []);

  // Handle edge connection
  const onConnect = useCallback(
    (params: Connection) => {
      const newEdge = {
        ...params,
        type: 'custom',
        animated: true,
        style: { strokeWidth: 2 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 20,
          height: 20,
        },
      };
      setEdges((eds) => addEdge(newEdge, eds));
      toast.success('Nodes connected successfully');
    },
    [setEdges]
  );

  // Handle drag over for drop events
  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  // Handle drop to add new nodes
  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const reactFlowBounds = reactFlowWrapper.current?.getBoundingClientRect();
      const type = event.dataTransfer.getData('application/reactflow');
      const nodeData = JSON.parse(event.dataTransfer.getData('nodeData') || '{}');

      if (!type || !reactFlowBounds) {
        return;
      }

      const position = {
        x: event.clientX - reactFlowBounds.left,
        y: event.clientY - reactFlowBounds.top,
      };

      const newNode: Node = {
        id: `${type}_${Date.now()}`,
        type,
        position,
        data: {
          ...nodeData,
          status: 'idle',
        },
      };

      setNodes((nds) => nds.concat(newNode));
      toast.success(`Added ${nodeData.label} node`);
    },
    [setNodes]
  );

  // Update node configuration
  const onNodeUpdate = useCallback(
    (nodeId: string, data: any) => {
      setNodes((nds) =>
        nds.map((node) =>
          node.id === nodeId
            ? { ...node, data: { ...node.data, ...data } }
            : node
        )
      );
      toast.success('Node configuration updated');
    },
    [setNodes]
  );

  // Delete selected node
  const onNodeDelete = useCallback(
    (nodeId: string) => {
      setNodes((nds) => nds.filter((node) => node.id !== nodeId));
      setEdges((eds) => eds.filter((edge) => 
        edge.source !== nodeId && edge.target !== nodeId
      ));
      setSelectedNode(null);
      toast.info('Node deleted');
    },
    [setNodes, setEdges]
  );

  // Convert flow to workflow definition
  const convertToWorkflow = useCallback(() => {
    const workflow = {
      id: `workflow_${Date.now()}`,
      name: 'Visual Workflow',
      version: '1.0.0',
      nodes: nodes.map(node => ({
        ...node,
        config: node.data,
      })),
      edges: edges.map(edge => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
      })),
      steps: nodes
        .filter(n => n.type !== 'start' && n.type !== 'end')
        .map(node => {
          const dependencies = edges
            .filter(e => e.target === node.id)
            .map(e => e.source)
            .filter(s => s !== 'start');

          return {
            id: node.id,
            type: node.type === 'mcpTool' ? 'mcp_tool' : node.type,
            name: node.data.label,
            server: node.data.server,
            tool: node.data.tool,
            arguments: node.data.arguments || {},
            depends_on: dependencies.length > 0 ? dependencies : undefined,
          };
        }),
    };
    return workflow;
  }, [nodes, edges]);

  // Save workflow
  const handleSave = useCallback(() => {
    const workflow = convertToWorkflow();
    onSave?.(workflow);
    toast.success('Workflow saved successfully');
  }, [convertToWorkflow, onSave]);

  // Execute workflow
  const handleExecute = useCallback(async () => {
    const workflow = convertToWorkflow();
    setIsExecuting(true);
    
    try {
      // Simulate execution with status updates
      for (const node of nodes) {
        if (node.type === 'start' || node.type === 'end') continue;
        
        setExecutionStatus(prev => ({
          ...prev,
          [node.id]: { status: 'running', startTime: Date.now() }
        }));

        // Update node visual status
        setNodes((nds) =>
          nds.map((n) =>
            n.id === node.id
              ? { ...n, data: { ...n.data, status: 'running' } }
              : n
          )
        );

        // Simulate execution delay
        await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));

        setExecutionStatus(prev => ({
          ...prev,
          [node.id]: { 
            status: 'completed', 
            startTime: prev[node.id].startTime,
            endTime: Date.now(),
            result: { success: true }
          }
        }));

        // Update node visual status
        setNodes((nds) =>
          nds.map((n) =>
            n.id === node.id
              ? { ...n, data: { ...n.data, status: 'completed' } }
              : n
          )
        );
      }

      toast.success('Workflow executed successfully');
      onExecute?.(workflow);
    } catch (error) {
      toast.error('Workflow execution failed');
      console.error(error);
    } finally {
      setIsExecuting(false);
    }
  }, [nodes, convertToWorkflow, onExecute, setNodes]);

  // Reset execution status
  const handleReset = useCallback(() => {
    setExecutionStatus({});
    setNodes((nds) =>
      nds.map((node) => ({
        ...node,
        data: { ...node.data, status: 'idle' }
      }))
    );
    toast.info('Workflow reset');
  }, [setNodes]);

  // Validate workflow
  const validateWorkflow = useCallback(() => {
    const errors: string[] = [];
    
    // Check for disconnected nodes
    const connectedNodes = new Set(['start', 'end']);
    edges.forEach(edge => {
      connectedNodes.add(edge.source);
      connectedNodes.add(edge.target);
    });
    
    nodes.forEach(node => {
      if (!connectedNodes.has(node.id)) {
        errors.push(`Node "${node.data.label}" is not connected`);
      }
    });

    // Check for cycles
    // TODO: Implement cycle detection

    if (errors.length > 0) {
      toast.error(`Validation failed: ${errors.join(', ')}`);
      return false;
    }

    toast.success('Workflow is valid');
    return true;
  }, [nodes, edges]);

  return (
    <div className="w-full h-screen flex">
      <ReactFlowProvider>
        <Sidebar 
          onShowLibrary={() => setShowLibrary(true)}
          onShowHelp={() => setShowHelp(true)}
        />
        
        <div className="flex-1 flex flex-col">
          <WorkflowToolbar
            onSave={handleSave}
            onExecute={handleExecute}
            onReset={handleReset}
            onValidate={validateWorkflow}
            isExecuting={isExecuting}
          />
          
          <div className="flex-1 relative" ref={reactFlowWrapper}>
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={onNodeClick}
              onDrop={onDrop}
              onDragOver={onDragOver}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              fitView
              attributionPosition="bottom-left"
            >
              <Background 
                variant={BackgroundVariant.Dots} 
                gap={20} 
                size={1} 
                color="#e2e8f0"
              />
              <Controls />
              <MiniMap 
                nodeColor={(node) => {
                  switch (node.data?.status) {
                    case 'running': return '#3b82f6';
                    case 'completed': return '#10b981';
                    case 'failed': return '#ef4444';
                    default: return '#94a3b8';
                  }
                }}
                nodeStrokeWidth={3}
                pannable
                zoomable
              />
              
              {/* Execution Overlay */}
              {isExecuting && (
                <Panel position="top-center">
                  <ExecutionOverlay 
                    executionStatus={executionStatus}
                    nodes={nodes}
                  />
                </Panel>
              )}

              {/* Help Panel */}
              {showHelp && (
                <Panel position="top-right" className="bg-white p-4 rounded-lg shadow-lg max-w-md">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-bold">Quick Help</h3>
                    <button 
                      onClick={() => setShowHelp(false)}
                      className="text-gray-500 hover:text-gray-700"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="space-y-2 text-sm">
                    <p>🖱️ <strong>Drag & Drop:</strong> Drag tools from sidebar to canvas</p>
                    <p>🔗 <strong>Connect:</strong> Drag from node handle to another</p>
                    <p>⚙️ <strong>Configure:</strong> Click node to open settings</p>
                    <p>▶️ <strong>Execute:</strong> Click play button to run workflow</p>
                    <p>💾 <strong>Save:</strong> Save your workflow for later use</p>
                  </div>
                </Panel>
              )}
            </ReactFlow>
          </div>
        </div>

        {/* Node Configuration Panel */}
        {selectedNode && (
          <NodeConfigPanel
            node={selectedNode}
            onUpdate={(data) => onNodeUpdate(selectedNode.id, data)}
            onDelete={() => onNodeDelete(selectedNode.id)}
            onClose={() => setSelectedNode(null)}
          />
        )}
      </ReactFlowProvider>
    </div>
  );
};
