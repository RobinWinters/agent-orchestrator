import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Play, Pause, Stop, RefreshCw, AlertCircle, CheckCircle, Clock } from 'lucide-react';

interface WorkflowExecution {
  id: string;
  workflow_id: string;
  workflow_name: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled' | 'paused';
  started_at: string;
  completed_at?: string;
  progress: number;
  steps_completed: number;
  steps_total: number;
  error?: string;
}

interface MCPServerStatus {
  name: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
  connections: {
    total: number;
    inUse: number;
    available: number;
  };
  lastHealthCheck: string;
  responseTime: number;
}

interface MetricData {
  timestamp: string;
  executions: number;
  successRate: number;
  avgDuration: number;
  activeConnections: number;
}

export const WorkflowMonitor: React.FC = () => {
  const [executions, setExecutions] = useState<WorkflowExecution[]>([]);
  const [servers, setServers] = useState<MCPServerStatus[]>([]);
  const [metrics, setMetrics] = useState<MetricData[]>([]);
  const [selectedExecution, setSelectedExecution] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => {
        fetchExecutions();
        fetchServerStatus();
        fetchMetrics();
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const fetchExecutions = async () => {
    try {
      const response = await fetch('/api/workflows/executions');
      const data = await response.json();
      setExecutions(data);
    } catch (error) {
      console.error('Failed to fetch executions:', error);
    }
  };

  const fetchServerStatus = async () => {
    try {
      const response = await fetch('/api/mcp/status');
      const data = await response.json();
      setServers(data);
    } catch (error) {
      console.error('Failed to fetch server status:', error);
    }
  };

  const fetchMetrics = async () => {
    try {
      const response = await fetch('/api/metrics/workflows');
      const data = await response.json();
      setMetrics(data);
    } catch (error) {
      console.error('Failed to fetch metrics:', error);
    }
  };

  const getStatusColor = (status: WorkflowExecution['status']) => {
    switch (status) {
      case 'completed': return 'bg-green-500';
      case 'running': return 'bg-blue-500';
      case 'failed': return 'bg-red-500';
      case 'paused': return 'bg-yellow-500';
      case 'cancelled': return 'bg-gray-500';
      default: return 'bg-gray-300';
    }
  };

  const getStatusIcon = (status: WorkflowExecution['status']) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-4 h-4" />;
      case 'running': return <Clock className="w-4 h-4 animate-spin" />;
      case 'failed': return <AlertCircle className="w-4 h-4" />;
      default: return null;
    }
  };

  const formatDuration = (start: string, end?: string) => {
    const startTime = new Date(start).getTime();
    const endTime = end ? new Date(end).getTime() : Date.now();
    const duration = endTime - startTime;
    
    if (duration < 1000) return `${duration}ms`;
    if (duration < 60000) return `${(duration / 1000).toFixed(1)}s`;
    return `${(duration / 60000).toFixed(1)}m`;
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Workflow Monitor</h1>
        <div className="flex gap-2">
          <Button
            variant={autoRefresh ? "default" : "outline"}
            size="sm"
            onClick={() => setAutoRefresh(!autoRefresh)}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${autoRefresh ? 'animate-spin' : ''}`} />
            {autoRefresh ? 'Auto Refresh ON' : 'Auto Refresh OFF'}
          </Button>
        </div>
      </div>

      {/* Metrics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Active Workflows</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {executions.filter(e => e.status === 'running').length}
            </div>
            <p className="text-xs text-muted-foreground">
              {executions.filter(e => e.status === 'pending').length} pending
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics.length > 0 ? `${metrics[metrics.length - 1].successRate}%` : '0%'}
            </div>
            <Progress value={metrics.length > 0 ? metrics[metrics.length - 1].successRate : 0} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Avg Duration</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics.length > 0 ? `${(metrics[metrics.length - 1].avgDuration / 1000).toFixed(1)}s` : '0s'}
            </div>
            <p className="text-xs text-muted-foreground">Last hour</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">MCP Connections</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {servers.reduce((acc, s) => acc + s.connections.inUse, 0)} / 
              {servers.reduce((acc, s) => acc + s.connections.total, 0)}
            </div>
            <p className="text-xs text-muted-foreground">In use / Total</p>
          </CardContent>
        </Card>
      </div>

      {/* Performance Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Performance Metrics</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={metrics}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="timestamp" />
              <YAxis />
              <Tooltip />
              <Area 
                type="monotone" 
                dataKey="executions" 
                stroke="#8884d8" 
                fill="#8884d8" 
                fillOpacity={0.6}
                name="Executions"
              />
              <Area 
                type="monotone" 
                dataKey="activeConnections" 
                stroke="#82ca9d" 
                fill="#82ca9d"
                fillOpacity={0.6}
                name="Active Connections"
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* MCP Server Status */}
      <Card>
        <CardHeader>
          <CardTitle>MCP Server Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {servers.map((server) => (
              <div 
                key={server.name}
                className="p-4 border rounded-lg"
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-semibold">{server.name}</h3>
                    <Badge 
                      variant={server.status === 'healthy' ? 'default' : 'destructive'}
                      className="mt-1"
                    >
                      {server.status}
                    </Badge>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {server.responseTime}ms
                  </span>
                </div>
                <div className="space-y-1 text-sm">
                  <div>Connections: {server.connections.inUse}/{server.connections.total}</div>
                  <div>Available: {server.connections.available}</div>
                  <Progress 
                    value={(server.connections.inUse / server.connections.total) * 100} 
                    className="mt-2"
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Active Executions Table */}
      <Card>
        <CardHeader>
          <CardTitle>Workflow Executions</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Status</TableHead>
                <TableHead>Workflow</TableHead>
                <TableHead>Started</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Progress</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {executions.map((execution) => (
                <TableRow 
                  key={execution.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => setSelectedExecution(execution.id)}
                >
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(execution.status)}
                      <Badge variant="outline" className={getStatusColor(execution.status)}>
                        {execution.status}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">{execution.workflow_name}</div>
                      <div className="text-sm text-muted-foreground">{execution.id}</div>
                    </div>
                  </TableCell>
                  <TableCell>{new Date(execution.started_at).toLocaleString()}</TableCell>
                  <TableCell>{formatDuration(execution.started_at, execution.completed_at)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Progress value={execution.progress} className="w-20" />
                      <span className="text-sm">
                        {execution.steps_completed}/{execution.steps_total}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {execution.status === 'running' && (
                        <Button size="sm" variant="ghost">
                          <Pause className="w-4 h-4" />
                        </Button>
                      )}
                      {execution.status === 'paused' && (
                        <Button size="sm" variant="ghost">
                          <Play className="w-4 h-4" />
                        </Button>
                      )}
                      <Button size="sm" variant="ghost">
                        <Stop className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
