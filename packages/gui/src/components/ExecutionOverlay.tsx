import React from 'react';
import { Node } from 'reactflow';

interface ExecutionOverlayProps {
  executionStatus: Record<string, any>;
  nodes: Node[];
}

export const ExecutionOverlay: React.FC<ExecutionOverlayProps> = ({
  executionStatus,
  nodes,
}) => {
  const runningCount = Object.values(executionStatus).filter(s => s.status === 'running').length;
  const completedCount = Object.values(executionStatus).filter(s => s.status === 'completed').length;
  const totalCount = nodes.filter(n => n.type !== 'start' && n.type !== 'end').length;

  return (
    <div className="bg-white rounded-lg shadow-lg p-4 min-w-[200px]">
      <h3 className="font-semibold mb-2">Execution Progress</h3>
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span>Running:</span>
          <span className="font-medium text-blue-600">{runningCount}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span>Completed:</span>
          <span className="font-medium text-green-600">{completedCount}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span>Total:</span>
          <span className="font-medium">{totalCount}</span>
        </div>
        <div className="mt-3 pt-3 border-t">
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-500 h-2 rounded-full transition-all"
              style={{ width: `${(completedCount / totalCount) * 100}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
