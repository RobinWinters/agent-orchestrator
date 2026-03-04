import React, { useState, useEffect } from 'react';
import {
  Search,
  ChevronDown,
  ChevronRight,
  Server,
  Cpu,
  GitBranch,
  Repeat,
  Filter,
  Package,
  Zap,
  HelpCircle,
  BookOpen,
  Star,
  Clock,
} from 'lucide-react';

interface Tool {
  id: string;
  name: string;
  icon: React.ReactNode;
  description: string;
  server: string;
  category: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  popularity: number;
}

interface SidebarProps {
  onShowLibrary: () => void;
  onShowHelp: () => void;
}

const mcpTools: Tool[] = [
  // Serena Tools
  {
    id: 'serena_list_dir',
    name: 'List Directory',
    icon: '📁',
    description: 'List files and folders in a directory',
    server: 'serena',
    category: 'File Operations',
    difficulty: 'beginner',
    popularity: 95,
  },
  {
    id: 'serena_read_file',
    name: 'Read File',
    icon: '📄',
    description: 'Read contents of a file',
    server: 'serena',
    category: 'File Operations',
    difficulty: 'beginner',
    popularity: 90,
  },
  {
    id: 'serena_find_symbol',
    name: 'Find Symbol',
    icon: '🔍',
    description: 'Search for code symbols in project',
    server: 'serena',
    category: 'Code Analysis',
    difficulty: 'intermediate',
    popularity: 75,
  },
  {
    id: 'serena_search_pattern',
    name: 'Search Pattern',
    icon: '🔎',
    description: 'Search for patterns in code',
    server: 'serena',
    category: 'Code Analysis',
    difficulty: 'intermediate',
    popularity: 70,
  },
  
  // Sequential Thinking
  {
    id: 'seq_thinking',
    name: 'Sequential Thinking',
    icon: '🧠',
    description: 'AI planning and reasoning',
    server: 'sequential_thinking',
    category: 'AI Planning',
    difficulty: 'advanced',
    popularity: 85,
  },
  
  // Playwright
  {
    id: 'playwright_navigate',
    name: 'Navigate URL',
    icon: '🌐',
    description: 'Navigate to a web page',
    server: 'playwright',
    category: 'Browser Automation',
    difficulty: 'beginner',
    popularity: 80,
  },
  {
    id: 'playwright_click',
    name: 'Click Element',
    icon: '👆',
    description: 'Click on a page element',
    server: 'playwright',
    category: 'Browser Automation',
    difficulty: 'beginner',
    popularity: 75,
  },
];

const workflowComponents = [
  {
    type: 'parallel',
    label: 'Parallel',
    icon: <GitBranch className="w-4 h-4" />,
    description: 'Execute multiple steps in parallel',
    color: 'bg-purple-100 border-purple-400',
  },
  {
    type: 'sequential',
    label: 'Sequential',
    icon: <ChevronRight className="w-4 h-4" />,
    description: 'Execute steps one after another',
    color: 'bg-blue-100 border-blue-400',
  },
  {
    type: 'conditional',
    label: 'Conditional',
    icon: <Filter className="w-4 h-4" />,
    description: 'Execute based on conditions',
    color: 'bg-yellow-100 border-yellow-400',
  },
  {
    type: 'loop',
    label: 'Loop',
    icon: <Repeat className="w-4 h-4" />,
    description: 'Repeat steps for each item',
    color: 'bg-green-100 border-green-400',
  },
];

