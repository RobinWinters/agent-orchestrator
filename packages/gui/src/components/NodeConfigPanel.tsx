import React, { useState, useEffect } from 'react';
import { Node } from 'reactflow';
import {
  X,
  Save,
  Trash2,
  Info,
  Code,
  Eye,
  EyeOff,
  Plus,
  Minus,
  HelpCircle,
  Copy,
  FileText,
  Variable,
} from 'lucide-react';

interface NodeConfigPanelProps {
  node: Node;
  onUpdate: (data: any) => void;
  onDelete: () => void;
  onClose: () => void;
}

// Parameter type definitions for different tools
const parameterSchemas: Record<string, any> = {
  serena_list_dir: {
    relative_path: { type: 'string', default: '.', description: 'Directory path to list' },
    recursive: { type: 'boolean', default: false, description: 'Include subdirectories' },
  },
  serena_read_file: {
    relative_path: { type: 'string', required: true, description: 'File path to read' },
    start_line: { type: 'number', default: 0, description: 'Starting line (0-based)' },
    end_line: { type: 'number', description: 'Ending line (optional)' },
  },
  serena_find_symbol: {
    name_path: { type: 'string', required: true, description: 'Symbol name or path' },
    depth: { type: 'number', default: 0, description: 'Depth for descendants' },
    substring_matching: { type: 'boolean', default: false, description: 'Use substring matching' },
  },
  seq_thinking: {
    thought: { type: 'text', required: true, description: 'Initial thought or problem' },
    totalThoughts: { type: 'number', default: 3, description: 'Expected number of thoughts' },
  },
  playwright_navigate: {
    url: { type: 'url', required: true, description: 'URL to navigate to' },
    waitUntil: { 
      type: 'select', 
      options: ['load', 'domcontentloaded', 'networkidle'],
      default: 'load',
      description: 'When to consider navigation complete'
    },
  },
};

