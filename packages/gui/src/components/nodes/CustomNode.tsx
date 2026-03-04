import React, { memo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import {
  Play,
  CheckCircle,
  AlertCircle,
  Clock,
  Loader2,
  Settings,
  GitBranch,
  Filter,
  Repeat,
  ChevronRight,
} from 'lucide-react';

interface CustomNodeData {
  label: string;
  icon?: string | React.ReactNode;
  description?: string;
  status?: 'idle' | 'running' | 'completed' | 'failed' | 'skipped';
  progress?: number;
  error?: string;
  server?: string;
  tool?: string;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  executionTime?: number;
  inputs?: Record<string, any>;
  outputs?: Record<string, any>;
}

export const CustomNode = memo(({ data, selected, type }: NodeProps<CustomNodeData>) => {
  const getStatusIcon = () => {
    switch (data.status) {
      case 'running':
        return <Loader2 className="w-4 h-4 animate-spin text-blue-500" />;
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'failed':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      case 'skipped':
        return <Clock className="w-4 h-4 text-gray-400" />;
      default:
        return null;
    }
  };

  const getNodeStyle = () => {
    const baseStyle = "px-4 py-3 rounded-lg border-2 transition-all min-w-[200px]";
    
    // Status-based styles
    let statusStyle = "";
    switch (data.status) {
      case 'running':
        statusStyle = "border-blue-400 bg-blue-50 shadow-lg shadow-blue-200/50 animate-pulse";
        break;
      case 'completed':
        statusStyle = "border-green-400 bg-green-50";
        break;
      case 'failed':
        statusStyle = "border-red-400 bg-red-50";
        break;
      case 'skipped':
        statusStyle = "border-gray-300 bg-gray-50 opacity-60";
        break;
      default:
        statusStyle = "border-gray-300 bg-white hover:border-blue-400 hover:shadow-md";
    }

    // Type-based styles
    let typeStyle = "";
    switch (type) {
      case 'start':
        typeStyle = "border-green-500 bg-gradient-to-br from-green-50 to-emerald-50";
        break;
      case 'end':
        typeStyle = "border-purple-500 bg-gradient-to-br from-purple-50 to-pink-50";
        break;
      case 'parallel':
        typeStyle = "border-purple-400 bg-purple-50";
        break;
      case 'sequential':
        typeStyle = "border-blue-400 bg-blue-50";
        break;
      case 'conditional':
        typeStyle = "border-yellow-400 bg-yellow-50";
        break;
      case 'loop':
        typeStyle = "border-green-400 bg-green-50";
        break;
    }

    // Selected style
    const selectedStyle = selected ? "ring-2 ring-blue-500 ring-offset-2" : "";

    return `${baseStyle} ${data.status ? statusStyle : typeStyle} ${selectedStyle}`;
  };

  const getTypeIcon = () => {
    switch (type) {
      case 'parallel':
        return <GitBranch className="w-4 h-4" />;
      case 'sequential':
        return <ChevronRight className="w-4 h-4" />;
      case 'conditional':
        return <Filter className="w-4 h-4" />;
      case 'loop':
        return <Repeat className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const getDifficultyBadge = () => {
    if (!data.difficulty) return null;
    
    const colors = {
      beginner: 'bg-green-100 text-green-700',
      intermediate: 'bg-yellow-100 text-yellow-700',
      advanced: 'bg-red-100 text-red-700',
    };

    return (
      <span className={`px-2 py-0.5 text-xs rounded-full ${colors[data.difficulty]}`}>
        {data.difficulty}
      </span>
    );
  };

  const isSpecialNode = type === 'start' || type === 'end';

  return (
    <div className={getNodeStyle()}>
      {/* Handle for incoming connections */}
      {type !== 'start' && (
        <Handle
          type="target"
          position={Position.Top}
          className="w-3 h-3 bg-gray-400 border-2 border-white"
          style={{ top: -6 }}
        />
      )}

      {/* Node Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          {/* Icon */}
          {data.icon && (
            <span className="text-lg">
              {typeof data.icon === 'string' ? data.icon : data.icon}
            </span>
          )}
          {!data.icon && getTypeIcon()}
          
          {/* Label */}
          <span className="font-semibold text-sm">{data.label}</span>
        </div>

        {/* Status Icon */}
        {getStatusIcon()}
      </div>

      {/* Description */}
      {data.description && (
        <p className="text-xs text-gray-600 mb-2">{data.description}</p>
      )}

      {/* Server/Tool Info */}
      {data.server && (
        <div className="flex items-center gap-2 mb-2">
          <span className="px-2 py-0.5 text-xs bg-blue-100 text-blue-700 rounded">
            {data.server}
          </span>
          {getDifficultyBadge()}
        </div>
      )}

      {/* Progress Bar */}
      {data.status === 'running' && data.progress !== undefined && (
        <div className="mt-2">
          <div className="w-full bg-gray-200 rounded-full h-1.5">
            <div
              className="bg-blue-500 h-1.5 rounded-full transition-all"
              style={{ width: `${data.progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Execution Time */}
      {data.executionTime && (
        <div className="mt-2 text-xs text-gray-500 flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {data.executionTime}ms
        </div>
      )}

      {/* Error Message */}
      {data.error && (
        <div className="mt-2 p-2 bg-red-100 rounded text-xs text-red-700">
          {data.error}
        </div>
      )}

      {/* Input/Output Indicators */}
      {(data.inputs || data.outputs) && (
        <div className="mt-2 flex items-center justify-between text-xs">
          {data.inputs && (
            <span className="text-gray-500">
              In: {Object.keys(data.inputs).length}
            </span>
          )}
          {data.outputs && (
            <span className="text-gray-500">
              Out: {Object.keys(data.outputs).length}
            </span>
          )}
        </div>
      )}

      {/* Special Node Badges */}
      {isSpecialNode && (
        <div className="mt-2 flex justify-center">
          <span className={`px-3 py-1 text-xs rounded-full font-medium ${
            type === 'start' 
              ? 'bg-green-200 text-green-800' 
              : 'bg-purple-200 text-purple-800'
          }`}>
            {type === 'start' ? 'Entry Point' : 'Exit Point'}
          </span>
        </div>
      )}

      {/* Handle for outgoing connections */}
      {type !== 'end' && (
        <Handle
          type="source"
          position={Position.Bottom}
          className="w-3 h-3 bg-blue-500 border-2 border-white"
          style={{ bottom: -6 }}
        />
      )}

      {/* Visual Effects for Running State */}
      {data.status === 'running' && (
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-0 bg-blue-400 opacity-10 rounded-lg animate-ping" />
        </div>
      )}
    </div>
  );
});

CustomNode.displayName = 'CustomNode';