export const Sidebar: React.FC<SidebarProps> = ({ onShowLibrary, onShowHelp }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [expandedSections, setExpandedSections] = useState({
    components: true,
    tools: true,
    templates: false,
  });
  const [filterDifficulty, setFilterDifficulty] = useState<string>('all');
  const [showOnlyPopular, setShowOnlyPopular] = useState(false);

  const filteredTools = mcpTools.filter(tool => {
    const matchesSearch = tool.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         tool.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || tool.category === selectedCategory;
    const matchesDifficulty = filterDifficulty === 'all' || tool.difficulty === filterDifficulty;
    const matchesPopular = !showOnlyPopular || tool.popularity >= 80;
    
    return matchesSearch && matchesCategory && matchesDifficulty && matchesPopular;
  });

  const categories = Array.from(new Set(mcpTools.map(t => t.category)));

  const onDragStart = (event: React.DragEvent, nodeType: string, nodeData: any) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.setData('nodeData', JSON.stringify(nodeData));
    event.dataTransfer.effectAllowed = 'move';
  };

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  return (
    <div className="w-80 bg-white border-r border-gray-200 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-lg font-bold mb-3">Workflow Builder</h2>
        
        {/* Search */}
        <div className="relative mb-3">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search tools..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Quick Filters */}
        <div className="flex gap-2 mb-2">
          <button
            onClick={() => setShowOnlyPopular(!showOnlyPopular)}
            className={`px-3 py-1 text-xs rounded-full flex items-center gap-1 transition-colors ${
              showOnlyPopular 
                ? 'bg-yellow-100 text-yellow-800 border border-yellow-300' 
                : 'bg-gray-100 text-gray-600 border border-gray-300'
            }`}
          >
            <Star className="w-3 h-3" />
            Popular
          </button>
          <button
            onClick={onShowLibrary}
            className="px-3 py-1 text-xs rounded-full bg-gray-100 text-gray-600 border border-gray-300 flex items-center gap-1 hover:bg-gray-200"
          >
            <BookOpen className="w-3 h-3" />
            Library
          </button>
          <button
            onClick={onShowHelp}
            className="px-3 py-1 text-xs rounded-full bg-gray-100 text-gray-600 border border-gray-300 flex items-center gap-1 hover:bg-gray-200"
          >
            <HelpCircle className="w-3 h-3" />
            Help
          </button>
        </div>

        {/* Difficulty Filter */}
        <select
          value={filterDifficulty}
          onChange={(e) => setFilterDifficulty(e.target.value)}
          className="w-full px-3 py-1 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Levels</option>
          <option value="beginner">🟢 Beginner</option>
          <option value="intermediate">🟡 Intermediate</option>
          <option value="advanced">🔴 Advanced</option>
        </select>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Workflow Components */}
        <div>
          <button
            onClick={() => toggleSection('components')}
            className="flex items-center justify-between w-full text-left font-semibold mb-2 hover:text-blue-600"
          >
            <span className="flex items-center gap-2">
              <Package className="w-4 h-4" />
              Flow Control
            </span>
            {expandedSections.components ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
          
          {expandedSections.components && (
            <div className="space-y-2">
              {workflowComponents.map((component) => (
                <div
                  key={component.type}
                  draggable
                  onDragStart={(e) => onDragStart(e, component.type, component)}
                  className={`p-3 border-2 rounded-lg cursor-move transition-all hover:shadow-md ${component.color}`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    {component.icon}
                    <span className="font-medium text-sm">{component.label}</span>
                  </div>
                  <p className="text-xs text-gray-600">{component.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* MCP Tools */}
        <div>
          <button
            onClick={() => toggleSection('tools')}
            className="flex items-center justify-between w-full text-left font-semibold mb-2 hover:text-blue-600"
          >
            <span className="flex items-center gap-2">
              <Server className="w-4 h-4" />
              MCP Tools ({filteredTools.length})
            </span>
            {expandedSections.tools ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
          
          {expandedSections.tools && (
            <div className="space-y-2">
              {filteredTools.map((tool) => (
                <div
                  key={tool.id}
                  draggable
                  onDragStart={(e) => onDragStart(e, 'mcpTool', {
                    label: tool.name,
                    icon: tool.icon,
                    description: tool.description,
                    server: tool.server,
                    tool: tool.id,
                    difficulty: tool.difficulty,
                  })}
                  className="p-3 bg-gray-50 border-2 border-gray-300 rounded-lg cursor-move transition-all hover:shadow-md hover:border-blue-400"
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{tool.icon}</span>
                      <span className="font-medium text-sm">{tool.name}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {tool.difficulty === 'beginner' && (
                        <span className="w-2 h-2 bg-green-500 rounded-full" title="Beginner" />
                      )}
                      {tool.difficulty === 'intermediate' && (
                        <span className="w-2 h-2 bg-yellow-500 rounded-full" title="Intermediate" />
                      )}
                      {tool.difficulty === 'advanced' && (
                        <span className="w-2 h-2 bg-red-500 rounded-full" title="Advanced" />
                      )}
                      {tool.popularity >= 80 && (
                        <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-gray-600 mb-1">{tool.description}</p>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded">
                      {tool.server}
                    </span>
                    <span className="text-gray-500">{tool.category}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Templates Section */}
        <div>
          <button
            onClick={() => toggleSection('templates')}
            className="flex items-center justify-between w-full text-left font-semibold mb-2 hover:text-blue-600"
          >
            <span className="flex items-center gap-2">
              <Zap className="w-4 h-4" />
              Quick Templates
            </span>
            {expandedSections.templates ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
          
          {expandedSections.templates && (
            <div className="space-y-2">
              <div className="p-3 bg-gradient-to-r from-purple-50 to-blue-50 border-2 border-purple-300 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <Clock className="w-4 h-4 text-purple-600" />
                  <span className="font-medium text-sm">Code Analysis</span>
                </div>
                <p className="text-xs text-gray-600">Complete code review workflow</p>
                <button className="mt-2 text-xs text-purple-600 hover:text-purple-800">
                  Use Template →
                </button>
              </div>
              
              <div className="p-3 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <Cpu className="w-4 h-4 text-green-600" />
                  <span className="font-medium text-sm">Web Scraping</span>
                </div>
                <p className="text-xs text-gray-600">Extract data from websites</p>
                <button className="mt-2 text-xs text-green-600 hover:text-green-800">
                  Use Template →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 bg-gray-50">
        <p className="text-xs text-gray-500 mb-2">
          💡 <strong>Tip:</strong> Drag items to the canvas to build your workflow
        </p>
        <div className="flex gap-2">
          <button className="flex-1 px-3 py-2 text-xs bg-blue-500 text-white rounded hover:bg-blue-600">
            Tutorial
          </button>
          <button className="flex-1 px-3 py-2 text-xs border border-gray-300 rounded hover:bg-gray-100">
            Examples
          </button>
        </div>
      </div>
    </div>
  );
};