export const NodeConfigPanel: React.FC<NodeConfigPanelProps> = ({
  node,
  onUpdate,
  onDelete,
  onClose,
}) => {
  const [formData, setFormData] = useState<Record<string, any>>(
    node.data.arguments || {}
  );
  const [showJson, setShowJson] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showHelp, setShowHelp] = useState<Record<string, boolean>>({});
  const [useVariables, setUseVariables] = useState<Record<string, boolean>>({});

  const schema = parameterSchemas[node.data.tool] || {};

  // Validate form data
  const validateField = (key: string, value: any) => {
    const fieldSchema = schema[key];
    if (!fieldSchema) return '';

    if (fieldSchema.required && !value) {
      return `${key} is required`;
    }

    if (fieldSchema.type === 'number' && value && isNaN(Number(value))) {
      return `${key} must be a number`;
    }

    if (fieldSchema.type === 'url' && value && !isValidUrl(value)) {
      return `${key} must be a valid URL`;
    }

    return '';
  };

  const isValidUrl = (string: string) => {
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
  };

  const handleFieldChange = (key: string, value: any) => {
    const newData = { ...formData, [key]: value };
    setFormData(newData);
    
    const error = validateField(key, value);
    setErrors(prev => ({
      ...prev,
      [key]: error,
    }));
  };

  const handleSave = () => {
    // Validate all fields
    const newErrors: Record<string, string> = {};
    Object.keys(schema).forEach(key => {
      const error = validateField(key, formData[key]);
      if (error) newErrors[key] = error;
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onUpdate({ arguments: formData });
  };

  const renderField = (key: string, fieldSchema: any) => {
    const value = formData[key] ?? fieldSchema.default ?? '';
    const isUsingVariable = useVariables[key];

    return (
      <div key={key} className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium flex items-center gap-2">
            {key}
            {fieldSchema.required && <span className="text-red-500">*</span>}
            <button
              onClick={() => setShowHelp(prev => ({ ...prev, [key]: !prev[key] }))}
              className="text-gray-400 hover:text-gray-600"
            >
              <HelpCircle className="w-3 h-3" />
            </button>
          </label>
          <button
            onClick={() => setUseVariables(prev => ({ ...prev, [key]: !prev[key] }))}
            className={`p-1 rounded ${isUsingVariable ? 'bg-blue-100 text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
            title="Use variable/expression"
          >
            <Variable className="w-3 h-3" />
          </button>
        </div>

        {showHelp[key] && (
          <div className="text-xs text-gray-500 bg-gray-50 p-2 rounded">
            {fieldSchema.description}
          </div>
        )}

        {isUsingVariable ? (
          <input
            type="text"
            value={value}
            onChange={(e) => handleFieldChange(key, e.target.value)}
            placeholder={`{{ steps.previous_step.${key} }}`}
            className="w-full px-3 py-2 border rounded-lg text-sm font-mono bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        ) : (
          <>
            {fieldSchema.type === 'boolean' && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={value === true}
                  onChange={(e) => handleFieldChange(key, e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
                <span className="text-sm text-gray-600">Enable</span>
              </label>
            )}

            {fieldSchema.type === 'number' && (
              <input
                type="number"
                value={value}
                onChange={(e) => handleFieldChange(key, e.target.valueAsNumber)}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            )}

            {fieldSchema.type === 'string' && (
              <input
                type="text"
                value={value}
                onChange={(e) => handleFieldChange(key, e.target.value)}
                placeholder={fieldSchema.placeholder || `Enter ${key}`}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            )}

            {fieldSchema.type === 'url' && (
              <input
                type="url"
                value={value}
                onChange={(e) => handleFieldChange(key, e.target.value)}
                placeholder="https://example.com"
                className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            )}

            {fieldSchema.type === 'text' && (
              <textarea
                value={value}
                onChange={(e) => handleFieldChange(key, e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            )}

            {fieldSchema.type === 'select' && (
              <select
                value={value}
                onChange={(e) => handleFieldChange(key, e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {fieldSchema.options.map((option: string) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            )}

            {fieldSchema.type === 'array' && (
              <div className="space-y-2">
                {(value || []).map((item: any, index: number) => (
                  <div key={index} className="flex gap-2">
                    <input
                      type="text"
                      value={item}
                      onChange={(e) => {
                        const newArray = [...(value || [])];
                        newArray[index] = e.target.value;
                        handleFieldChange(key, newArray);
                      }}
                      className="flex-1 px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      onClick={() => {
                        const newArray = (value || []).filter((_: any, i: number) => i !== index);
                        handleFieldChange(key, newArray);
                      }}
                      className="p-2 text-red-500 hover:bg-red-50 rounded"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => {
                    handleFieldChange(key, [...(value || []), '']);
                  }}
                  className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800"
                >
                  <Plus className="w-3 h-3" />
                  Add item
                </button>
              </div>
            )}
          </>
        )}

        {errors[key] && (
          <p className="text-xs text-red-500">{errors[key]}</p>
        )}
      </div>
    );
  };

  return (
    <div className="fixed right-0 top-0 h-full w-96 bg-white border-l border-gray-200 shadow-xl z-50 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
        <div>
          <h3 className="font-semibold flex items-center gap-2">
            {node.data.icon && <span>{node.data.icon}</span>}
            {node.data.label}
          </h3>
          <p className="text-xs text-gray-500 mt-1">Node ID: {node.id}</p>
        </div>
        <button
          onClick={onClose}
          className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* Basic Info */}
        <div className="mb-6">
          <label className="text-sm font-medium mb-2 block">Name</label>
          <input
            type="text"
            value={node.data.label}
            onChange={(e) => onUpdate({ label: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* View Toggle */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setShowJson(false)}
            className={`flex-1 px-3 py-2 text-sm rounded-lg flex items-center justify-center gap-2 ${
              !showJson ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-700'
            }`}
          >
            <Eye className="w-4 h-4" />
            Visual
          </button>
          <button
            onClick={() => setShowJson(true)}
            className={`flex-1 px-3 py-2 text-sm rounded-lg flex items-center justify-center gap-2 ${
              showJson ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-700'
            }`}
          >
            <Code className="w-4 h-4" />
            JSON
          </button>
        </div>

        {/* Parameters */}
        {!showJson ? (
          <div className="space-y-4">
            <h4 className="font-medium text-sm">Parameters</h4>
            {Object.keys(schema).length > 0 ? (
              Object.entries(schema).map(([key, fieldSchema]) =>
                renderField(key, fieldSchema)
              )
            ) : (
              <p className="text-sm text-gray-500">
                No parameters available for this node type
              </p>
            )}
          </div>
        ) : (
          <div>
            <h4 className="font-medium text-sm mb-2">JSON Configuration</h4>
            <textarea
              value={JSON.stringify(formData, null, 2)}
              onChange={(e) => {
                try {
                  const parsed = JSON.parse(e.target.value);
                  setFormData(parsed);
                } catch (err) {
                  // Invalid JSON, ignore
                }
              }}
              className="w-full h-64 px-3 py-2 border rounded-lg text-sm font-mono bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={() => {
                navigator.clipboard.writeText(JSON.stringify(formData, null, 2));
              }}
              className="mt-2 text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
            >
              <Copy className="w-3 h-3" />
              Copy JSON
            </button>
          </div>
        )}

        {/* Quick Templates */}
        {!showJson && Object.keys(schema).length > 0 && (
          <div className="mt-6 p-3 bg-blue-50 rounded-lg">
            <p className="text-xs font-medium text-blue-800 mb-2">Quick Fill</p>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  const defaults: Record<string, any> = {};
                  Object.entries(schema).forEach(([key, field]: [string, any]) => {
                    defaults[key] = field.default ?? '';
                  });
                  setFormData(defaults);
                }}
                className="text-xs px-2 py-1 bg-white text-blue-600 rounded hover:bg-blue-100"
              >
                Use Defaults
              </button>
              <button
                onClick={() => setFormData({})}
                className="text-xs px-2 py-1 bg-white text-gray-600 rounded hover:bg-gray-100"
              >
                Clear All
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 bg-gray-50">
        <div className="flex gap-2">
          <button
            onClick={handleSave}
            disabled={Object.keys(errors).some(k => errors[k])}
            className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            Save
          </button>
          <button
            onClick={onDelete}
            className="px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};
