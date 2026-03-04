import React from 'react';
import { Play, Save, RotateCcw, CheckCircle } from 'lucide-react';

interface WorkflowToolbarProps {
  onSave: () => void;
  onExecute: () => void;
  onReset: () => void;
  onValidate: () => void;
  isExecuting: boolean;
}

export const WorkflowToolbar: React.FC<WorkflowToolbarProps> = ({
  onSave,
  onExecute,
  onReset,
  onValidate,
  isExecuting,
}) => {
  return (
    <div className="h-16 bg-white border-b border-gray-200 px-4 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <h1 className="text-xl font-bold text-gray-800">Workflow Designer</h1>
        <span className="text-sm text-gray-500">Build AI workflows visually</span>
      </div>
      
      <div className="flex items-center gap-2">
        <button
          onClick={onValidate}
          className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg flex items-center gap-2"
        >
          <CheckCircle className="w-4 h-4" />
          Validate
        </button>
        
        <button
          onClick={onReset}
          className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
        
        <button
          onClick={onSave}
          className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          Save
        </button>
        
        <button
          onClick={onExecute}
          disabled={isExecuting}
          className={`px-6 py-2 rounded-lg flex items-center gap-2 font-medium ${
            isExecuting 
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
              : 'bg-blue-500 text-white hover:bg-blue-600'
          }`}
        >
          <Play className="w-4 h-4" />
          {isExecuting ? 'Running...' : 'Execute'}
        </button>
      </div>
    </div>
  );
};
